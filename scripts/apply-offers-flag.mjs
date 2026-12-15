#!/usr/bin/env node
/**
 * Applique les interrupteurs de publication de site.config.json au dossier de publication.
 * Appele par build.sh en toute fin de build (apres le blog), donc sur TOUTES les pages HTML.
 *
 *  ENABLE_INDIVIDUAL_OFFERS  (false = offre reservee aux professionnels, phase temporaire)
 *    - blocs <!--IF:ENABLE_INDIVIDUAL_OFFERS--> ... <!--ELSE:...--> ... <!--ENDIF:...--> resolus ;
 *    - /ai/particuliers et /en/ai/particuliers : pages non publiees, retirees du sitemap,
 *      redirection TEMPORAIRE (302) vers /ai et /en/ai ;
 *    - controle : plus aucun lien ni mot "particulier" dans les pages publiees.
 *  PUBLISH_CGV  (false = CGV en brouillon, non publiques)
 *    - blocs <!--IF:PUBLISH_CGV--> resolus ; /cgv non publiee, redirection temporaire (302).
 *
 * Aucun fichier source n'est supprime : tout vit dans le depot et revient en passant la cle a true.
 * Le build echoue si un marqueur reste, ou si un lien pointe vers une page non publiee.
 *
 * Usage : node scripts/apply-offers-flag.mjs [dossier]
 */
import { readFileSync, writeFileSync, readdirSync, statSync, existsSync, rmSync, appendFileSync } from "fs";
import { resolve, dirname, join } from "path";
import { fileURLToPath } from "url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const target = resolve(process.argv[2] || join(ROOT, "out"));
const config = JSON.parse(readFileSync(process.env.SITE_CONFIG || join(ROOT, "site.config.json"), "utf-8"));
const truthy = (v) => !(v === undefined || v === null || v === false || v === 0 || String(v).trim() === "");
const KEYS = ["ENABLE_INDIVIDUAL_OFFERS", "PUBLISH_CGV"];
const errors = [];

function walk(dir, out = []) {
  for (const e of readdirSync(dir)) {
    const f = join(dir, e);
    if (statSync(f).isDirectory()) { if (e !== "_next") walk(f, out); }
    else if (e.endsWith(".html")) out.push(f);
  }
  return out;
}

// 1. Blocs conditionnels des deux cles (non imbriques)
for (const file of walk(target)) {
  let html = readFileSync(file, "utf-8");
  const before = html;
  for (const key of KEYS) {
    const re = new RegExp(`<!--IF:${key}-->([\\s\\S]*?)(?:<!--ELSE:${key}-->([\\s\\S]*?))?<!--ENDIF:${key}-->`, "g");
    html = html.replace(re, (_m, yes, no) => (truthy(config[key]) ? yes : no || ""));
    if (new RegExp(`<!--(?:IF|ELSE|ENDIF):${key}-->`).test(html)) errors.push(`${file.slice(target.length + 1)}: bloc ${key} mal ferme`);
  }
  if (html !== before) writeFileSync(file, html);
}

// 2. Pages non publiees, sitemap, redirections temporaires
const removed = []; // chemins d'URL non publies
const redirects = [];
const sitemapPath = join(target, "sitemap.xml");
let sitemap = existsSync(sitemapPath) ? readFileSync(sitemapPath, "utf-8") : "";

function unpublish(files, urls, to) {
  for (const f of files) if (existsSync(join(target, f))) rmSync(join(target, f));
  for (const u of urls) {
    removed.push(u);
    redirects.push(`${u} ${to[u]} 302`, `${u}.html ${to[u]} 302`);
    sitemap = sitemap.replace(new RegExp(`\\s*<url>\\s*<loc>https://alcalspark\\.com${u}</loc>[\\s\\S]*?</url>`, "g"), "");
  }
}
if (!truthy(config.ENABLE_INDIVIDUAL_OFFERS)) {
  unpublish(["ai/particuliers.html", "en/ai/particuliers.html"], ["/ai/particuliers", "/en/ai/particuliers"], { "/ai/particuliers": "/ai", "/en/ai/particuliers": "/en/ai" });
}
if (!truthy(config.PUBLISH_CGV)) {
  unpublish(["cgv.html"], ["/cgv"], { "/cgv": "/mentions-legales" });
}
if (sitemap) writeFileSync(sitemapPath, sitemap);
if (redirects.length) {
  const rf = join(target, "_redirects");
  appendFileSync(rf, (existsSync(rf) ? "\n" : "") + "# Redirections TEMPORAIRES (offre reservee aux professionnels / CGV en brouillon), generees par apply-offers-flag.mjs\n" + redirects.join("\n") + "\n");
}

// 3. Controles sur les pages publiees
for (const file of walk(target)) {
  const rel = file.slice(target.length + 1);
  const html = readFileSync(file, "utf-8");
  for (const u of removed) {
    if (new RegExp(`href="${u}(?:\\.html)?(?:[#?"])`).test(html)) errors.push(`${rel}: lien vers ${u}, page non publiee`);
  }
  if (!truthy(config.ENABLE_INDIVIDUAL_OFFERS) && !rel.startsWith("blog")) {
    const text = html.replace(/<script\b[\s\S]*?<\/script>/g, " ").replace(/<style\b[\s\S]*?<\/style>/g, " ");
    const m = text.match(/particulier|individuals?\b|grand public|general public/i);
    if (m) errors.push(`${rel}: mention "${m[0]}" alors que l'offre est reservee aux professionnels (ENABLE_INDIVIDUAL_OFFERS=false)`);
    const ld = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((x) => x[1]).join(" ");
    if (/particulier|individuals/i.test(ld)) errors.push(`${rel}: JSON-LD mentionne encore les particuliers`);
  }
}
if (errors.length) {
  console.error("[offers] ERREUR :\n  - " + errors.join("\n  - "));
  process.exit(1);
}
console.log(`[offers] ENABLE_INDIVIDUAL_OFFERS=${!!truthy(config.ENABLE_INDIVIDUAL_OFFERS)}, PUBLISH_CGV=${!!truthy(config.PUBLISH_CGV)} : ${removed.length} page(s) non publiee(s), ${redirects.length / 2 || 0} redirection(s) temporaire(s).`);
