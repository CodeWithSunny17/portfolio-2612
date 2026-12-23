import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import data from '../data.json';
import '../style.css';
import { Button } from './components/ui/button';
import { Badge } from './components/ui/badge';
import { Card } from './components/ui/card';

function Orbit() {
  return (
    <div className="hero-art" aria-hidden="true">
      <div className="orbital-glow" />
      <div className="orbit-ring ring-one">
        <div className="orbit-spin">
          <i className="orbit-dot" />
        </div>
      </div>
      <div className="orbit-ring ring-two">
        <div className="orbit-spin">
          <i className="orbit-dot" />
        </div>
      </div>
      <div className="orbit-ring ring-three">
        <div className="orbit-spin">
          <i className="orbit-dot" />
        </div>
      </div>
      <div className="planet">
        <span className="planet-shine" />
        <span className="planet-core" />
      </div>
      <span className="glass-chip chip-top">SYSTEMS / 01</span>
      <span className="glass-chip chip-right">DESIGN × ENGINEERING</span>
      <span className="glass-chip chip-bottom">JAVA · SPRING · WEB</span>
    </div>
  );
}

function Dashboard() {
  const kpis = [
    ['OPEN TASKS', '248', '↑ 12% this week'],
    ['IN REVIEW', '36', 'Across 4 teams'],
    ['ON TIME', '94.8%', '↑ 3.2% this month'],
  ];
  const bars = [35, 57, 43, 76, 61, 90, 72, 100, 79, 62, 91, 83];

  return (
    <div
      className="ui-window"
      role="img"
      aria-label="Preview of the User & Task Management Platform dashboard showing 248 open tasks, 36 in review, 94.8% on-time rate, and 7-day team throughput."
    >
      <div className="window-head" aria-hidden="true">
        <div className="window-dots">
          <i />
          <i />
          <i />
        </div>
        <span>WORKSPACE / OVERVIEW</span>
        <span>…</span>
      </div>
      <div className="window-body" aria-hidden="true">
        <aside>
          <b />
          <i />
          <i />
          <i />
          <i />
        </aside>
        <div className="dashboard">
          <div className="dash-title">
            <span>Good morning, team</span>
            <small className="dash-live">LIVE</small>
          </div>
          <div className="dash-cards">
            {kpis.map(([label, value, trend]) => (
              <div key={label}>
                <small>{label}</small>
                <b>{value}</b>
                <i>{trend}</i>
              </div>
            ))}
          </div>
          <div className="chart">
            <div className="chart-caption">
              <span>Team throughput</span>
              <small>LAST 7 DAYS</small>
            </div>
            <div className="bars">
              {bars.map((h, i) => (
                <i key={i} style={{ '--h': `${h}%` }} />
              ))}
            </div>
          </div>
          <div className="dash-foot">
            <span>Editor → QC → Manager → Pod Lead</span>
            <span>Updated just now</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function SunIcon() {
  return (
    <svg
      width="17"
      height="17"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
    </svg>
  );
}

function MoonIcon() {
  return (
    <svg
      width="17"
      height="17"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
    </svg>
  );
}

function ThemeToggle() {
  const [theme, setTheme] = useState(() =>
    typeof document !== 'undefined' && document.documentElement.dataset.theme === 'light'
      ? 'light'
      : 'dark'
  );

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem('portfolio-theme', theme);
    } catch {
      /* storage unavailable — theme still applies for this session */
    }
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', theme === 'dark' ? '#08080a' : '#f4efe7');
    }
  }, [theme]);

  const nextTheme = theme === 'dark' ? 'light' : 'dark';

  return (
    <button
      type="button"
      className="theme-toggle"
      onClick={() => setTheme(nextTheme)}
      aria-label={`Switch to ${nextTheme} mode`}
      title={`Switch to ${nextTheme} mode`}
    >
      {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
    </button>
  );
}

function CopyEmailButton({ email }) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(email);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  }

  return (
    <button
      type="button"
      className="copy-button"
      onClick={handleCopy}
      data-copied={copied ? 'true' : 'false'}
      aria-label={`Copy ${email} to clipboard`}
    >
      <span aria-live="polite">{copied ? 'Copied!' : 'Copy email'}</span>
    </button>
  );
}

