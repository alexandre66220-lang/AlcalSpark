/**
 * Articles conservés en ligne mais exclus de l'indexation (noindex) : ils portent sur
 * l'ancienne activité d'agence web et ne correspondent plus au positionnement d'AlcalSpark
 * (AI Studio : formation et accompagnement à l'IA ; Games). Ils restent accessibles par leur URL.
 * Pour en réindexer un, retirer son slug de cette liste.
 */
export const NOINDEX_SLUGS: ReadonlySet<string> = new Set([
  "pourquoi-nous-ne-commencons-jamais-par-creer-un-site",
  "seo-local-doubler-visibilite-commerce-mazamet",
  "seo-local-apparaitre-premier-google-clients-pres-de-chez-vous",
  "5-signes-site-web-fait-fuir-clients",
  "combien-coute-site-web-artisan-occitanie",
  "wordpress-vs-site-sur-mesure-artisan",
  "pourquoi-entreprise-castres-site-web-2026",
  "sous-traiter-integration-figma-code",
]);

/**
 * Articles retirés de la vitrine /blog/ (la page et son URL restent accessibles, en noindex, rien n'est supprimé).
 * Anciens articles d'agence web et article Figma (qui affichait encore d'anciens tarifs).
 * Les slugs de NOINDEX_SLUGS y figurent tous : un article noindex n'est plus mis en avant.
 */
export const HIDDEN_FROM_LIST_SLUGS: ReadonlySet<string> = NOINDEX_SLUGS;
