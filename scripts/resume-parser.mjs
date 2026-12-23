/**
 * Resume parser for the portfolio's LaTeX resume template.
 *
 * Turns the plain text and link annotations extracted from the PDF into the
 * resume-backed pieces of `data.json`. Editorial fields (summaries, tags,
 * intro, about, availability, theme) are merged in `sync-resume.mjs`.
 */

const MONTH_SRC =
  '(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\\.?';
const DATE_RANGE_SRC = `${MONTH_SRC}\\s+\\d{4}\\s*(?:[–—−-]|to)\\s*(?:Present|${MONTH_SRC}\\s+\\d{4})`;
const COMPANY_PERIOD_RE = new RegExp(`^(.+?)\\s+(${DATE_RANGE_SRC})\\s*$`, 'i');
const DATE_PARTS_RE = new RegExp(
  `(${MONTH_SRC}\\s+\\d{4})\\s*(?:[–—−-]|to)\\s*(Present|${MONTH_SRC}\\s+\\d{4})`,
  'i'
);
const REGION_SEGMENT_RE = /^[A-Z][A-Za-z.'’-]+(?:\s+[A-Z][A-Za-z.'’-]+){0,1}$/;
const MULTIWORD_CITIES = new Set([
  'new delhi',
  'navi mumbai',
  'san francisco',
  'new york',
  'los angeles',
  'abu dhabi',
  'ho chi minh',
  'kuala lumpur',
  'buenos aires',
  'salt lake',
  'hong kong',
  'sao paulo',
]);
const CITY_CONNECTORS = new Set([
  'de',
  'del',
  'la',
  'el',
  'da',
  'di',
  'du',
  'van',
  'von',
  'der',
  'den',
  'al',
  'bin',
  'ibn',
  'on',
  'upon',
  'by',
]);
const ROLE_KEYWORD_RE =
  /\b(developer|engineer|manager|analyst|designer|consultant|architect|lead|intern|scientist|specialist|associate)\b/i;

const ROLE_ALIASES = new Map([
  ['full stack developer', 'Full Stack Developer'],
  ['fullstack developer', 'Full Stack Developer'],
  ['frontend developer', 'Frontend Developer'],
  ['front end developer', 'Frontend Developer'],
  ['front-end developer', 'Frontend Developer'],
  ['backend developer', 'Backend Developer'],
  ['back end developer', 'Backend Developer'],
  ['back-end developer', 'Backend Developer'],
  ['software developer', 'Software Developer'],
  ['software engineer', 'Software Engineer'],
]);

const PRODUCT_ALIASES = new Map([
  ['user & task management application', 'User & Task Management Platform'],
  ['user and task management application', 'User & Task Management Platform'],
  ['user & task management platform', 'User & Task Management Platform'],
  ['ems', 'Employee Management System'],
  ['employee management system', 'Employee Management System'],
]);

const CATEGORY_ALIASES = new Map([
  ['languages', 'LANGUAGES'],
  ['backend', 'BACKEND'],
  ['frontend', 'FRONTEND'],
  ['databases messaging', 'DATABASES & MESSAGING'],
  ['databases & messaging', 'DATABASES & MESSAGING'],
  ['database & messaging', 'DATABASES & MESSAGING'],
  ['cloud devops', 'CLOUD & DEVOPS'],
  ['cloud & devops', 'CLOUD & DEVOPS'],
  ['cloud and devops', 'CLOUD & DEVOPS'],
  ['tools', 'TOOLS'],
  ['concepts', 'CONCEPTS'],
]);

