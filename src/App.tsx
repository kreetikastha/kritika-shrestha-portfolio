import { useEffect, useRef, useState, type ReactNode } from "react";
import { firebaseConfigured } from "./firebase-config";
import type { PortfolioItem, PortfolioItemType } from "./portfolio";

type Theme = "light" | "dark";

type PopupDetails = {
  eyebrow: string;
  title: string;
  summary?: string;
  meta?: string;
  technologies?: string[];
  link?: string;
  imageSrc?: string;
  imageAlt?: string;
};

const portfolioSections: { type: PortfolioItemType; title: string }[] = [
  { type: "project", title: "Projects" },
  { type: "case-study", title: "Case Studies" },
  { type: "certificate", title: "Certificates" },
  { type: "achievement", title: "Achievements" },
  { type: "participation", title: "Participation" },
  { type: "hackathon", title: "Hackathons" },
  { type: "workshop", title: "Workshops" },
  { type: "internship", title: "Internships" },
  { type: "education", title: "Education" },
  { type: "skill", title: "Skills" },
];

type RevealProps = {
  children: ReactNode;
  className?: string;
  id: string;
};

function Reveal({ children, className = "", id }: RevealProps) {
  const elementRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const element = elementRef.current;
    if (!element) return;

    if (
      !("IntersectionObserver" in window) ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      element.classList.add("is-visible");
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          element.classList.add("is-visible");
          observer.unobserve(element);
        }
      },
      { rootMargin: "0px 0px -48px 0px", threshold: 0.12 },
    );

    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <section
      className={`reveal${className ? ` ${className}` : ""}`}
      ref={elementRef}
      id={id}
      aria-labelledby={`${id}-title`}
    >
      {children}
    </section>
  );
}

function getInitialTheme(): Theme {
  try {
    const savedTheme = localStorage.getItem("portfolio-theme");
    if (savedTheme === "light" || savedTheme === "dark") {
      return savedTheme;
    }
  } catch {
    // Theme selection still works when browser storage is unavailable.
  }

  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

function DetailsPopup({
  details,
  onClose,
}: {
  details: PopupDetails | null;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (details && !dialog.open) {
      dialog.showModal();
    } else if (!details && dialog.open) {
      dialog.close();
    }
  }, [details]);

  return (
    <dialog
      className="portfolio-dialog"
      ref={dialogRef}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      {details && (
        <div className="portfolio-dialog-content">
          <button
            className="dialog-close"
            type="button"
            aria-label="Close popup"
            onClick={onClose}
          >
            ×
          </button>
          {details.imageSrc && (
            <img
              className="dialog-image"
              src={details.imageSrc}
              alt={details.imageAlt ?? ""}
            />
          )}
          <p className="card-kicker">{details.eyebrow}</p>
          <h2>{details.title}</h2>
          {details.summary && <p className="dialog-summary">{details.summary}</p>}
          {details.meta && <p className="published-meta">{details.meta}</p>}
          {details.technologies && details.technologies.length > 0 && (
            <ul className="skill-list" aria-label="Related skills and technologies">
              {details.technologies.map((technology) => (
                <li key={technology}>{technology}</li>
              ))}
            </ul>
          )}
          {details.link && (
            <a
              className="button button-primary dialog-link"
              href={details.link}
              target="_blank"
              rel="noreferrer"
            >
              Open link <span aria-hidden="true">↗</span>
            </a>
          )}
        </div>
      )}
    </dialog>
  );
}

