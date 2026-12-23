import assert from 'node:assert/strict';
import test from 'node:test';
import { parseResume } from './resume-parser.mjs';
import {
  buildExperience,
  buildMetaDescription,
  isDuplicateOfSummary,
  mergeResume,
  parseDriveListing,
  refreshYears,
  resolveFolderId,
  updateHtmlDescription,
} from './sync-resume.mjs';

const CURRENT_RESUME_TEXT = `Sunny Kumar
Full Stack Developer(Java+Angular/React) with 4.5
years of experience building scalable web applications.
 +91-6283654856
# sunny274.kr@gmail.com
GitHub Profile
LinkedIn Profile
Work Experience
GlobalLogic June 2025 – Present
Full Stack Developer (User & Task Management Application) Noida, India
– Worked as a full-stack developer building a scalable User and Task Management platform supporting complex RBAC and hierarchical permissions for multi-level organizational workflows and access governance.
– Developed highly interactive frontend modules using Angular, TypeScript, and Angular Material, enabling efficient user onboarding, task lifecycle management, approval workflows, and seamless CRUD operations.
– Strengthened application security using JWT authentication, Angular route guards, backend authorization layers, and centralized error handling, reducing unauthorized access incidents by 40%.
Infosys Limited June 2022 - May 2025
Full stack Developer(Churn Analysis) Bhubaneshwar, India
– Worked closely with the design team to accurately translate Figma designs into visually appealing and user-friendly frontend code, leading to a 20% boost in user satisfaction and a 30% decrease in user error rates.
Frontend Developer(EMS)
– Optimized the table component for rendering large datasets by integrating pagination, virtual scrolling, and data caching techniques, resulting in a 30% performance improvement.
– Designed and developed 15+ new, user-centric screens and enhanced 20+ existing screens, improving usability.
Skills
Languages: Java, JavaScript, TypeScript, SQL, PL/SQL
Backend: Spring Boot, Spring Security, REST APIs, JWT Authentication, OAuth 2.0,
OIDC/SSO
Frontend: React.js, Redux, Angular, Angular Material, HTML, CSS
Databases Messaging: PostgreSQL, MySQL, MongoDB, Redis, Apache Kafka
Cloud DevOps: AWS, Docker, Git, Maven, Postman
Concepts: Microservices, RBAC, Authentication Authorization, Distributed Systems,
Object-Oriented Programming, Agile Development
Education
Lovely Professional University August 2016 – June 2020
Bachelor of Technology Jalandhar, Punjab

-- 1 of 1 --
`;

const CURRENT_LINKS = [
  { url: 'mailto:sunny274.kr@gmail.com', text: '# sunny274.kr@gmail.com' },
  { url: 'https://github.com/CodeWithSunny17', text: 'GitHub Profile' },
  { url: 'https://www.linkedin.com/in/sunny-kumar-b1976b146/', text: 'LinkedIn Profile' },
];

const OLDER_RESUME_TEXT = `Sunny Kumar
Full Stack Developer with 4+ years of experience building scalable web applications using Java, Spring Boot, Angular, React, and cloud-native technologies.
 +91-6283654856
# sunny274.kr@gmail.com
GitHub Profile
LinkedIn Profile
Work Experience
GlobalLogic June 2025 – Present
Full Stack Developer (User & Task Management Application) Noida, India
– Built backend-driven time-tracking and productivity analytics dashboards providing managers with real-time daily and weekly performance insights across multiple operational teams.
– Strengthened application security using JWT authentication, Angular route guards, backend authorization layers, and centralized error handling, reducing unauthorized access incidents by 40%.
Infosys Limited June 2022 - May 2025
Full stack Developer(Churn Analysis) Bhubaneshwar, India
– Worked closely with the design team to accurately translate Figma designs, leading to a 20% boost in user satisfaction and a 30% decrease in user error rates.
Frontend Developer(EMS)
– Designed and developed 15+ new, user-centric screens and enhanced 20+ existing screens, improving usability.
– Optimized the table component for rendering large datasets, resulting in a 30% performance improvement.
Skills
Languages: Java, TypeScript, JavaScript, SQL
Backend: Spring Boot, Spring Security, Spring Data JPA, REST APIs, JWT Authentication, OAuth 2.0, OIDC/SSO
Frontend: Angular, Angular Material, HTML, CSS, React.js, Redux
Databases Messaging: PostgreSQL, MongoDB, Redis, Apache Kafka
Tools: Docker, Git, Maven, Postman
Concepts: RBAC, Authentication Authorization, Microservices, Distributed Systems, Object-Oriented Programming, Database Design
Education
Lovely Professional University August 2016 – June 2020
Bachelor of Technology Jalandhar, Punjab
`;