const SKILL_ALIASES = new Map([
  ['java', 'Java'],
  ['javascript', 'JavaScript'],
  ['typescript', 'TypeScript'],
  ['sql', 'SQL'],
  ['pl/sql', 'PL/SQL'],
  ['spring boot', 'Spring Boot'],
  ['springboot', 'Spring Boot'],
  ['spring mvc', 'Spring MVC'],
  ['spring security', 'Spring Security'],
  ['spring data jpa', 'Spring Data JPA'],
  ['rest apis', 'REST APIs'],
  ['restful apis', 'REST APIs'],
  ['jwt', 'JWT'],
  ['jwt authentication', 'JWT Authentication'],
  ['oauth 2.0', 'OAuth 2.0'],
  ['oidc/sso', 'OIDC / SSO'],
  ['oidc / sso', 'OIDC / SSO'],
  ['react.js', 'React.js'],
  ['reactjs', 'React.js'],
  ['react', 'React.js'],
  ['redux', 'Redux'],
  ['angular', 'Angular'],
  ['angular material', 'Angular Material'],
  ['html', 'HTML'],
  ['css', 'CSS'],
  ['postgresql', 'PostgreSQL'],
  ['mysql', 'MySQL'],
  ['mongodb', 'MongoDB'],
  ['redis', 'Redis'],
  ['apache kafka', 'Apache Kafka'],
  ['kafka', 'Apache Kafka'],
  ['aws', 'AWS'],
  ['docker', 'Docker'],
  ['git', 'Git'],
  ['maven', 'Maven'],
  ['postman', 'Postman'],
  ['microservices', 'Microservices'],
  ['rbac', 'RBAC'],
  ['authentication authorization', 'Authentication & Authorization'],
  ['authentication & authorization', 'Authentication & Authorization'],
  ['distributed systems', 'Distributed Systems'],
  ['object-oriented programming', 'Object-Oriented Programming'],
  ['agile development', 'Agile Development'],
  ['database design', 'Database Design'],
  ['openai api', 'OpenAI API'],
]);

const SOCIAL_HOSTS = [
  [/github\.com/i, 'GitHub'],
  [/linkedin\.com/i, 'LinkedIn'],
  [/(?:^|\.)x\.com|twitter\.com/i, 'X'],
  [/leetcode\.com/i, 'LeetCode'],
];

const cleanText = (value) => String(value ?? '').replace(/\s+/g, ' ').trim();

