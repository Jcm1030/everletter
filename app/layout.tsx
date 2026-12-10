import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "EVERLETTER — Every feeling deserves a letter",
  description: "Create and send beautiful, personal e-letters for the people who matter.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <header className="site-header">
          <a className="wordmark" href="/" aria-label="EVERLETTER home">everletter<span>✳</span></a>
          <nav className="desktop-nav" aria-label="Main navigation">
            <a href="/">Home</a>
            <a href="#occasions">Occasions</a>
            <a href="#how-it-works">How it works</a>
          </nav>
          <div className="header-actions">
            <a className="sign-in-link" href="/sign-in">Sign in</a>
            <a className="header-cta" href="/sign-up">Write a letter <span aria-hidden="true">↗</span></a>
          </div>
        </header>
        {children}
        <footer className="site-footer">
          <a className="wordmark footer-wordmark" href="/">everletter<span>✳</span></a>
          <p>Every feeling deserves a letter.</p>
          <span>Made with care, for the people you love.</span>
        </footer>
      </body>
    </html>
  );
}