function existingPortfolio() {
  return {
    name: 'Sunny Kumar',
    role: 'Full Stack Developer (Java + Angular/React)',
    headline: 'Full Stack Developer (Java + Angular/React) with 4.5 years of experience building scalable web applications.',
    tagline: 'Full Stack Developer | Java + Angular / React',
    intro: 'I bring 4.5 years of experience building scalable web applications with Java, Spring Boot, Angular, and React.',
    availability: 'FULL STACK DEVELOPER | OPEN TO OPPORTUNITIES',
    location: 'BASED IN INDIA | WORKING EVERYWHERE',
    email: 'sunny274.kr@gmail.com',
    phone: '+91-6283654856',
    socials: [
      { label: 'GitHub', url: 'https://github.com/CodeWithSunny17' },
      { label: 'LinkedIn', url: 'https://www.linkedin.com/in/sunny-kumar-b1976b146/' },
    ],
    metrics: [
      { value: '4.5', suffix: ' yrs', label: 'BUILDING SCALABLE WEB APPS' },
      { value: '40', suffix: '%', label: 'FEWER UNAUTHORIZED ACCESS INCIDENTS' },
      { value: '30', suffix: '%', label: 'FASTER LARGE-DATASET RENDERING' },
      { value: '20', suffix: '%', label: 'HIGHER USER SATISFACTION' },
    ],
    experience: [
      {
        company: 'GlobalLogic',
        role: 'Full Stack Developer',
        product: 'User & Task Management Platform',
        location: 'Noida, India',
        period: 'June 2025 – Present',
        summary:
          'Building a scalable User and Task Management platform supporting complex RBAC and hierarchical permissions for multi-level organizational workflows and access governance.',
        highlights: ['Old hand-polished bullet that should be replaced.'],
        tags: ['Angular', 'TypeScript', 'Angular Material', 'Spring Boot', 'OIDC / SSO', 'JWT', 'AWS'],
      },
      {
        company: 'Infosys Limited',
        role: 'Full Stack Developer',
        product: 'Churn Analysis',
        location: 'Bhubaneshwar, India',
        period: 'June 2022 – May 2025',
        summary: 'Developed an intelligent analytics experience.',
        highlights: ['Old churn bullet.'],
        tags: ['React.js', 'Redux', 'JavaScript', 'Java', 'Spring Boot', 'OpenAI API'],
      },
      {
        company: 'Infosys Limited',
        role: 'Frontend Developer',
        product: 'Employee Management System',
        location: 'Bhubaneshwar, India',
        period: 'June 2022 – May 2025',
        summary: 'Improved a large employee management application.',
        highlights: ['Old EMS bullet.'],
        tags: ['React.js', 'JavaScript', 'Spring Boot', 'Pagination', 'Virtual Scrolling', 'Performance'],
      },
    ],
    featuredProject: 'User & Task Management Platform',
    skills: [],
    about: 'A full stack developer with 4.5 years of experience, I build scalable web applications with Java, Spring Boot, Angular, and React.',
    education: {
      degree: 'Bachelor of Technology',
      school: 'Lovely Professional University',
      location: 'Jalandhar, Punjab',
      period: 'August 2016 – June 2020',
    },
    theme: { name: 'Orbital Systems', background: '#f5f1e9', accent: '#d45d3f', surface: '#ebe5d9' },
  };
}

