#!/usr/bin/env node
/**
 * Sync the portfolio's data.json with the latest resume uploaded to Google Drive.
 *
 * How it works:
 *  1. Fetch the public Drive folder page and read the embedded `_DRIVE_ivd`
 *     listing (id, name, mime type, timestamps).
 *  2. Pick the most recently uploaded/modified PDF.
 *  3. Skip if `.resume-sync.json` already records that file and timestamp
 *     (use `--force` to re-sync anyway).
 *  4. Download the PDF, extract its text + link annotations, parse the
 *     resume, and merge it into `data.json` (keeping editorial fields such as
 *     summaries, tags, intro, about, and theme).
 *  5. Update the meta description in `index.html` and record sync state.
 *
 * Usage:
 *   node scripts/sync-resume.mjs [--force] [--dry-run]
 *   node scripts/sync-resume.mjs --pdf <local.pdf> [--dry-run]
 *
 * Environment:
 *   DRIVE_FOLDER_URL or DRIVE_FOLDER_ID overrides the default Drive folder.
 */

import { readFileSync, writeFileSync, appendFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PDFParse } from 'pdf-parse';
import { parseResume } from './resume-parser.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DATA_FILE = path.join(ROOT, 'data.json');
const HTML_FILE = path.join(ROOT, 'index.html');
const STATE_FILE = path.join(ROOT, '.resume-sync.json');

export const DEFAULT_FOLDER_ID = '1vr-aVn9isZesgSfqH7oqEz6m85gaQ4YM';
const MAX_PDF_BYTES = 15 * 1024 * 1024;
const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';