function collectSocials(candidates) {
  const socials = [];
  for (const rawUrl of candidates) {
    const url = cleanText(rawUrl).replace(/[.,;:]+$/, '');
    if (!/^https?:\/\//i.test(url)) continue;
    for (const [pattern, label] of SOCIAL_HOSTS) {
      if (pattern.test(url) && !socials.some((item) => item.label === label)) {
        socials.push({ label, url });
        break;
      }
    }
  }
  return socials;
}

function normalizePeriod(period) {
  const raw = cleanText(period);
  const parts = raw.match(DATE_PARTS_RE);
  if (!parts) return raw;
  const start = cleanText(parts[1]);
  const end = /^present$/i.test(parts[2]) ? 'Present' : cleanText(parts[2]);
  return `${start} – ${end}`;
}

function normalizeRole(role) {
  const raw = cleanText(role).replace(/\s*\([^()]*\)\s*$/, '');
  if (!raw) return '';
  const alias = ROLE_ALIASES.get(raw.toLowerCase());
  if (alias) return alias;
  return raw
    .split(' ')
    .map((word) =>
      ['and', 'of', 'for', 'in', 'the', 'a', 'an'].includes(word.toLowerCase())
        ? word.toLowerCase()
        : word.charAt(0).toUpperCase() + word.slice(1)
    )
    .join(' ');
}

function normalizeProduct(product) {
  const raw = cleanText(product);
  if (!raw) return '';
  const alias = PRODUCT_ALIASES.get(raw.toLowerCase());
  return alias || raw;
}

function normalizeCategory(category) {
  const raw = cleanText(category).replace(/\s*&\s*/g, ' & ');
  const key = cleanText(raw).toLowerCase();
  return CATEGORY_ALIASES.get(key) || raw.replace(/\s+/g, ' ').toUpperCase();
}

function normalizeSkill(skill) {
  const raw = cleanText(skill).replace(/\.$/, '');
  if (!raw) return '';
  const alias = SKILL_ALIASES.get(raw.toLowerCase());
  if (alias) return alias;
  if (/^[A-Z0-9/&.+\- ]{2,8}$/.test(raw)) return raw;
  return raw;
}

function polishHeadline(headline) {
  return cleanText(headline)
    .replace(/([A-Za-z])\(/g, '$1 (')
    .replace(/\(([^()]*)\)/g, (_, inner) => `(${inner.replace(/\s*\+\s*/g, ' + ')})`)
    .replace(/\s+([,.;:])/g, '$1');
}

function cleanHighlight(text) {
  return cleanText(text)
    .replace(/\bJAVA\b/g, 'Java')
    .replace(/\bSpringboot\b/gi, 'Spring Boot')
    .replace(/\bSpring boot\b/g, 'Spring Boot')
    .replace(/\s*->\s*/g, ' → ');
}

function isRoleLine(line) {
  if (!line || line.length > 110) return false;
  if (!/^[A-Z]/.test(line)) return false;
  return ROLE_KEYWORD_RE.test(line) || /\([^()]+\)\s*$/.test(line);
}

function splitTrailingLocation(text) {
  const raw = cleanText(text);
  const parts = raw.split(',').map((part) => part.trim());
  if (parts.length < 2) return { before: raw, location: '' };

  const picked = [];
  while (parts.length > 1 && picked.length < 2 && REGION_SEGMENT_RE.test(parts[parts.length - 1])) {
    picked.unshift(parts.pop());
  }
  if (picked.length === 0) return { before: raw, location: '' };

  let prefix = parts.join(', ').trim();
  const words = prefix.split(/\s+/).filter(Boolean);
  if (words.length === 0) return { before: raw, location: '' };

  let cityWords = [words[words.length - 1]];
  if (words.length >= 2) {
    const prev = words[words.length - 2];
    const pair = `${prev} ${cityWords[0]}`.toLowerCase();
    if (MULTIWORD_CITIES.has(pair) || CITY_CONNECTORS.has(prev.toLowerCase())) {
      cityWords = [prev, ...cityWords];
    }
  }
  if (!/^[A-Z]/.test(cityWords[cityWords.length - 1])) return { before: raw, location: '' };

  prefix = words.slice(0, words.length - cityWords.length).join(' ');
  return { before: prefix, location: `${cityWords.join(' ')}, ${picked.join(', ')}` };
}

function parseRoleLine(line) {
  const { before, location } = splitTrailingLocation(line);
  let rest = before;
  let product = '';
  const productMatch = rest.match(/^(.*?)\s*\(([^()]+)\)\s*$/);
  if (productMatch) {
    rest = productMatch[1].trim();
    product = productMatch[2].trim();
  }
  return {
    role: normalizeRole(rest),
    product: normalizeProduct(product),
    location,
  };
}

function splitSections(lines) {
  const find = (name) => lines.findIndex((line) => line.toLowerCase() === name);
  const workIdx = find('work experience');
  const skillsIdx = find('skills');
  const educationIdx = find('education');

  if (workIdx < 0) throw new Error('Resume is missing the "Work Experience" section.');
  if (skillsIdx < 0) throw new Error('Resume is missing the "Skills" section.');
  if (educationIdx < 0) throw new Error('Resume is missing the "Education" section.');
  if (!(workIdx < skillsIdx && skillsIdx < educationIdx)) {
    throw new Error('Unexpected resume section order. Expected Work Experience → Skills → Education.');
  }

  return {
    header: lines.slice(0, workIdx),
    work: lines.slice(workIdx + 1, skillsIdx),
    skills: lines.slice(skillsIdx + 1, educationIdx),
    education: lines.slice(educationIdx + 1),
  };
}

function parseHeader(headerLines, links, fullText = '') {
  const lines = headerLines.filter(Boolean);
  if (lines.length === 0) throw new Error('Resume header is empty.');

  const name = cleanText(lines[0]);
  let phone = '';
  let email = '';
  const headlineParts = [];

  for (const line of lines.slice(1)) {
    if (!email) {
      const emailMatch = line.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i);
      if (emailMatch) {
        email = emailMatch[0];
        continue;
      }
    }
    if (!phone) {
      const phoneMatch = line.match(/\+?\d[\d\s().-]{7,}\d/);
      if (phoneMatch && !/[A-Za-z]{3,}/.test(line.replace(phoneMatch[0], ''))) {
        phone = cleanText(phoneMatch[0]);
        continue;
      }
    }
    const label = line.replace(/^[^A-Za-z]+/, '').trim();
    if (/^(GitHub Profile|LinkedIn Profile|Portfolio|Website|LeetCode Profile)$/i.test(label)) continue;
    if (/https?:\/\//i.test(line) || /\b(?:www\.)?(?:github|linkedin|leetcode)\.com\//i.test(line)) continue;
    headlineParts.push(line);
  }

  const linkUrls = (links || []).map((link) => (typeof link === 'string' ? link : link?.url)).filter(Boolean);
  if (!email) {
    const mailLink = linkUrls.find((url) => /^mailto:/i.test(url));
    if (mailLink) email = mailLink.replace(/^mailto:/i, '').split('?')[0];
  }

  let socials = collectSocials(linkUrls);
  if (socials.length === 0 && fullText) {
    socials = collectSocials(fullText.match(/https?:\/\/[^\s)]+/g) || []);
  }

  return {
    name,
    headline: polishHeadline(headlineParts.join(' ')),
    email,
    phone,
    socials,
  };
}

function parseWork(workLines) {
  const jobs = [];
  let currentJob = null;
  let currentRole = null;
  let lastLineEndedSentence = true;

  const pushRole = (line) => {
    if (!currentJob) return;
    const parsed = parseRoleLine(line);
    const previous = currentJob.roles[currentJob.roles.length - 1];
    currentRole = {
      role: parsed.role || 'Full Stack Developer',
      product: parsed.product || previous?.product || '',
      location: parsed.location || previous?.location || '',
      highlights: [],
    };
    currentJob.roles.push(currentRole);
    lastLineEndedSentence = true;
  };

  for (const line of workLines) {
    const companyMatch = line.match(COMPANY_PERIOD_RE);
    if (companyMatch) {
      currentJob = {
        company: cleanText(companyMatch[1]),
        period: normalizePeriod(companyMatch[2]),
        roles: [],
      };
      jobs.push(currentJob);
      currentRole = null;
      lastLineEndedSentence = true;
      continue;
    }

    if (!currentJob) continue;

    if (/^[–—•*]\s+/.test(line) || /^-\s+/.test(line)) {
      if (!currentRole) pushRole('');
      if (!currentRole) continue;
      currentRole.highlights.push(cleanHighlight(line.replace(/^[–—•*-]\s+/, '')));
      lastLineEndedSentence = /[.!?]$/.test(line);
      continue;
    }

    if (!currentRole) {
      pushRole(line);
      continue;
    }

    const continuation = !isRoleLine(line) || !lastLineEndedSentence;
    if (continuation) {
      const lastIndex = currentRole.highlights.length - 1;
      if (lastIndex >= 0) {
        currentRole.highlights[lastIndex] = cleanHighlight(`${currentRole.highlights[lastIndex]} ${line}`);
        lastLineEndedSentence = /[.!?]$/.test(line);
        continue;
      }
    }

    pushRole(line);
  }

  const flat = [];
  for (const job of jobs) {
    for (const role of job.roles) {
      if (role.highlights.length === 0) continue;
      flat.push({
        company: job.company,
        role: role.role,
        product: role.product || role.role,
        location: role.location,
        period: job.period,
        highlights: role.highlights,
      });
    }
  }
  return flat;
}

function parseSkills(skillLines) {
  const groups = [];
  let current = null;
  for (const line of skillLines) {
    const match = line.match(/^([A-Za-z][A-Za-z &/]{1,40}):\s*(.*)$/);
    if (match) {
      current = { category: normalizeCategory(match[1]), raw: match[2] };
      groups.push(current);
    } else if (current) {
      current.raw = `${current.raw} ${line}`;
    }
  }
  return groups
    .map(({ category, raw }) => ({
      category,
      skills: raw
        .split(',')
        .map(normalizeSkill)
        .filter(Boolean),
    }))
    .filter((group) => group.skills.length > 0);
}

function parseEducation(educationLines) {
  const lines = educationLines.filter(Boolean);
  const periodIdx = lines.findIndex((line) => DATE_PARTS_RE.test(line));
  if (periodIdx < 0) throw new Error('Could not find the education dates in the resume.');
  const period = normalizePeriod(lines[periodIdx]);
  const school = cleanText(lines[periodIdx].replace(DATE_PARTS_RE, '').replace(/\s*[–—−-]\s*$/, ''));
  const degreeLine = lines.find((_, index) => index !== periodIdx) || '';
  const { before, location } = splitTrailingLocation(degreeLine);
  return { degree: before, school, location, period };
}

function findPercent(text, patterns) {
  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match) {
      const value = match.slice(1).find((group) => group !== undefined);
      if (value) return value;
    }
  }
  return null;
}