function PublishedPortfolio({
  onOpen,
}: {
  onOpen: (details: PopupDetails) => void;
}) {
  const [items, setItems] = useState<PortfolioItem[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!firebaseConfigured) return;

    let active = true;
    let unsubscribe: (() => void) | undefined;

    void import("./portfolio")
      .then(({ subscribeToPublishedPortfolioItems }) => {
        if (!active) return;
        unsubscribe = subscribeToPublishedPortfolioItems(
          (publishedItems) => {
            setItems(publishedItems);
            setError(null);
          },
          (loadError) => {
            setError(loadError.message);
          },
        );
      })
      .catch((loadError: unknown) => {
        if (!active) return;
        setError(
          loadError instanceof Error
            ? loadError.message
            : "Firebase failed to load published portfolio entries.",
        );
      });

    return () => {
      active = false;
      unsubscribe?.();
    };
  }, []);

  return (
    <div id="portfolio" className="portfolio-sections">
      {error ? (
        <p
          className="portfolio-message portfolio-error section-wrap"
          role="alert"
        >
          Published entries could not be loaded: {error}
        </p>
      ) : (
        portfolioSections.map(({ type, title }) => {
          const sectionItems = items.filter((item) => item.type === type);
          if (sectionItems.length === 0) return null;

          const sectionId = `portfolio-${type}`;
          return (
            <Reveal
              id={sectionId}
              key={type}
              className="journey-section section-wrap portfolio-category"
            >
              <div className="section-intro portfolio-intro">
                <div>
                  <p className="eyebrow">Portfolio</p>
                  <h2 id={`${sectionId}-title`}>{title}</h2>
                </div>
              </div>

              <div className="published-items" aria-live="polite">
                {sectionItems.map((item) => (
                  <article className="published-card" key={item.id}>
                    <p className="card-kicker">
                      {item.type.replaceAll("-", " ")}
                    </p>
                    <h3>{item.title}</h3>
                    <p className="published-summary">{item.summary}</p>
                    {(item.organization || item.date) && (
                      <p className="published-meta">
                        {[item.organization, item.date]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                    )}
                    {item.technologies && item.technologies.length > 0 && (
                      <ul className="skill-list" aria-label="Technologies">
                        {item.technologies.map((technology) => (
                          <li key={technology}>{technology}</li>
                        ))}
                      </ul>
                    )}
                    <button
                      className="quick-view-button"
                      type="button"
                      onClick={() =>
                        onOpen({
                          eyebrow: item.type.replaceAll("-", " "),
                          title: item.title,
                          summary: item.summary,
                          meta: [item.organization, item.date]
                            .filter(Boolean)
                            .join(" · "),
                          technologies: item.technologies,
                          link: item.link,
                        })
                      }
                    >
                      Quick view <span aria-hidden="true">↗</span>
                    </button>
                    {item.link && (
                      <a
                        className="published-link"
                        href={item.link}
                        target="_blank"
                        rel="noreferrer"
                      >
                        View more <span aria-hidden="true">↗</span>
                      </a>
                    )}
                  </article>
                ))}
              </div>
            </Reveal>
          );
        })
      )}
    </div>
  );
}

