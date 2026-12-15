import type { Metadata } from "next";
import { getAllArticles } from "../../../lib/queries";
import { ArticleGrid } from "./components/ArticleGrid";
import { withStaticArticles } from "../../../lib/staticArticles";

// Doit refléter ENABLE_INDIVIDUAL_OFFERS de site.config.json (false = offre réservée aux professionnels).
// Réactivation : définir NEXT_PUBLIC_ENABLE_INDIVIDUAL_OFFERS=true dans Netlify avec la clé de la config.
const ENABLE_INDIVIDUAL_OFFERS = process.env.NEXT_PUBLIC_ENABLE_INDIVIDUAL_OFFERS === "true";

export const metadata: Metadata = {
  title: "Blog - Conseils création web et SEO",
  description:
    "Articles et conseils sur la création de sites web, le SEO, l'automatisation et l'intégration Figma vers code, par AlcalSpark.",
  alternates: {
    canonical: "/blog/",
  },
  openGraph: {
    title: "Blog AlcalSpark : création web, SEO, automatisation",
    description:
      "Conseils en création web, SEO, automatisation et intégration Figma vers code par AlcalSpark, studio d'un seul expert.",
    type: "website",
    url: "/blog/",
    images: [{ url: "/assets/og-cover.jpg", width: 1200, height: 630, alt: "AlcalSpark, studio à Mazamet" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Blog AlcalSpark : création web, SEO, automatisation",
    description:
      "Conseils en création web, SEO, automatisation et intégration Figma vers code par AlcalSpark, studio d'un seul expert.",
    images: ["/assets/og-cover.jpg"],
  },
};

export default async function BlogListPage() {
  const articles = withStaticArticles(await getAllArticles());

  return (
    <>
      <section className="blog-list-hero">
        <h1>
          Le <span>Blog</span> AlcalSpark
        </h1>
        <p>
          Création web, SEO, automatisation et intégration pour les PME, les
          startups et les agences.
        </p>
      </section>

      <ArticleGrid articles={articles} />

      <p className="blog-resources-banner">
        Vous préférez les formats visuels ?{" "}
        <a href="/ressources">Découvrez nos guides en carrousel →</a>
      </p>
      <p className="blog-resources-banner">
        Envie de comprendre et d&apos;utiliser l&apos;IA ?{" "}
        {ENABLE_INDIVIDUAL_OFFERS && (
          <>
            <a href="/ai/particuliers">Particuliers</a> ·{" "}
          </>
        )}
        <a href="/ai/professionnels">Professionnels</a>
      </p>
    </>
  );
}
