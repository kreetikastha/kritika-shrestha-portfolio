function TermsApp() {
  return (
    <div className="site-shell terms-shell">
      <header className="terms-header section-wrap">
        <a className="wordmark" href="/">
          Kritika Shrestha
        </a>
        <a className="back-to-top" href="/">
          Back to portfolio
        </a>
      </header>

      <main className="terms-content section-wrap">
        <p className="eyebrow">Portfolio information</p>
        <h1>Terms &amp; Conditions</h1>
        <p className="terms-updated">Last updated: December 1, 2026</p>

        <section>
          <h2>Using this website</h2>
          <p>
            By using this website, you agree to use it lawfully and not to
            interfere with its operation. The portfolio is provided for general
            informational purposes, and its content may be updated or removed
            at any time.
          </p>
        </section>

        <section>
          <h2>Content and ownership</h2>
          <p>
            Unless otherwise noted, the original text, design, and materials on
            this website belong to Kritika Shrestha. Please ask permission
            before reusing them, except where use is permitted by law.
          </p>
        </section>

        <section>
          <h2>External websites</h2>
          <p>
            This website may link to third-party websites. Those websites are
            operated independently, and their content and practices are not
            controlled by this portfolio.
          </p>
        </section>

        <section>
          <h2>Contact</h2>
          <p>
            Questions about these terms? Contact{" "}
            <a href="mailto:kreetika61@gmail.com">kreetika61@gmail.com</a> or{" "}
            <a href="mailto:kritikashrestha9861@gmail.com">
              kritikashrestha9861@gmail.com
            </a>
            .
          </p>
        </section>

        <p className="terms-note">
          These terms are general website information and are not legal advice.
        </p>
      </main>
    </div>
  );
}

export default TermsApp;