export function resolveFolderId(raw) {
  const value = String(raw || DEFAULT_FOLDER_ID).trim();
  const match = value.match(/\/folders\/([A-Za-z0-9_-]+)/);
  return match ? match[1] : value.split(/[?#]/)[0];
}

function readJson(file) {
  return JSON.parse(readFileSync(file, 'utf8'));
}

function clean(value) {
  return String(value ?? '').replace(/\s+/g, ' ').trim();
}

function decodeDriveString(encoded) {
  return encoded
    .replace(/\\x([0-9a-fA-F]{2})/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
    .replace(/\\u([0-9a-fA-F]{4})/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
    .replace(/\\(.)/g, '$1');
}

export function parseDriveListing(html) {
  const match = html.match(/window\['_DRIVE_ivd'\]\s*=\s*'((?:\\.|[^'])*)'/s);
  if (!match) {
    throw new Error('Could not find the Drive file listing in the folder page (layout may have changed).');
  }
  const data = JSON.parse(decodeDriveString(match[1]));
  const entries = Array.isArray(data?.[0]) ? data[0] : [];
  return entries
    .map((entry) => {
      const [id, , name, mime, , , , , , ts1, ts2, , , size] = entry;
      const timestamps = [Number(ts1) || 0, Number(ts2) || 0];
      const timestamp = Math.max(...timestamps);
      return {
        id,
        name,
        mime,
        size: Number(size) || 0,
        timestamp,
        modifiedAt: timestamp ? new Date(timestamp).toISOString() : null,
      };
    })
    .filter(
      (entry) =>
        entry.id &&
        entry.name &&
        /\.pdf$/i.test(entry.name) &&
        (!entry.mime || /pdf/i.test(String(entry.mime)))
    )
    .sort((a, b) => b.timestamp - a.timestamp);
}

export async function fetchLatestDriveResume(folderId, fetchImpl = fetch) {
  const url = `https://drive.google.com/drive/folders/${folderId}?hl=en`;
  const response = await fetchImpl(url, {
    headers: { 'User-Agent': USER_AGENT, 'Accept-Language': 'en-US,en;q=0.9' },
  });
  if (!response.ok) {
    throw new Error(`Drive folder request failed with HTTP ${response.status}.`);
  }
  const listing = parseDriveListing(await response.text());
  if (listing.length === 0) {
    throw new Error('No PDF resumes found in the Drive folder.');
  }
  return listing[0];
}

export async function downloadPdf(fileId, fetchImpl = fetch) {
  const urls = [
    `https://drive.google.com/uc?export=download&id=${fileId}`,
    `https://drive.usercontent.google.com/download?id=${fileId}&export=download&confirm=t`,
  ];
  for (const url of urls) {
    try {
      const response = await fetchImpl(url, { redirect: 'follow', headers: { 'User-Agent': USER_AGENT } });
      if (!response.ok) continue;
      const buffer = Buffer.from(await response.arrayBuffer());
      if (buffer.length > MAX_PDF_BYTES) {
        throw new Error(`PDF for Drive file ${fileId} exceeds the ${MAX_PDF_BYTES / (1024 * 1024)} MB limit.`);
      }
      if (buffer.subarray(0, 5).toString('latin1') === '%PDF-') return buffer;
    } catch (error) {
      if (/exceeds the/.test(error.message)) throw error;
      /* try the next download URL */
    }
  }
  throw new Error(`Could not download the PDF for Drive file ${fileId}.`);
}

export async function extractPdf(buffer) {
  const parser = new PDFParse({ data: buffer });
  try {
    const textResult = await parser.getText();
    const info = await parser.getInfo({ parsePageInfo: true });
    const links = (info.pages || []).flatMap((page) => page.links || []);
    return { text: textResult.text, links };
  } finally {
    await parser.destroy();
  }
}

export function refreshYears(text, years) {
  if (!text || !years) return text;
  return String(text).replace(/\b\d+(?:\.\d+)?\+?(\s+years\b)/g, `${years}$1`);
}

const STOP_WORDS = new Set([
  'a',
  'an',
  'and',
  'are',
  'as',
  'at',
  'across',
  'by',
  'for',
  'from',
  'in',
  'into',
  'is',
  'of',
  'on',
  'or',
  'the',
  'to',
  'using',
  'while',
  'with',
]);

function contentTokens(text) {
  return new Set(
    (String(text ?? '').toLowerCase().match(/[a-z0-9]+(?:-[a-z0-9]+)*/g) || []).filter(
      (token) => token.length > 1 && !STOP_WORDS.has(token)
    )
  );
}

export function isDuplicateOfSummary(highlight, summary) {
  const summaryTokens = contentTokens(summary);
  if (summaryTokens.size < 4) return false;
  const highlightTokens = contentTokens(highlight);
  let overlap = 0;
  for (const token of summaryTokens) {
    if (highlightTokens.has(token)) overlap += 1;
  }
  return overlap / summaryTokens.size >= 0.7;
}

function jobKey(company, product) {
  return `${clean(company).toLowerCase()}|${clean(product).toLowerCase()}`;
}

function roleKey(company, role) {
  return `${clean(company).toLowerCase()}|${clean(role).toLowerCase()}`;
}

function makeSummary(job) {
  const product = job.product && job.product !== job.role ? ` on ${job.product}` : '';
  return `${job.role}${product} at ${job.company}.`;
}

const TECH_TAG_PATTERNS = [
  ['Angular Material', /\bangular material\b/i],
  ['Angular', /\bangular\b/i],
  ['TypeScript', /\btypescript\b/i],
  ['React.js', /\breact(?:\.js)?\b/i],
  ['Redux', /\bredux\b/i],
  ['JavaScript', /\bjavascript\b/i],
  ['Spring Boot', /\bspring\s*boot\b/i],
  ['Java', /\bjava\b/i],
  ['OIDC / SSO', /\boidc\b|\bsso\b/i],
  ['JWT', /\bjwt\b/i],
  ['AWS', /\baws\b/i],
  ['OpenAI API', /\bopenai\b/i],
  ['PostgreSQL', /\bpostgresql\b/i],
  ['MySQL', /\bmysql\b/i],
  ['MongoDB', /\bmongodb\b/i],
  ['Apache Kafka', /\bkafka\b/i],
  ['Docker', /\bdocker\b/i],
  ['Microservices', /\bmicroservices\b/i],
];

export function deriveTags(job) {
  const text = `${job.role} ${job.product} ${job.highlights.join(' ')}`;
  return TECH_TAG_PATTERNS.filter(([, pattern]) => pattern.test(text))
    .map(([tag]) => tag)
    .slice(0, 6);
}

export function buildExperience(existing, parsed) {
  const existingJobs = Array.isArray(existing.experience) ? existing.experience : [];
  const byProduct = new Map();
  const byCompanyRole = new Map();
  for (const job of existingJobs) {
    byProduct.set(jobKey(job.company, job.product), job);
    const key = roleKey(job.company, job.role);
    if (!byCompanyRole.has(key)) byCompanyRole.set(key, job);
  }

  return parsed.jobs.map((job) => {
    const match =
      byProduct.get(jobKey(job.company, job.product)) ||
      byCompanyRole.get(roleKey(job.company, job.role));
    let highlights = job.highlights.slice();
    // When the first resume bullet restates a hand-written summary already on
    // the site, keep the summary and drop the duplicate bullet.
    if (match?.summary && highlights.length > 1 && isDuplicateOfSummary(highlights[0], match.summary)) {
      highlights = highlights.slice(1);
    }
    return {
      company: job.company,
      role: job.role,
      product: job.product,
      location: job.location || match?.location || '',
      period: job.period,
      summary: match?.summary || makeSummary(job),
      highlights,
      tags: match?.tags?.length ? match.tags : deriveTags(job),
    };
  });
}

export function mergeResume(existing, parsed) {
  const experience = buildExperience(existing, parsed);
  const products = new Set(experience.map((job) => job.product));
  const featuredProject = products.has(existing.featuredProject)
    ? existing.featuredProject
    : experience[0]?.product || existing.featuredProject;

  const years =
    parsed.years ||
    existing.metrics?.find((metric) => /yrs?$/i.test(metric.suffix || ''))?.value ||
    '';

  const metrics = parsed.metrics.length ? parsed.metrics : existing.metrics || [];

  return {
    name: parsed.name || existing.name,
    role: parsed.role || existing.role,
    headline: parsed.headline || existing.headline,
    tagline: existing.tagline,
    intro: refreshYears(existing.intro, years),
    availability: existing.availability,
    location: existing.location,
    email: parsed.email || existing.email,
    phone: parsed.phone || existing.phone,
    socials: parsed.socials.length ? parsed.socials : existing.socials,
    metrics,
    experience,
    featuredProject,
    skills: parsed.skills.length ? parsed.skills : existing.skills,
    about: refreshYears(existing.about, years),
    education: parsed.education || existing.education,
    theme: existing.theme,
  };
}

function formatList(items) {
  if (items.length <= 1) return items.join('');
  if (items.length === 2) return `${items[0]} and ${items[1]}`;
  return `${items.slice(0, -1).join(', ')}, and ${items[items.length - 1]}`;
}

export function buildMetaDescription(profile) {
  const name = clean(profile.name);
  const headline = clean(profile.headline).replace(/\.$/, '');
  if (!headline) return name;

  const allSkills = new Set((profile.skills || []).flatMap((group) => group.skills || []));
  const stack = ['Java', 'Spring Boot', 'Angular', 'React.js']
    .filter((skill) => allSkills.has(skill))
    .map((skill) => (skill === 'React.js' ? 'React' : skill));
  const mentionsStack = /\b(?:using|with)\s+java\b/i.test(headline) || /cloud-native/i.test(headline);
  if (!mentionsStack && stack.length >= 2) {
    return `${name} — ${headline} with ${formatList(stack)}.`;
  }
  return `${name} — ${headline}.`;
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function updateHtmlDescription(html, profile) {
  const escaped = escapeHtml(buildMetaDescription(profile));
  const pattern = /(<meta\s+name="description"\s+content=")[^"]*(")/i;
  if (pattern.test(html)) {
    return html.replace(pattern, (_, open, close) => `${open}${escaped}${close}`);
  }
  return html.replace(
    /<\/head>/i,
    `    <meta name="description" content="${escaped}" />\n  </head>`
  );
}

function emitResult(changed, message) {
  console.log(`changed=${changed ? 'true' : 'false'}`);
  console.log(message);
  if (process.env.GITHUB_OUTPUT) {
    appendFileSync(process.env.GITHUB_OUTPUT, `changed=${changed ? 'true' : 'false'}\n`);
  }
  if (process.env.GITHUB_STEP_SUMMARY) {
    appendFileSync(process.env.GITHUB_STEP_SUMMARY, `### Resume sync\n\n${message}\n`);
  }
}

export async function main(argv = process.argv.slice(2)) {
  const hasFlag = (flag) => argv.includes(flag);
  const argValue = (flag) => {
    const index = argv.indexOf(flag);
    return index >= 0 ? argv[index + 1] : undefined;
  };

  const FORCE = hasFlag('--force');
  const DRY_RUN = hasFlag('--dry-run');
  const LOCAL_PDF = argValue('--pdf');
  const rawFolder = argValue('--folder') || process.env.DRIVE_FOLDER_URL || process.env.DRIVE_FOLDER_ID || '';
  const folderId = resolveFolderId(rawFolder);

  const existingDataRaw = readFileSync(DATA_FILE, 'utf8');
  const existingData = JSON.parse(existingDataRaw);
  const existingHtml = readFileSync(HTML_FILE, 'utf8');
  const existingState = existsSync(STATE_FILE) ? readJson(STATE_FILE) : null;

  let pdfBuffer;
  let source;

  if (LOCAL_PDF) {
    pdfBuffer = readFileSync(path.resolve(process.cwd(), LOCAL_PDF));
    source = { fileId: null, fileName: path.basename(LOCAL_PDF), modifiedAt: null, timestamp: 0 };
  } else {
    const latest = await fetchLatestDriveResume(folderId);
    source = {
      fileId: latest.id,
      fileName: latest.name,
      modifiedAt: latest.modifiedAt,
      timestamp: latest.timestamp,
    };

    const alreadySynced =
      existingState &&
      existingState.folderId === folderId &&
      existingState.fileId === latest.id &&
      Number(existingState.timestamp) >= latest.timestamp;

    if (!FORCE && alreadySynced) {
      emitResult(false, `Already up to date with "${latest.name}" (modified ${latest.modifiedAt}).`);
      return;
    }
    pdfBuffer = await downloadPdf(latest.id);
  }

  const { text, links } = await extractPdf(pdfBuffer);
  const parsed = parseResume({ text, links });
  const merged = mergeResume(existingData, parsed);
  const nextDataRaw = `${JSON.stringify(merged, null, 2)}\n`;
  const nextHtml = updateHtmlDescription(existingHtml, merged);
  const nextState = LOCAL_PDF
    ? existingState
    : {
        folderId,
        fileId: source.fileId,
        fileName: source.fileName,
        modifiedAt: source.modifiedAt,
        timestamp: source.timestamp,
        syncedAt: new Date().toISOString(),
      };

  const dataChanged = nextDataRaw !== existingDataRaw;
  const htmlChanged = nextHtml !== existingHtml;
  const stateChanged = Boolean(
    !LOCAL_PDF && nextState && (!existingState || JSON.stringify(nextState) !== JSON.stringify(existingState))
  );
  const changed = dataChanged || htmlChanged || stateChanged;

  const updatedFiles = [];
  if (dataChanged) updatedFiles.push('data.json');
  if (htmlChanged) updatedFiles.push('index.html');
  if (stateChanged) updatedFiles.push('.resume-sync.json');

  const totalHighlights = merged.experience.reduce((count, job) => count + job.highlights.length, 0);
  const description = `${merged.name}: ${merged.experience.length} roles, ${totalHighlights} highlights, ${merged.skills.length} skill groups, ${merged.metrics.length} metrics`;
  const sourceLabel = LOCAL_PDF
    ? `local PDF "${source.fileName}"`
    : `"${source.fileName}" (modified ${source.modifiedAt})`;
  let summary;
  if (changed) {
    summary = DRY_RUN
      ? `[dry-run] Would sync ${sourceLabel} → ${description}. Files that would change: ${updatedFiles.join(', ')}.`
      : `Synced ${sourceLabel} → ${description}. Updated: ${updatedFiles.join(', ')}.`;
  } else {
    summary = DRY_RUN
      ? `[dry-run] Parsed ${sourceLabel} → ${description}. No file changes.`
      : `Parsed ${sourceLabel} → ${description}. No file changes.`;
  }

  if (!DRY_RUN) {
    if (dataChanged) writeFileSync(DATA_FILE, nextDataRaw);
    if (htmlChanged) writeFileSync(HTML_FILE, nextHtml);
    if (stateChanged) writeFileSync(STATE_FILE, `${JSON.stringify(nextState, null, 2)}\n`);
  }

  emitResult(changed, summary);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error(`Resume sync failed: ${error.message}`);
    process.exitCode = 1;
  });
}