test('parses the current LaTeX resume template', () => {
  const parsed = parseResume({ text: CURRENT_RESUME_TEXT, links: CURRENT_LINKS });

  assert.equal(parsed.name, 'Sunny Kumar');
  assert.equal(
    parsed.headline,
    'Full Stack Developer (Java + Angular/React) with 4.5 years of experience building scalable web applications.'
  );
  assert.equal(parsed.role, 'Full Stack Developer (Java + Angular/React)');
  assert.equal(parsed.email, 'sunny274.kr@gmail.com');
  assert.equal(parsed.phone, '+91-6283654856');
  assert.equal(parsed.years, '4.5');
  assert.deepEqual(parsed.socials, [
    { label: 'GitHub', url: 'https://github.com/CodeWithSunny17' },
    { label: 'LinkedIn', url: 'https://www.linkedin.com/in/sunny-kumar-b1976b146/' },
  ]);

  assert.equal(parsed.jobs.length, 3);
  assert.deepEqual(
    parsed.jobs.map((job) => [job.company, job.role, job.product, job.location, job.period]),
    [
      ['GlobalLogic', 'Full Stack Developer', 'User & Task Management Platform', 'Noida, India', 'June 2025 – Present'],
      ['Infosys Limited', 'Full Stack Developer', 'Churn Analysis', 'Bhubaneshwar, India', 'June 2022 – May 2025'],
      ['Infosys Limited', 'Frontend Developer', 'Employee Management System', 'Bhubaneshwar, India', 'June 2022 – May 2025'],
    ]
  );
  assert.equal(parsed.jobs[0].highlights.length, 3);
  assert.match(parsed.jobs[0].highlights[0], /^Worked as a full-stack developer building/);
  assert.equal(parsed.jobs[1].highlights.length, 1);
  assert.equal(parsed.jobs[2].highlights.length, 2);

  assert.deepEqual(parsed.metrics, [
    { value: '4.5', suffix: ' yrs', label: 'BUILDING SCALABLE WEB APPS' },
    { value: '40', suffix: '%', label: 'FEWER UNAUTHORIZED ACCESS INCIDENTS' },
    { value: '30', suffix: '%', label: 'FASTER LARGE-DATASET RENDERING' },
    { value: '20', suffix: '%', label: 'HIGHER USER SATISFACTION' },
  ]);

  assert.deepEqual(
    parsed.skills.map((group) => group.category),
    ['LANGUAGES', 'BACKEND', 'FRONTEND', 'DATABASES & MESSAGING', 'CLOUD & DEVOPS', 'CONCEPTS']
  );
  assert.deepEqual(parsed.skills[1].skills, [
    'Spring Boot',
    'Spring Security',
    'REST APIs',
    'JWT Authentication',
    'OAuth 2.0',
    'OIDC / SSO',
  ]);
  assert.ok(parsed.skills[5].skills.includes('Authentication & Authorization'));

  assert.deepEqual(parsed.education, {
    degree: 'Bachelor of Technology',
    school: 'Lovely Professional University',
    location: 'Jalandhar, Punjab',
    period: 'August 2016 – June 2020',
  });
});

test('parses the older resume variant and falls back to URLs in the text', () => {
  const text = OLDER_RESUME_TEXT.replace(
    'GitHub Profile\nLinkedIn Profile',
    'GitHub: https://github.com/CodeWithSunny17\nLinkedIn: https://www.linkedin.com/in/sunny-kumar-b1976b146/'
  );
  const parsed = parseResume({ text, links: [] });

  assert.equal(parsed.years, '4+');
  assert.equal(parsed.role, 'Full Stack Developer');
  assert.equal(
    parsed.headline,
    'Full Stack Developer with 4+ years of experience building scalable web applications using Java, Spring Boot, Angular, React, and cloud-native technologies.'
  );
  assert.deepEqual(parsed.socials, [
    { label: 'GitHub', url: 'https://github.com/CodeWithSunny17' },
    { label: 'LinkedIn', url: 'https://www.linkedin.com/in/sunny-kumar-b1976b146/' },
  ]);
  assert.deepEqual(
    parsed.skills.map((group) => group.category),
    ['LANGUAGES', 'BACKEND', 'FRONTEND', 'DATABASES & MESSAGING', 'TOOLS', 'CONCEPTS']
  );
  assert.deepEqual(parsed.metrics.map((metric) => `${metric.value}${metric.suffix}`), [
    '4+ yrs',
    '40%',
    '30%',
    '20%',
  ]);
  assert.equal(parsed.education.degree, 'Bachelor of Technology');
});