function extractYears(headline) {
  const match = headline.match(/with\s+(\d+(?:\.\d+)?\+?)\s+years/i) || headline.match(/(\d+(?:\.\d+)?\+?)\s+years/i);
  return match ? match[1] : null;
}

function buildMetrics(jobs, years) {
  const highlights = jobs.flatMap((job) => job.highlights).join('\n');
  const metrics = [];
  if (years) {
    metrics.push({ value: years, suffix: ' yrs', label: 'BUILDING SCALABLE WEB APPS' });
  }
  const security = findPercent(highlights, [/unauthorized access incidents by (\d+)%/i]);
  if (security) {
    metrics.push({ value: security, suffix: '%', label: 'FEWER UNAUTHORIZED ACCESS INCIDENTS' });
  }
  const performance = findPercent(highlights, [
    /improving performance by (\d+)%/i,
    /(\d+)%\s+performance improvement/i,
  ]);
  if (performance) {
    metrics.push({ value: performance, suffix: '%', label: 'FASTER LARGE-DATASET RENDERING' });
  }
  const satisfaction = findPercent(highlights, [
    /user satisfaction by (\d+)%/i,
    /(\d+)%\s+(?:boost in\s+)?user satisfaction/i,
  ]);
  if (satisfaction) {
    metrics.push({ value: satisfaction, suffix: '%', label: 'HIGHER USER SATISFACTION' });
  }
  if (metrics.length < 4) {
    const errors = findPercent(highlights, [
      /user error rates? by (\d+)%/i,
      /(\d+)%\s+decrease in user error rates?/i,
    ]);
    if (errors) {
      metrics.push({ value: errors, suffix: '%', label: 'FEWER USER ERRORS' });
    }
  }
  if (metrics.length < 4) {
    const screens = highlights.match(/(\d+)\+\s+new,\s+user-centric screens/i);
    if (screens) {
      metrics.push({ value: `${screens[1]}+`, suffix: ' screens', label: 'DESIGNED FOR BETTER USABILITY' });
    }
  }
  return metrics.slice(0, 4);
}

