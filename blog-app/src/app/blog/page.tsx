import type { Metadata } from "next";
import { getAllArticles } from "../../../lib/queries";
import { ArticleGrid } from "./components/ArticleGrid";
import { withStaticArticles } from "../../../lib/staticArticles";
import { HIDDEN_FROM_LIST_SLUGS } from "../../../lib/noindex";

// Doit refléter ENABLE_INDIVIDUAL_OFFERS de site.config.json (false = offre réservée aux professionnels).
// Réactivation : définir NEXT_PUBLIC_ENABLE_INDIVIDUAL_OFFERS=true dans Netlify avec la clé de la config.
const ENABLE_INDIVIDUAL_OFFERS = process.env.NEXT_PUBLIC_ENABLE_INDIVIDUAL_OFFERS === "true";

export const metadata: Metadata = {
  title: "Blog AlcalSpark - Comprendre et utiliser l'IA",
  description:
    "Le blog d'AlcalSpark AI Studio : comprendre l'intelligence artificielle, choisir ses outils et l'utiliser dans son activité professionnelle.",
  alternates: {
    canonical: "/blog/",
  },
  openGraph: {
    title: "Blog AlcalSpark : comprendre et utiliser l'IA",
    description:
      "Le blog d'AlcalSpark AI Studio : comprendre l'intelligence artificielle, choisir ses outils et l'utiliser dans son activité professionnelle.",
    type: "website",
    url: "/blog/",
    images: [{ url: "/assets/og-home.jpg", width: 1200, height: 630, alt: "AlcalSpark, studio indépendant à Mazamet" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Blog AlcalSpark : comprendre et utiliser l'IA",
    description:
      "Le blog d'AlcalSpark AI Studio : comprendre l'intelligence artificielle, choisir ses outils et l'utiliser dans son activité professionnelle.",
    images: ["/assets/og-home.jpg"],
  },
};

export default async function BlogListPage() {
  const articles = withStaticArticles(await getAllArticles()).filter((a) => !HIDDEN_FROM_LIST_SLUGS.has(a.slug.current));

  return (
    <>
      <section className="blog-list-hero">
        <h1>
          Le <span>Blog</span> AlcalSpark
        </h1>
        <p>
          Comprendre l'intelligence artificielle, choisir ses outils et les
          utiliser dans son activité professionnelle.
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