function App() {
  const [theme, setTheme] = useState<Theme>(getInitialTheme);
  const [menuOpen, setMenuOpen] = useState(false);
  const [popupDetails, setPopupDetails] = useState<PopupDetails | null>(null);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", theme === "dark" ? "#121916" : "#f4f7f4");

    try {
      localStorage.setItem("portfolio-theme", theme);
    } catch {
      // The selected theme remains active for this visit.
    }
  }, [theme]);

  function closeMenu() {
    setMenuOpen(false);
  }

  return (
    <>
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      <div className="site-shell">
        <div className="ambient ambient-one" aria-hidden="true" />
        <div className="ambient ambient-two" aria-hidden="true" />

        <header className="site-header">
          <div className="wordmark">
            <button
              className="wordmark-avatar-link"
              type="button"
              aria-label="Open portrait preview"
              onClick={() =>
                setPopupDetails({
                  eyebrow: "A little about me",
                  title: "Kritika Shrestha",
                  imageSrc: "/kritika-portrait.png",
                  imageAlt: "Portrait of Kritika Shrestha",
                })
              }
            >
              <img
                className="wordmark-avatar"
                src="/kritika-portrait.png"
                alt=""
                width="50"
                height="64"
              />
            </button>
            <a href="#top" onClick={closeMenu}>
              Kritika Shrestha
            </a>
          </div>

          <button
            className="menu-toggle"
            type="button"
            aria-expanded={menuOpen}
            aria-controls="primary-navigation"
            onClick={() => setMenuOpen((isOpen) => !isOpen)}
          >
            <span>{menuOpen ? "Close" : "Menu"}</span>
            <span className="menu-lines" aria-hidden="true">
              <i />
              <i />
            </span>
          </button>

          <nav
            className={`primary-navigation${menuOpen ? " is-open" : ""}`}
            id="primary-navigation"
            aria-label="Main navigation"
          >
            <a className="nav-home" href="#top" onClick={closeMenu}>
              Home
            </a>
            <a href="#direction" onClick={closeMenu}>
              About
            </a>
            <a href="#journey" onClick={closeMenu}>
              Education
            </a>
            <a href="#skills-title" onClick={closeMenu}>
              Skills
            </a>
            <a href="#portfolio" onClick={closeMenu}>
              Portfolio
            </a>
            <button
              className="theme-toggle"
              type="button"
              aria-label={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
              onClick={() =>
                setTheme((currentTheme) =>
                  currentTheme === "light" ? "dark" : "light",
                )
              }
            >
              <span className="theme-icon" aria-hidden="true">
                {theme === "light" ? "☾" : "☀"}
              </span>
              <span>{theme === "light" ? "Dark" : "Light"} mode</span>
            </button>
          </nav>
        </header>

        <main id="main-content">
          <section
            className="hero section-wrap"
            id="top"
            aria-labelledby="hero-title"
          >
            <div className="hero-copy" id="intro">
              <h1 id="hero-title">
                I’m <span className="hero-name">Kritika Shrestha.</span>
              </h1>
              <p className="hero-tagline">
                Exploring Ideas. Designing Experiences. Building Solutions.
              </p>
              <p className="hero-description">
                An IT engineering student passionate about software development,
                mobile applications, UI/UX design, and artificial intelligence.
                Always curious to learn, experiment, and turn ideas into meaningful
                digital experiences.
              </p>
              <ul className="skill-list hero-focus" aria-label="Areas of interest">
                <li>Software Development</li>
                <li>Mobile Apps</li>
                <li>UI/UX Design</li>
                <li>AI</li>
              </ul>
              <div className="hero-actions">
                <a className="button button-primary" href="#portfolio">
                  Explore my work <span aria-hidden="true">↗</span>
                </a>
                <a className="button button-secondary" href="#direction">
                  About me <span aria-hidden="true">↘</span>
                </a>
              </div>
              <nav
                className="hero-contact-links"
                aria-label="Contact and social profiles"
              >
                <a
                  href="https://www.linkedin.com/in/shrestha-kritika-419b48374/"
                  target="_blank"
                  rel="noreferrer"
                >
                  <span className="hero-contact-icon" aria-hidden="true">
                    <img src="/linkedin-icon.png" alt="" width="149" height="148" />
                  </span>
                  LinkedIn <span aria-hidden="true">↗</span>
                </a>
                <a
                  href="https://github.com/kreetikastha"
                  target="_blank"
                  rel="noreferrer"
                >
                  <span className="hero-contact-icon" aria-hidden="true">
                    <img src="/github-icon.png" alt="" width="176" height="148" />
                  </span>
                  GitHub <span aria-hidden="true">↗</span>
                </a>
                <a href="mailto:kreetika61@gmail.com">
                  <span className="hero-contact-icon" aria-hidden="true">
                    <img src="/gmail-icon.png" alt="" width="447" height="447" />
                  </span>
                  kreetika61@gmail.com
                </a>
              </nav>
            </div>
            <figure className="hero-portrait floating">
              <img
                src="/kritika-hero.png"
                alt="Kritika Shrestha in traditional attire"
                width="862"
                height="2309"
              />
              <button
                className="portrait-preview-trigger"
                type="button"
                aria-label="Open portrait preview"
                onClick={() =>
                  setPopupDetails({
                    eyebrow: "A little about me",
                    title: "Kritika Shrestha",
                    imageSrc: "/kritika-hero.png",
                    imageAlt: "Kritika Shrestha in traditional attire",
                  })
                }
              />
            </figure>
          </section>

          <section
            className="direction section-wrap"
            id="direction"
            aria-labelledby="direction-title"
          >
            <div className="section-heading">
              <p className="eyebrow">A little about me</p>
              <h2 id="direction-title">
                A foundation in IT.
                <br />
                <span>Room to explore.</span>
              </h2>
            </div>
            <div className="direction-copy">
              <p>
                I’m pursuing a Bachelor of Engineering in Information
                Technology at Nepal College of Information Technology. My
                interests include mobile and frontend development, cloud
                technologies, and using technology to help people.
              </p>
              <p className="detail-note">
                I’m continuing to grow my skills through study and personal
                exploration.
              </p>
              <button
                className="quick-view-button"
                type="button"
                onClick={() =>
                  setPopupDetails({
                    eyebrow: "A little about me",
                    title: "A foundation in IT. Room to explore.",
                    summary:
                      "I’m pursuing a Bachelor of Engineering in Information Technology at Nepal College of Information Technology. My interests include mobile and frontend development, cloud technologies, and using technology to help people.\n\nI’m continuing to grow my skills through study and personal exploration.",
                  })
                }
              >
                Quick view <span aria-hidden="true">↗</span>
              </button>
            </div>
          </section>

          <PublishedPortfolio onOpen={setPopupDetails} />

          <Reveal id="journey" className="journey-section section-wrap">
            <div className="section-intro">
              <div>
                <p className="eyebrow">Learning · 02</p>
                <h2 id="journey-title">
                  Grounded in
                  <br />
                  <span>curiosity.</span>
                </h2>
              </div>
              <p className="section-summary">
                Building a strong foundation in information technology while
                exploring where I can make the most meaningful contribution.
              </p>
            </div>
            <div className="journey-layout">
              <article className="education-card">
                <span className="timeline-marker" aria-hidden="true" />
                <div>
                  <p className="card-kicker">Education · In progress</p>
                  <h3>Bachelor of Engineering in Information Technology</h3>
                  <p>Nepal College of Information Technology (NCIT)</p>
                  <span className="education-tag">BEIT</span>
                  <button
                    className="quick-view-button"
                    type="button"
                    onClick={() =>
                      setPopupDetails({
                        eyebrow: "Education · In progress",
                        title: "Bachelor of Engineering in Information Technology",
                        summary:
                          "I’m pursuing a Bachelor of Engineering in Information Technology at Nepal College of Information Technology (NCIT).",
                        meta: "Nepal College of Information Technology (NCIT)",
                      })
                    }
                  >
                    Quick view <span aria-hidden="true">↗</span>
                  </button>
                </div>
              </article>
              <aside className="skills-panel" aria-labelledby="skills-title">
                <p className="card-kicker">Tools &amp; technologies</p>
                <h3 id="skills-title">What I’m working with</h3>
                <ul className="skill-list">
                  <li>Flutter</li>
                  <li>Android Studio</li>
                  <li>Firebase</li>
                  <li>Frontend development</li>
                </ul>
                <button
                  className="quick-view-button"
                  type="button"
                  onClick={() =>
                    setPopupDetails({
                      eyebrow: "Tools & technologies",
                      title: "What I’m working with",
                      summary:
                        "Tools and technologies I’m currently exploring and using as I build my skills.",
                      technologies: [
                        "Flutter",
                        "Android Studio",
                        "Firebase",
                        "Frontend development",
                      ],
                    })
                  }
                >
                  Quick view <span aria-hidden="true">↗</span>
                </button>
              </aside>
            </div>
          </Reveal>

        </main>

        <footer className="site-footer section-wrap">
          <a className="footer-terms-link" href="/terms">
            Terms &amp; Conditions
          </a>
          <a
            className="footer-secondary-email"
            href="mailto:kritikashrestha9861@gmail.com"
          >
            kritikashrestha9861@gmail.com
          </a>
        </footer>
        <DetailsPopup
          details={popupDetails}
          onClose={() => setPopupDetails(null)}
        />
      </div>
    </>
  );
}

export default App;