function deriveRole(headline) {
  const base = headline.split(/\s+with\s+\d/i)[0].trim();
  return base || headline;
}

/**
 * @param {{ text: string, links?: Array<{ url?: string, text?: string } | string> }} input
 */
export function parseResume({ text, links = [] }) {
  if (!text || typeof text !== 'string') throw new Error('Resume text is required.');

  const lines = text
    .split(/\r?\n/)
    .map((line) => line.replace(/\u00a0/g, ' ').trim())
    .filter(Boolean)
    .filter((line) => !/^--\s*\d+\s+of\s+\d+\s*--$/.test(line));

  const sections = splitSections(lines);
  const header = parseHeader(sections.header, links, text);
  const jobs = parseWork(sections.work);
  const skills = parseSkills(sections.skills);
  const education = parseEducation(sections.education);
  const years = extractYears(header.headline);

  if (!header.name) throw new Error('Could not read the candidate name from the resume header.');
  if (!header.email) throw new Error('Could not read the email address from the resume header.');
  if (!header.headline) throw new Error('Could not read the headline from the resume header.');
  if (jobs.length === 0) throw new Error('No work experience entries could be parsed from the resume.');
  if (skills.length === 0) throw new Error('No skill groups could be parsed from the resume.');
  if (!education.degree || !education.school) throw new Error('Could not parse the education section.');

  return {
    name: header.name,
    headline: header.headline,
    role: deriveRole(header.headline),
    email: header.email,
    phone: header.phone,
    socials: header.socials,
    years,
    jobs,
    skills,
    education,
    metrics: buildMetrics(jobs, years),
  };
}

export const __testing = {
  normalizePeriod,
  normalizeRole,
  normalizeProduct,
  normalizeCategory,
  normalizeSkill,
  polishHeadline,
  cleanHighlight,
};