test('rejects a document that is not a resume', () => {
  assert.throws(() => parseResume({ text: 'Just some notes without the expected sections.' }), /Work Experience/);
});

test('parses Drive folder listings and selects the newest PDF', () => {
  const entries = [
    ['newer-other', ['parent'], 'resume-new-other.pdf', 'application/pdf', 0, 0, 0, 0, 0, 2000, 1500, 0, 0, 111],
    ['newest-274', ['parent'], 'resume-new-274.pdf', 'application/pdf', 0, 0, 0, 0, 0, 3000, 2500, 0, 0, 222],
    ['older', ['parent'], 'resume-old.pdf', 'application/pdf', 0, 0, 0, 0, 0, 1000, 900, 0, 0, 333],
    ['notes', ['parent'], 'notes.txt', 'text/plain', 0, 0, 0, 0, 0, 9999, 9999, 0, 0, 10],
    ['folder', ['parent'], 'folder.pdf', 'application/vnd.google-apps.folder', 0, 0, 0, 0, 0, 9998, 9998, 0, 0, 0],
  ];
  const json = JSON.stringify([entries]);
  const html = `<html><script>window['_DRIVE_ivd'] = '${json.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}';</script></html>`;
  const listing = parseDriveListing(html);

  assert.equal(listing.length, 3);
  assert.deepEqual(listing.map((entry) => entry.id), ['newest-274', 'newer-other', 'older']);
  assert.equal(listing[0].modifiedAt, new Date(3000).toISOString());
  assert.equal(listing[0].size, 222);
  assert.throws(() => parseDriveListing('<html></html>'), /Drive file listing/);
});

test('resolves folder URLs and raw Drive folder IDs', () => {
  assert.equal(
    resolveFolderId('https://drive.google.com/drive/folders/1vr-aVn9isZesgSfqH7oqEz6m85gaQ4YM?usp=sharing'),
    '1vr-aVn9isZesgSfqH7oqEz6m85gaQ4YM'
  );
  assert.equal(resolveFolderId('1vr-aVn9isZesgSfqH7oqEz6m85gaQ4YM'), '1vr-aVn9isZesgSfqH7oqEz6m85gaQ4YM');
  assert.equal(resolveFolderId(''), '1vr-aVn9isZesgSfqH7oqEz6m85gaQ4YM');
});

test('refreshes the years mentioned in editorial copy', () => {
  assert.equal(
    refreshYears('I bring 4.5 years of experience and 4+ years of focus.', '5'),
    'I bring 5 years of experience and 5 years of focus.'
  );
  assert.equal(refreshYears('', '5'), '');
});

test('keeps the curated summary and drops a duplicate first bullet', () => {
  const existing = existingPortfolio();
  const parsed = parseResume({ text: CURRENT_RESUME_TEXT, links: CURRENT_LINKS });
  const experience = buildExperience(existing, parsed);
  const globallogic = experience[0];

  assert.match(globallogic.summary, /^Building a scalable User and Task Management platform/);
  assert.equal(globallogic.highlights.length, 2);
  assert.match(globallogic.highlights[0], /^Developed highly interactive frontend modules/);
  assert.deepEqual(globallogic.tags, existing.experience[0].tags);
  assert.ok(isDuplicateOfSummary(parsed.jobs[0].highlights[0], globallogic.summary));
  assert.equal(isDuplicateOfSummary(parsed.jobs[1].highlights[0], 'Developed an intelligent analytics experience.'), false);
});

