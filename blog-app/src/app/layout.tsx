import type { Metadata } from "next";
import { Cormorant_Garamond, Raleway } from "next/font/google";
import "./globals.css";

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-cormorant",
  display: "swap",
});

const raleway = Raleway({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-raleway",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://alcalspark.com"),
  title: {
    default: "Blog - AlcalSpark | AI Studio et Games",
    template: "%s | AlcalSpark Blog",
  },
  description:
    "Le blog d'AlcalSpark, studio indépendant : intelligence artificielle, formation et accompagnement pour les professionnels.",
  openGraph: {
    siteName: "AlcalSpark Blog",
    locale: "fr_FR",
    type: "website",
    images: [
      {
        url: "/assets/og-home.jpg",
        width: 1200,
        height: 630,
        alt: "AlcalSpark, studio indépendant à Mazamet dans le Tarn",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
  },
};

const organizationJsonLd = {
  "@context": "https://schema.org",
  "@type": "Organization",
  "@id": "https://alcalspark.com/#organization",
  name: "ALCALSPARK",
  url: "https://alcalspark.com/",
  logo: "https://alcalspark.com/assets/logo.png",
  description:
    "ALCALSPARK est un studio indépendant à deux univers : AI Studio (conseil, formation et accompagnement à l'intelligence artificielle pour les professionnels) et Games (création d'expériences vidéoludiques originales). Basé à Mazamet (Tarn).",
  email: "contact@alcalspark.com",
  telephone: "+33663054481",
  address: {
    "@type": "PostalAddress",
    addressLocality: "Mazamet",
    postalCode: "81200",
    addressRegion: "Occitanie",
    addressCountry: "FR",
  },
  sameAs: ["https://www.instagram.com/alcalspark/"],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="fr" className={`${cormorant.variable} ${raleway.variable}`}>
      <head>
        {/* Google tag (gtag.js) */}
        <script async src="https://www.googletagmanager.com/gtag/js?id=G-GH6PR00V1L" />
        <script
          dangerouslySetInnerHTML={{
            __html: `window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag('js', new Date());
  gtag('config', 'G-GH6PR00V1L');`,
          }}
        />
      </head>
      <body>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd) }}
        />
        {/* Menu mobile : bascule CSS pure (case a cocher), sans JS, pour
            ne pas dependre de l'hydratation React. La case et le nav
            vivent HORS du <header> : le header a un backdrop-filter, qui
            cree un nouveau containing block pour tout descendant en
            position:fixed (le nav se retrouverait alors coince dans les
            64px du header au lieu de couvrir l'ecran). Le combinateur ~
            fonctionne quand meme, la case et le nav restent freres
            directs de <body>. */}
        <input
          type="checkbox"
          id="blog-nav-toggle"
          className="blog-nav-toggle-input"
          aria-hidden="true"
        />
        <header className="blog-header">
          <div className="blog-header-inner">
            <a href="/" className="blog-logo" aria-label="AlcalSpark, Accueil">
              Alcal<em>Spark</em>
            </a>
            <label
              htmlFor="blog-nav-toggle"
              className="blog-nav-toggle-label"
              role="button"
              aria-label="Ouvrir le menu"
            >
              <span></span>
              <span></span>
              <span></span>
            </label>
            <nav className="blog-nav blog-nav-desktop">
              <a href="/">Accueil</a>
              <a href="/ai">AI Studio</a>
              <a href="/games">Games</a>
              <a href="/portfolio">Portfolio</a>
              <a href="/about">À propos</a>
              <a href="/blog/" aria-current="page">
                Blog
              </a>
              <a href="/ressources">Ressources</a>
              <a href="/contact" className="blog-nav-cta">
                Échange découverte
              </a>
            </nav>
          </div>
        </header>
        <nav className="blog-nav blog-nav-mobile">
          <a href="/">Accueil</a>
          <a href="/ai">AI Studio</a>
          <a href="/games">Games</a>
          <a href="/portfolio">Portfolio</a>
          <a href="/about">À propos</a>
          <a href="/blog/" aria-current="page">
            Blog
          </a>
          <a href="/ressources">Ressources</a>
          <a href="/contact" className="blog-nav-cta">
            Échange découverte
          </a>
        </nav>
        <main>{children}</main>
        <footer className="blog-footer">
          <div className="blog-footer-inner">
            <p>
              &copy; {new Date().getFullYear()} AlcalSpark. Studio stratégique.
            </p>
            <nav>
              <a href="/mentions-legales">Mentions legales</a>
              <a href="/contact">Contact</a>
              <a href="/ai">AI Studio</a>
              <a href="/games">Games</a>
              <a href="/blog/">Blog</a>
            </nav>
          </div>
        </footer>
      </body>
    </html>
  );
}
