#!/usr/bin/env node
/**
 * Verifie que le prompt systeme de SPARK reste coherent avec le positionnement
 * AI Studio valide (conseil, formation et accompagnement a l'IA, deux parcours).
 * Lance par build.sh (et `npm run lint`). Code de sortie 1 si un controle echoue.
 *
 *  1. Le prompt se construit (aucun jeton inconnu ou vide), sans {{jeton}} ni commentaire restant.
 *  2. Aucun montant en euros, aucune duree chiffree, aucun delai de reponse (24 h...) :
 *     SPARK ne doit jamais annoncer de prix ni de delai.
 *  3. Aucune offre abandonnee (agence de dev, SaaS vendu, packs de sites, BTP, tarifs) ni
 *     aucun label non revendique (Qualiopi, CPF, OPCO) presente comme un fait.
 *  4. Les parcours, l'echange decouverte gratuit et la formulation de recontact sont presents.
 *  5. Aucun tiret cadratin, demi-cadratin ou double tiret.
 *  6. Les marqueurs CTA documentes sont ceux que le frontend sait lire.
 */
import { readFileSync } from "fs";
import { resolve, dirname, join } from "path";
import { fileURLToPath } from "url";
import { createRequire } from "module";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(import.meta.url);
const config = JSON.parse(readFileSync(join(ROOT, "site.config.json"), "utf-8"));
const { buildSystemPrompt } = require(join(ROOT, "netlify/functions/utils/build-prompt.js"));
const template = readFileSync(join(ROOT, "netlify/system-prompt.md"), "utf-8");

const errors = [];
let prompt = "";
let promptOn = ""; // variante avec ENABLE_INDIVIDUAL_OFFERS=true (reactivation du parcours Particuliers)
try {
  prompt = buildSystemPrompt(template, config);
  promptOn = buildSystemPrompt(template, { ...config, ENABLE_INDIVIDUAL_OFFERS: true });
} catch (e) {
  errors.push(e.message);
}

