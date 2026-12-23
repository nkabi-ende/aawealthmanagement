import { ReviewButton } from "./ReviewDialog";
import coverServices from "@/lib/cover-services.json";
import BrandMark from "./BrandMark";
import { useEffect, useState, type ReactNode } from "react";
import { Link, useLocation } from "@tanstack/react-router";

const WA_URL =
  "https://wa.me/27765885126?text=Sawubona%20AA%20Wealth%2C%20I%27d%20like%20a%20free%20protection%20review";

const AGENT_WA_URL =
  "https://wa.me/27765885126?text=Hello%20AA%20Wealth%2C%20I%20am%20interested%20in%20joining%20your%20field%20sales%20team.";
const BROKER_WA_URL =
  "https://wa.me/27765885126?text=Hello%20AA%20Wealth%2C%20I%20would%20like%20to%20discuss%20a%20broker%20partnership.";

const NAV = [
  { to: "/", label: "Home" },
  { to: "/about", label: "About" },
  { to: "/insights", label: "Insights" },
  { to: "/contact", label: "Contact" },
];

function WaIcon({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M.057 24l1.687-6.163a11.867 11.867 0 01-1.587-5.946C.16 5.335 5.495 0 12.05 0a11.82 11.82 0 018.413 3.488 11.82 11.82 0 013.48 8.414c-.003 6.557-5.338 11.892-11.893 11.892a11.9 11.9 0 01-5.688-1.448L.057 24zM6.597 20.13c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884a9.86 9.86 0 001.599 5.39l-.999 3.648 3.79-.737z" />
    </svg>
  );
}

export default function SiteLayout({ children }: { children: ReactNode }) {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const loc = useLocation();
  const isPartnerRoute = loc.pathname === "/for-agents" || loc.pathname === "/for-brokers";
  const activeWhatsAppUrl =
    loc.pathname === "/for-agents"
      ? AGENT_WA_URL
      : loc.pathname === "/for-brokers"
        ? BROKER_WA_URL
        : WA_URL;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setOpen(false);
    window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  }, [loc.pathname]);

  return (
    <>
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <header className={`site${scrolled ? " scrolled" : ""}`}>
        <div className="wrap nav">
          <Link to="/" className="brand" aria-label="AA Wealth Management — home">
            <BrandMark />
            <span className="name">
              AA Wealth<small>MANAGEMENT</small>
            </span>
          </Link>
          <nav className="nav-links" aria-label="Primary">
            <Link to="/" className={`link${loc.pathname === "/" ? " active" : ""}`}>
              Home
            </Link>
            <details
              className={`nav-partners nav-cover${loc.pathname.startsWith("/services") ? " active" : ""}`}
              key={"cover-" + loc.pathname}
            >
              <summary>
                Cover <span aria-hidden="true">⌄</span>
              </summary>
              <div className="nav-partners-menu cover-nav-menu">
                <Link to="/services">
                  <strong>All cover &amp; services</strong>
                </Link>
                {coverServices.map((service) => (
                  <Link key={service.slug} to="/services/$slug" params={{ slug: service.slug }}>
                    {service.title}
                  </Link>
                ))}
              </div>
            </details>
            {NAV.filter((n) => n.to !== "/").map((n) => (
              <Link
                key={n.to}
                to={n.to}
                className={`link${loc.pathname === n.to ? " active" : ""}`}
              >
                {n.label}
              </Link>
            ))}
            <details
              className={`nav-partners${isPartnerRoute ? " active" : ""}`}
              key={loc.pathname}
            >
              <summary>
                Work with us <span aria-hidden="true">⌄</span>
              </summary>
              <div className="nav-partners-menu">
                <Link to="/for-agents">
                  <strong>For Agents</strong>
                  <small>Field sales opportunities</small>
                </Link>
                <Link to="/for-brokers">
                  <strong>For Brokers</strong>
                  <small>Distribution & partnerships</small>
                </Link>
              </div>
            </details>
          </nav>
          <div className="nav-cta">
            <ReviewButton
              className="btn btn-gold"
              style={{ padding: ".6rem 1.05rem", minHeight: 42, fontSize: ".9rem" }}
            >
              Free Review
            </ReviewButton>
            <a
              href={activeWhatsAppUrl}
              className="wa-btn"
              aria-label="Chat with AA Wealth on WhatsApp"
            >
              <WaIcon />
            </a>
            <button
              className="burger"
              aria-label={open ? "Close menu" : "Open menu"}
              aria-controls="mobile-navigation"
              aria-expanded={open}
              onClick={() => setOpen((v) => !v)}
            >
              <span />
              <span />
              <span />
            </button>
          </div>
        </div>
      </header>
      <div id="mobile-navigation" hidden={!open} className={`mobile-menu${open ? " open" : ""}`}>
        <Link to="/">Home</Link>
        <p className="mobile-menu-label">Cover &amp; services</p>
        <Link to="/services">All cover options</Link>
        {coverServices.map((service) => (
          <Link key={service.slug} to="/services/$slug" params={{ slug: service.slug }}>
            {service.title}
          </Link>
        ))}
        {NAV.filter((n) => n.to !== "/").map((n) => (
          <Link key={n.to} to={n.to}>
            {n.label}
          </Link>
        ))}
        <p className="mobile-menu-label">Work with us</p>
        <Link to="/for-agents">For Agents</Link>
        <Link to="/for-brokers">For Brokers</Link>
        {!isPartnerRoute && (
          <ReviewButton className="btn btn-gold" onClick={() => setOpen(false)}>
            Get my free review
          </ReviewButton>
        )}
      </div>

      <main id="main" tabIndex={-1}>
        {children}
      </main>

      {!isPartnerRoute && <FinalCta />}
      <SiteFooter />

      <a className="fab" href={activeWhatsAppUrl} aria-label="Chat on WhatsApp">
        <WaIcon size={30} />
      </a>
      <div className="mbar">
        {isPartnerRoute ? (
          <>
            <a href="mailto:enquiries@aawealthmanagement.co.za" className="btn btn-gold">
              Email us
            </a>
            <a href={activeWhatsAppUrl} className="btn btn-green">
              <WaIcon size={18} /> WhatsApp
            </a>
          </>
        ) : (
          <>
            <ReviewButton className="btn btn-gold">Free review</ReviewButton>
            <a href={activeWhatsAppUrl} className="btn btn-green">
              <WaIcon size={18} /> WhatsApp
            </a>
          </>
        )}
      </div>
    </>
  );
}

