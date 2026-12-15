#!/usr/bin/env node
/**
 * Assemble la navigation et le pied de page communs (aucune dépendance).
 *
 * Les pages de la refonte contiennent deux marqueurs :
 *     <!--@nav-->      remplacé par partials/nav.<langue>.html
 *     <!--@footer-->   remplacé par partials/footer.<langue>.html
 * La langue vient de <html lang="..."> de la page. Les pages actuelles du site
 * n'ont pas ces marqueurs : elles ne sont pas touchées.
 *
 * Pour chaque page :
 *   - le lien courant reçoit aria-current="page" (page exacte) ou "true" (page
 *     de la même section, ex. /games/projects/x pour Games) ;
 *   - le sélecteur de langue n'est rendu que si la page déclare sa jumelle
 *     (<link rel="alternate" hreflang="...">) : jamais de lien vers une
 *     traduction qui n'existe pas ;
 *   - <!--@year--> devient l'année en cours.
 *
 * Usage :  node scripts/build-nav.mjs [dossier=out]
 * Code de sortie 1 : marqueur sans gabarit, marqueur restant, lien courant introuvable.
 */
import { readFileSync, writeFileSync, readdirSync, statSync, existsSync } from "fs";
import { resolve, dirname, join, relative, sep } from "path";
import { fileURLToPath } from "url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = resolve(process.argv[2] || "out");
const SITE = "https://alcalspark.com";
const errors = [];

function walk(dir, acc = []) {
  for (const e of readdirSync(dir)) {
    if (e === "node_modules" || e === ".git" || e === "_next") continue;
    const full = join(dir, e);
    if (statSync(full).isDirectory()) walk(full, acc);
    else if (e.endsWith(".html")) acc.push(full);
  }
  return acc;
}

/** "/games/projects/x" pour games/projects/x.html ; "/" pour index.html. */
function routeOf(file) {
  let r = "/" + relative(OUT, file).split(sep).join("/");
  r = r.replace(/index\.html$/, "").replace(/\.html$/, "");
  return r === "" ? "/" : r;
}

/** Section du menu d'une route : home | ai | games | about | contact | null. */
function sectionOf(route, lang) {
  let r = route;
  if (lang === "en") r = r.replace(/^\/en(\/|$)/, "/");
  const seg = r.split("/").filter(Boolean);
  if (seg.length === 0) return { key: "home", exact: true };
  const known = ["ai", "games", "about", "contact"];
  if (known.includes(seg[0])) return { key: seg[0], exact: seg.length === 1 };
  return { key: null, exact: false };
}

function partial(name, lang) {
  const f = join(ROOT, "partials", `${name}.${lang}.html`);
  if (!existsSync(f)) return null;
  return readFileSync(f, "utf-8");
}

function langSwitch(html, lang) {
  const other = lang === "en" ? "fr" : "en";
  const m = html.match(new RegExp(`<link[^>]*rel="alternate"[^>]*hreflang="${other}"[^>]*>`, "i"));
  if (!m) return "";
  const href = (m[0].match(/href="([^"]+)"/) || [])[1];
  if (!href) return "";
  const path = href.startsWith(SITE) ? href.slice(SITE.length) || "/" : href;
  const label = other.toUpperCase();
  return `<li><a class="u-nav__lang" href="${path}" hreflang="${other}" lang="${other}">${label}</a></li>`;
}

let touched = 0;
for (const file of walk(OUT)) {
  let html = readFileSync(file, "utf-8");
  const hasNav = html.includes("<!--@nav-->");
  const hasFooter = html.includes("<!--@footer-->");
  if (!hasNav && !hasFooter && !html.includes("<!--@year-->")) continue;

  const rel = relative(OUT, file);
  const lang = ((html.match(/<html[^>]*\slang="([a-z]{2})/i) || [])[1] || "fr").toLowerCase();
  const route = routeOf(file);

  if (hasNav) {
    let nav = partial("nav", lang);
    if (nav === null) { errors.push(`${rel} : partials/nav.${lang}.html introuvable`); continue; }
    const cur = sectionOf(route, lang);
    if (cur.key) {
      const re = new RegExp(`(<a class="u-nav__link"[^>]*data-nav="${cur.key}")`);
      if (!re.test(nav)) errors.push(`${rel} : lien "${cur.key}" absent de partials/nav.${lang}.html`);
      nav = nav.replace(re, `$1 aria-current="${cur.exact ? "page" : "true"}"`);
    }
    nav = nav.replace("<!--@lang-->", langSwitch(html, lang));
    html = html.replace("<!--@nav-->", () => nav);
  }
  if (hasFooter) {
    const footer = partial("footer", lang);
    if (footer === null) { errors.push(`${rel} : partials/footer.${lang}.html introuvable`); continue; }
    html = html.replace("<!--@footer-->", () => footer);
  }
  html = html.replace(/<!--@year-->/g, String(new Date().getFullYear()));

  const left = html.match(/<!--@[a-z]+-->/g);
  if (left) errors.push(`${rel} : marqueur restant ${left.join(", ")}`);
  writeFileSync(file, html);
  touched++;
}

if (errors.length) {
  console.error("[nav] ERREURS :\n - " + errors.join("\n - "));
  process.exit(1);
}
console.log(`[nav] navigation et pied de page assembles dans ${touched} page(s).`);
