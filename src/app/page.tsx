import { ExperienceLoader } from '@/components/hero/ExperienceLoader';
import { StoryController } from '@/components/sections/StoryController';
import { Cursor } from '@/components/ui/Cursor';
import { NAV, SITE } from '@/config/site';

const orgSchema = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: 'Adwordix',
  url: SITE.url,
  slogan: "We don't just rank websites. We engineer digital growth.",
  description: 'AI-Powered SEO & Digital Growth Agency.',
  knowsAbout: ['SEO', 'Generative Engine Optimization', 'Answer Engine Optimization', 'Technical SEO', 'Local SEO', 'Google Ads'],
};

/**
 * All copy is server-rendered HTML (crawlable). The WebGL canvas is a fixed,
 * aria-hidden layer behind it and is loaded lazily on the client.
 */
export default function Home() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(orgSchema) }} />
      <ExperienceLoader />
      <StoryController />
      <Cursor />

      <header className="site-header">
        <a href="#hero" className="logo" aria-label="Adwordix home">
          <span className="logo-mark" aria-hidden />
          ADWORDIX
        </a>
        <nav aria-label="Primary">
          <ul>
            {NAV.map((n) => (
              <li key={n.href}>
                <a href={n.href}>{n.label}</a>
              </li>
            ))}
          </ul>
        </nav>
        <a href="#audit" className="btn btn--ghost btn--sm">
          Get Free SEO Audit
        </a>
      </header>

      <main id="story">
        {/* HERO ------------------------------------------------------------ */}
        <section id="hero" className="hero" aria-labelledby="hero-title">
          <div className="hero-inner">
            <p className="hero-status">
              <span className="pulse" aria-hidden /> ADWORDIX DIGITAL GROWTH ENGINE // ONLINE
            </p>
            <h1 id="hero-title" className="hero-title">
              <span className="hero-line">
                <span>WE ENGINEER</span>
              </span>
              <span className="hero-line">
                <span className="grad">DIGITAL GROWTH.</span>
              </span>
            </h1>
            <p className="hero-copy">
              Make your brand discoverable across Google, AI search engines and the next generation of digital experiences.
            </p>
            <div className="hero-cta">
              <a href="#scene-world" className="btn btn--primary">
                Explore Our Universe <span aria-hidden>↓</span>
              </a>
              <a href="#audit" className="btn btn--ghost">
                Get Free SEO Audit
              </a>
            </div>
          </div>
          <p className="hero-hint">
            <span className="only-fine">Move over the globe to X-ray the digital world · hold to scan deeper · click a market</span>
            <span className="only-coarse">Tap the globe to scan · tap a market to focus</span>
          </p>
        </section>

        {/* SCENE 01 -------------------------------------------------------- */}
        <section id="scene-world" className="chapter chapter--right" aria-labelledby="s1-title">
          <div className="story-panel">
            <p className="eyebrow" data-reveal>
              SCENE 01 — THE DIGITAL WORLD
            </p>
            <h2 id="s1-title" data-reveal>
              EVERY BUSINESS EXISTS IN A <span className="grad">DIGITAL WORLD.</span>
            </h2>
            <p data-reveal>
              Your customers are searching, comparing and discovering businesses across a constantly evolving digital ecosystem.
            </p>
            <ul className="stat-list" data-reveal>
              <li>
                <strong>13</strong> digital markets mapped
              </li>
              <li>
                <strong>18</strong> live data routes
              </li>
              <li>
                <strong>24/7</strong> search demand
              </li>
            </ul>
            <p className="footnote" data-reveal>
              Visualisation uses illustrative data.
            </p>
          </div>
        </section>

        {/* SCENE 02 -------------------------------------------------------- */}
        <section id="scene-search" className="chapter chapter--left" aria-labelledby="s2-title">
          <div className="story-panel">
            <p className="eyebrow" data-reveal>
              SCENE 02 — THE SEARCH ECOSYSTEM
            </p>
            <h2 id="s2-title" data-reveal>
              BE WHERE YOUR CUSTOMERS ARE <span className="grad">SEARCHING.</span>
            </h2>
            <p data-reveal>
              Search engines, queries, intent, rankings and discovery form a living network around every market. We map it, then
              position your brand at every point where demand turns into a click.
            </p>
            <ul className="tag-list" data-reveal aria-label="What we visualise">
              <li>Search engines</li>
              <li>Search queries</li>
              <li>Keywords</li>
              <li>Search intent</li>
              <li>Organic rankings</li>
              <li>Website discovery</li>
            </ul>
          </div>
        </section>

        {/* EXIT → SCENE 03 teaser ------------------------------------------ */}
        <section id="scene-exit" className="chapter chapter--center" aria-labelledby="s3-title">
          <div className="exit-veil" aria-hidden />
          <div className="story-panel story-panel--center">
            <p className="eyebrow" data-reveal>
              SCENE 03 — THE AI REVOLUTION
            </p>
            <h2 id="s3-title" data-reveal>
              SEARCH IS NO LONGER <span className="grad">JUST ABOUT GOOGLE.</span>
            </h2>
            <p data-reveal>
              Your audience is discovering brands through traditional search engines and AI-powered answer platforms. Your
              visibility strategy must evolve.
            </p>
            <p className="footnote" data-reveal>
              Prototype checkpoint — the AI neural-network scene is built in Phase 3.
            </p>
          </div>
        </section>
      </main>

      <section id="audit" className="audit" aria-labelledby="audit-title">
        <div className="audit-inner">
          <p className="eyebrow">adx://growth/audit</p>
          <h2 id="audit-title">LET&apos;S BUILD YOUR NEXT GROWTH STORY.</h2>
          <p>
            The terminal-style lead form with validation and a real submission endpoint arrives in Phase 5. Until a backend is
            connected, this prototype does not collect or pretend to submit data.
          </p>
        </div>
        <footer className="site-footer">
          <span>© {new Date().getFullYear()} Adwordix</span>
          <span>AI-Powered SEO &amp; Digital Growth Agency</span>
        </footer>
      </section>
    </>
  );
}