function FinalCta() {
  return (
    <section className="finalcta" aria-labelledby="finh">
      <div className="wrap">
        <h2 id="finh">Your next chapter deserves a plan.</h2>
        <p>
          Start with a free protection review. Personal guidance from a Durban advisor, with no
          obligation to buy.
        </p>
        <div className="row">
          <ReviewButton className="btn btn-gold">Get my free protection review</ReviewButton>
          <a href={WA_URL} className="btn btn-ghost on-dark">
            WhatsApp us now
          </a>
        </div>
      </div>
    </section>
  );
}

function SiteFooter() {
  return (
    <footer className="site" aria-label="Site footer">
      <div className="wrap">
        <div className="foot-grid">
          <div>
            <Link to="/" className="brand">
              <BrandMark />
            </Link>
            <p className="name">AA Wealth</p>
            <p style={{ maxWidth: 320 }}>
              Protect today. Build tomorrow. Complete family protection for KZN — funeral, life,
              income, illness and savings.
            </p>
            <div className="socials">
              <a href={WA_URL} aria-label="WhatsApp">
                <WaIcon size={18} />
              </a>
            </div>
          </div>
          <nav aria-label="Cover links">
            <h4>Cover</h4>
            <Link to="/services">All cover options</Link>
            {coverServices.map((service) => (
              <Link key={service.slug} to="/services/$slug" params={{ slug: service.slug }}>
                {service.title}
              </Link>
            ))}
          </nav>
          <nav aria-label="Work with us">
            <h4>Work with us</h4>
            <Link to="/for-agents">For Agents</Link>
            <Link to="/for-brokers">For Brokers</Link>
            <Link to="/insights">Insights &amp; articles</Link>
          </nav>
          <div>
            <h4>Contact</h4>
            <a href="tel:+27765885126">076 588 5126</a>
            <a href={WA_URL}>WhatsApp us</a>
            <a href="mailto:enquiries@aawealthmanagement.co.za">
              enquiries@aawealthmanagement.co.za
            </a>
            <a href="mailto:support@aawealthmanagement.co.za">support@aawealthmanagement.co.za</a>
            <Link to="/faq">Help &amp; FAQs</Link>
            <address style={{ fontStyle: "normal", color: "rgba(255,255,255,.7)", marginTop: 9 }}>
              Durban, KwaZulu-Natal
              <br />
              Mon–Fri 8:00–17:00 · Sat 9:00–13:00
            </address>
          </div>
        </div>
        <p className="compliance">
          Amathintane Amahle Wealth Management t/a AA Wealth Management is an authorised Financial
          Services Provider, FSP No. 50739 (Long-Term Insurance Subcategories A, B1, C and Friendly
          Society Benefits). Terms, conditions, waiting periods and underwriting criteria apply.
          Information on this website is general in nature and does not constitute financial advice
          for your specific circumstances — please speak to us for a personal assessment. Your
          information is handled in line with POPIA. © 2026 AA Wealth Management. All rights
          reserved.
        </p>
      </div>
    </footer>
  );
}