if (prompt) {
  if (/\{\{|\}\}/.test(prompt)) errors.push("jeton {{...}} non remplace dans le prompt final");
  if (/<!--/.test(prompt)) errors.push("commentaire HTML ou bloc IF reste dans le prompt final");

  // Le gabarit sans commentaire d'en-tete, et sans les passages qui INTERDISENT explicitement
  // un sujet (ils citent forcement le mot interdit : on controle le reste du texte).
  const body = template.replace(/^\s*<!--[\s\S]*?-->\s*/, "");

  const noNumbers = [
    [/\d[\d\s.,]*\s?(?:€|euros?|EUR)\b|€\s?\d/i, "montant en euros"],
    [/\b\d+\s*(?:h|heures?|minutes?|min|jours?|semaines?|mois|ans?)\b(?!\s*(?:Mazamet))/i, "duree chiffree"],
    [/\bsous\s+\d+\s*h/i, "delai de reponse 'sous N h'"],
  ];
  // Seules exceptions : l'echange decouverte (20 minutes), le numero de telephone et l'adresse.
  const scrubbed = body
    .replace(/20 minutes/g, "")
    .replace(/06 63 05 44 81/g, "")
    .replace(/90 avenue Georges Guynemer, 81200 Mazamet/g, "")
    .replace(/\(jamais "sous 24 h"\)/g, "")
    .replace(/(?:ne )?(?:cite|promets) JAMAIS[^.]*\./gi, "");
  for (const [re, label] of noNumbers) {
    const m = scrubbed.match(re);
    if (m) errors.push(`${label} dans le prompt ("${m[0].trim()}") : SPARK ne doit annoncer ni prix ni duree ni delai`);
  }

  const abandoned = [
    [/\bn8n\b/i, "n8n (automatisation retiree de l'offre)"],
    [/\bwordpress|woocommerce|shopify|zapier|prestashop/i, "CMS ou outil retire de l'offre"],
    [/BTP|bâtiment|offre site artisan/i, "offre site artisan BTP (retiree)"],
    [/essentiel|premium|sur-mesure|marque blanche|audit \+|maintenance|acompte|brief-site/i, "ancienne grille d'offres (packs, maintenance, acompte...)"],
    [/\{\{PRIX|DELAI_|CAPACITE/, "jeton de prix ou de delai"],
    [/\[\[CTA:(?:brief|tarifs):/, "marqueur CTA brief:/tarifs: (offres retirees)"],
  ];
  for (const [re, label] of abandoned) {
    if (re.test(body)) errors.push(`reference a une offre abandonnee dans le prompt : ${label}`);
  }

  // Les labels ne doivent jamais etre revendiques : mentionnes uniquement dans une phrase de refus.
  for (const label of ["Qualiopi", "CPF", "OPCO"]) {
    const re = new RegExp(label);
    if (re.test(body) && !/N'affirme jamais de reconnaissance ou de label/.test(body)) {
      errors.push(`${label} cite sans la regle "N'affirme jamais de reconnaissance ou de label"`);
    }
  }

  const must = [
    ["/ai/professionnels", "parcours professionnels"],
    ["échange découverte gratuit de 20 minutes", "echange decouverte gratuit de 20 minutes"],
    ["Nous vous recontactons afin de convenir d'un créneau.", "formulation de recontact"],
    ["Aucun prix n'est affiché publiquement", "regle sans prix"],
    ["L'intelligence artificielle, expliquée et accessible à tous", "message central"],
    ["Aucune connaissance préalable n'est nécessaire", "accessibilite sans prerequis"],
    ["ChatGPT", "outils cites"],
    ["Aucun jeu, aucune date de sortie", "Games : rien d'invente"],
  ];
  const flat = body.replace(/\s+/g, " ");
  for (const [needle, label] of must) {
    if (!flat.includes(needle)) errors.push(`le prompt ne contient plus : ${label} ("${needle}")`);
  }

  // Interrupteur Particuliers : variante active = parcours present ; variante suspendue = aucune mention.
  if (!promptOn.includes("/ai/particuliers")) errors.push("la variante ENABLE_INDIVIDUAL_OFFERS=true ne contient plus le parcours /ai/particuliers");
  if (!config.ENABLE_INDIVIDUAL_OFFERS) {
    if (/particulier|grand public/i.test(prompt)) errors.push("ENABLE_INDIVIDUAL_OFFERS=false : le prompt mentionne encore les particuliers ou le grand public");
    if (!/réservée aux\s+professionnels/.test(prompt.replace(/\s+/g, " "))) errors.push("ENABLE_INDIVIDUAL_OFFERS=false : le prompt ne precise pas que l'offre est reservee aux professionnels");
  }

  // Aucun tiret long dans ce que voit le modele (il aurait tendance a les reproduire).
  if (/[—–]|--/.test(body.replace(/<!--(?:IF|ELSE|ENDIF):[A-Z0-9_]+-->/g, ""))) errors.push("tiret cadratin, demi-cadratin ou double tiret dans le gabarit du prompt");

  // Marqueurs CTA : le frontend lit [[CTA:Libelle]] et [[CTA:ai:Libelle]].
  const core = readFileSync(join(ROOT, "js/spark-chat-core.js"), "utf-8");
  if (!/CTA_RE\s*=\s*\/\\\[\\\[CTA:\(\?:\(brief\|contact\|tarifs\|ai\):\)\?/.test(core)) {
    errors.push("js/spark-chat-core.js ne gere plus le prefixe du marqueur CTA");
  }
  if (!prompt.includes("[[CTA:ai:")) errors.push("le prompt ne documente pas le marqueur [[CTA:ai:Libelle]]");
  if (!prompt.includes("[[CTA:Libellé]]")) errors.push("le prompt ne documente pas le marqueur [[CTA:Libelle]]");
}

if (errors.length) {
  console.error("\nCheck prompt SPARK : " + errors.length + " probleme(s)\n  - " + errors.join("\n  - "));
  process.exit(1);
}
console.log(`Check prompt SPARK OK : positionnement AI Studio, aucun prix ni delai (${prompt.length} caracteres).`);