test('merges parsed resume fields while preserving editorial fields', () => {
  const existing = existingPortfolio();
  const parsed = parseResume({ text: OLDER_RESUME_TEXT, links: CURRENT_LINKS });
  const merged = mergeResume(existing, parsed);

  assert.equal(merged.headline, parsed.headline);
  assert.equal(merged.role, 'Full Stack Developer');
  assert.equal(merged.experienceYears, undefined);
  assert.equal(merged.tagline, existing.tagline);
  assert.equal(merged.availability, existing.availability);
  assert.equal(merged.location, existing.location);
  assert.equal(merged.theme, existing.theme);
  assert.equal(merged.featuredProject, 'User & Task Management Platform');
  assert.match(merged.intro, /^I bring 4\+ years of experience/);
  assert.match(merged.about, /with 4\+ years of experience/);
  assert.deepEqual(merged.metrics.map((metric) => metric.value), ['4+', '40', '30', '20']);
  assert.deepEqual(merged.skills, parsed.skills);
  assert.deepEqual(merged.education, parsed.education);
  assert.equal(merged.experience[0].summary, existing.experience[0].summary);
  assert.equal(merged.experience[0].highlights[0], parsed.jobs[0].highlights[0]);
});

test('derives defaults for a newly added role and updates the featured project', () => {
  const existing = existingPortfolio();
  const parsed = parseResume({ text: CURRENT_RESUME_TEXT, links: CURRENT_LINKS });
  parsed.jobs = [
    {
      company: 'Acme Corp',
      role: 'Backend Developer',
      product: 'Payments',
      location: 'Pune, India',
      period: 'January 2025 – Present',
      highlights: ['Built Java Spring Boot microservices with Kafka and Docker for payment processing.'],
    },
  ];
  parsed.skills = [];
  parsed.metrics = [];

  const merged = mergeResume(existing, parsed);
  assert.equal(merged.experience.length, 1);
  assert.deepEqual(merged.experience[0], {
    company: 'Acme Corp',
    role: 'Backend Developer',
    product: 'Payments',
    location: 'Pune, India',
    period: 'January 2025 – Present',
    summary: 'Backend Developer on Payments at Acme Corp.',
    highlights: ['Built Java Spring Boot microservices with Kafka and Docker for payment processing.'],
    tags: ['Spring Boot', 'Java', 'Apache Kafka', 'Docker', 'Microservices'],
  });
  assert.equal(merged.featuredProject, 'Payments');
  assert.deepEqual(merged.skills, existing.skills);
  assert.deepEqual(merged.metrics, existing.metrics);
});

test('builds the meta description for current and older headline styles', () => {
  const existing = existingPortfolio();
  const parsed = parseResume({ text: CURRENT_RESUME_TEXT, links: CURRENT_LINKS });
  const current = mergeResume(existing, parsed);
  assert.equal(
    buildMetaDescription(current),
    'Sunny Kumar — Full Stack Developer (Java + Angular/React) with 4.5 years of experience building scalable web applications with Java, Spring Boot, Angular, and React.'
  );

  const olderParsed = parseResume({ text: OLDER_RESUME_TEXT, links: CURRENT_LINKS });
  const older = mergeResume(existing, olderParsed);
  assert.equal(
    buildMetaDescription(older),
    'Sunny Kumar — Full Stack Developer with 4+ years of experience building scalable web applications using Java, Spring Boot, Angular, React, and cloud-native technologies.'
  );
});

test('updates only the meta description in index.html', () => {
  const html = `<!doctype html>
<html lang="en">
  <head>
    <meta name="description" content="Old description" />
    <title>Portfolio</title>
  </head>
  <body></body>
</html>`;
  const profile = {
    name: 'Sunny Kumar',
    headline: 'Full Stack Developer with 5 years of experience building web apps.',
    skills: [{ category: 'BACKEND', skills: ['Java', 'Spring Boot'] }],
  };
  const updated = updateHtmlDescription(html, profile);
  assert.ok(
    updated.includes(
      '<meta name="description" content="Sunny Kumar — Full Stack Developer with 5 years of experience building web apps with Java and Spring Boot." />'
    )
  );
  assert.ok(updated.includes('<title>Portfolio</title>'));
  assert.ok(!updated.includes('Old description'));

  const inserted = updateHtmlDescription('<html><head><title>X</title></head></html>', profile);
  assert.ok(inserted.includes('<meta name="description" content="Sunny Kumar'));
});