function App() {
  const project = data.experience?.find((item) => item.product === data.featuredProject);
  const year = new Intl.DateTimeFormat('en', { year: 'numeric' }).format(new Date());

  // Deep links (e.g. /#work) arrive before React mounts the sections,
  // so the browser's native anchor jump has nothing to scroll to. Redo it once mounted,
  // and re-align after web fonts swap in unless the visitor already started scrolling.
  useEffect(() => {
    let id = window.location.hash.slice(1);
    try {
      id = decodeURIComponent(id);
    } catch {
      /* keep raw hash */
    }
    if (!id) return undefined;

    let cancelled = false;
    let lastY = null;
    const jump = () => {
      if (cancelled) return;
      const target = document.getElementById(id);
      if (!target) return;
      // Bypass `scroll-behavior: smooth` so deep links land instantly.
      const root = document.documentElement;
      const prev = root.style.scrollBehavior;
      root.style.scrollBehavior = 'auto';
      target.scrollIntoView({ block: 'start' });
      root.style.scrollBehavior = prev;
      lastY = window.scrollY;
    };

    const raf = window.requestAnimationFrame(jump);
    document.fonts?.ready.then(() => {
      if (cancelled || lastY === null) return;
      if (Math.abs(window.scrollY - lastY) <= 4) {
        window.requestAnimationFrame(jump);
      }
    });

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <>
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>

      <header className="topbar">
        <div className="topbar-inner">
          <a className="wordmark" href="#home" translate="no">
            {data.name}
            <span className="brand-dot" aria-hidden="true">
              .
            </span>
          </a>
          <nav aria-label="Primary">
            <a href="#work">Experience</a>
            <a href="#craft">Toolkit</a>
            <a href="#about">About</a>
          </nav>
          <div className="topbar-actions">
            <ThemeToggle />
            <a className="nav-contact" href={`mailto:${data.email}`}>
              Let’s talk <span aria-hidden="true">→</span>
            </a>
          </div>
        </div>
      </header>

      <main id="main-content">
        <section id="home" className="hero">
          <div className="hero-copy">
            <div className="eyebrow">
              <i className="status-dot" aria-hidden="true" />
              <span>{data.availability}</span>
            </div>
            <p className="hero-name" translate="no">
              {data.name.toUpperCase()}
            </p>
            <h1>
              I build
              <br />
              <em>useful things.</em>
            </h1>
            <p className="intro">{data.intro}</p>
            <div className="hero-actions">
              <Button asChild>
                <a href="#work">
                  Explore my work{' '}
                  <span className="arrow" aria-hidden="true">
                    →
                  </span>
                </a>
              </Button>
              <a className="text-link" href={`mailto:${data.email}`}>
                Get in touch <span aria-hidden="true">→</span>
              </a>
            </div>
            <div className="hero-foot">
              <span>{data.location}</span>
              <span className="mono">BUILDING WITH INTENTION | SINCE 2022</span>
            </div>
          </div>
          <Orbit />
        </section>

        <section className="quick-facts" aria-label="Quick highlights">
          <span>JAVA FULL STACK DEVELOPER</span>
          <i className="fact-sep" aria-hidden="true" />
          <span className="highlight">4.5&nbsp;YEARS EXPERIENCE</span>
          <i className="fact-sep" aria-hidden="true" />
          <span translate="no">ANGULAR | REACT | SPRING BOOT</span>
          <i className="fact-sep" aria-hidden="true" />
          <span>INDIA → EVERYWHERE</span>
        </section>

        {data.metrics?.length > 0 && (
          <section className="metrics" aria-label="Impact metrics">
            {data.metrics.map((m) => (
              <div className="metric" key={m.label}>
                <div className="metric-value">
                  <strong>{m.value}</strong>
                  <span>{m.suffix}</span>
                </div>
                <small>{m.label}</small>
              </div>
            ))}
          </section>
        )}

        <section id="work" className="section work-section">
          <div className="section-heading">
            <div>
              <span className="section-kicker">01 — THE JOURNEY</span>
              <h2>
                Work that <em>works.</em>
              </h2>
            </div>
            <p>Thoughtful systems, useful interfaces, and the details that make them feel effortless.</p>
          </div>
          <div className="experience-list">
            {data.experience?.map((job, i) => (
              <article className="experience-card" key={`${job.company}-${job.product}`}>
                <div className="experience-meta">
                  <span className="section-kicker">
                    0{i + 1} / {job.period}
                  </span>
                  <span>{job.location}</span>
                </div>
                <div className="experience-content">
                  <div className="experience-title">
                    <h3 translate="no">{job.company}</h3>
                    <span>{job.role}</span>
                  </div>
                  <div className="experience-detail">
                    <h4>{job.product}</h4>
                    <p>{job.summary}</p>
                    <ul>
                      {job.highlights.map((point) => (
                        <li key={point}>{point}</li>
                      ))}
                    </ul>
                    <div className="tag-list">
                      {job.tags.map((tag) => (
                        <Badge key={tag} translate="no">
                          {tag}
                        </Badge>
                      ))}
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>

        {project && (
          <section className="feature" aria-labelledby="featured-project-title">
            <div className="feature-label">
              <span className="section-kicker">SELECTED BUILD | 01</span>
              <span className="feature-index">01 / 03</span>
            </div>
            <div className="feature-main">
              <div>
                <p className="feature-overline">
                  {project.company} | {project.role}
                </p>
                <h2 id="featured-project-title">{project.product}</h2>
                <p className="feature-desc">
                  {project.summary} {project.highlights[2]}
                </p>
                <div className="feature-tags">
                  {project.tags.map((tag) => (
                    <Badge key={tag} translate="no">
                      {tag}
                    </Badge>
                  ))}
                </div>
              </div>
              <Dashboard />
            </div>
          </section>
        )}

        <section className="section toolkit-section" id="craft">
          <div className="section-heading">
            <div>
              <span className="section-kicker">02 — THE TOOLKIT</span>
              <h2>
                Built with <em>purpose.</em>
              </h2>
            </div>
            <p>A practical stack for delivering dependable products from interface to infrastructure.</p>
          </div>
          <Card className="toolkit-grid">
            {data.skills?.map((group, i) => (
              <article className="toolkit-card" key={group.category}>
                <span className="toolkit-number">0{i + 1}</span>
                <div>
                  <h3>{group.category}</h3>
                  <div className="toolkit-tags">
                    {group.skills.map((skill) => (
                      <Badge key={skill} translate="no">
                        {skill}
                      </Badge>
                    ))}
                  </div>
                </div>
                <span className="toolkit-arrow" aria-hidden="true">
                  →
                </span>
              </article>
            ))}
          </Card>
        </section>

        <section className="about-section" id="about">
          <div className="about-mark" aria-hidden="true">
            S<span>.</span>
          </div>
          <div>
            <span className="section-kicker">03 — A LITTLE ABOUT ME</span>
            <h2>
              Curious by nature.
              <br />
              <em>Engineer by craft.</em>
            </h2>
            <p className="about-copy">{data.about}</p>
            {data.education && (
              <div className="education">
                <span className="section-kicker">EDUCATION</span>
                <div className="education-detail">
                  <strong>{data.education.degree}</strong>
                  <span>
                    {data.education.school} | {data.education.location}
                  </span>
                  <small>{data.education.period}</small>
                </div>
              </div>
            )}
          </div>
          <aside className="about-note" aria-label="Engineering approach">
            <span>MY APPROACH</span>
            <p>
              Start with the people.
              <br />
              Get clear on the system.
              <br />
              Make every detail count.
            </p>
            <span className="about-star" aria-hidden="true">
              *
            </span>
          </aside>
        </section>

        <section className="contact-section" id="contact">
          <div className="contact-left">
            <span className="section-kicker">04 — YOUR NEXT MOVE</span>
            <h2>
              Have a good
              <br />
              problem to <em>solve?</em>
            </h2>
            <p>Let’s make something that works beautifully.</p>
          </div>
          <div className="contact-right">
            <div className="email-row">
              <a className="contact-email" href={`mailto:${data.email}`}>
                {data.email}
              </a>
              <CopyEmailButton email={data.email} />
            </div>
            <div className="socials">
              {data.socials?.map((item) => (
                <a
                  key={item.label}
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {item.label} <span aria-hidden="true">↗</span>
                </a>
              ))}
            </div>
            <span className="contact-aside">Usually replies within a day</span>
          </div>
        </section>
      </main>

      <footer>
        <a className="wordmark" href="#home" translate="no">
          {data.name}
          <span className="brand-dot" aria-hidden="true">
            .
          </span>
        </a>
        <span>DESIGNED &amp; BUILT WITH INTENTION</span>
        <span translate="no">
          © {year} {data.name.toUpperCase()}
        </span>
        <a className="back-to-top" href="#home">
          Back to top <span aria-hidden="true">↑</span>
        </a>
      </footer>
    </>
  );
}

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
