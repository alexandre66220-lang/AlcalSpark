#!/usr/bin/env node
/**
 * Genere les pages Games pilotees par data/games.json, dans le dossier de sortie.
 *
 *   node scripts/build-games.mjs [outDir]   (defaut : out)
 *   node scripts/build-games.mjs --check    (valide data/games.json, n'ecrit rien)
 *
 * - remplace <!--@games-list--> dans games/projects.html par les cartes des projets
 *   publies, ou par un etat vide honnete s'il n'y en a aucun ;
 * - cree games/projects/<slug>.html pour chaque projet publie ;
 * - ne rend la liste indexable (retire noindex) que lorsqu'au moins un projet est publie.
 * Doit tourner AVANT scripts/build-nav.mjs (les pages generees contiennent les marqueurs nav/footer).
 * Echoue (code 1) si data/games.json est invalide : aucun contenu invente ne passe en ligne.
 */
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "fs";
import { join, resolve } from "path";
import { loadGames, ROOT, STATUS } from "./lib-games.mjs";

const BASE = "https://alcalspark.com";
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const { projects, errors } = loadGames();
if (errors.length) {
  console.error("Games : data/games.json invalide\n  - " + errors.join("\n  - "));
  process.exit(1);
}
if (process.argv.includes("--check")) {
  console.log(`Games OK : ${projects.length} projet(s) publie(s).`);
  process.exit(0);
}

const out = resolve(ROOT, process.argv.find((a, i) => i > 1 && !a.startsWith("--")) || "out");
const listFile = join(out, "games", "projects.html");
if (!existsSync(listFile)) {
  console.error(`Games : ${listFile} introuvable (lancer apres la copie du site).`);
  process.exit(1);
}

const badge = (p) => `<span class="u-badge u-badge--accent">${esc(STATUS[p.status])}</span>`;
const card = (p) => `<li><a class="u-card gm-card" href="/games/projects/${p.slug}">
  ${p.image ? `<img src="${esc(p.image)}" alt="${esc(p.imageAlt)}" loading="lazy" />` : ""}
  <h3>${esc(p.title)}</h3>
  <p>${esc(p.summary)}</p>
  <span class="gm-card__meta">${badge(p)}${(p.platforms || []).map((x) => `<span class="u-badge">${esc(x)}</span>`).join("")}</span>
</a></li>`;

let list = readFileSync(listFile, "utf-8");
if (projects.length === 0) {
  list = list.replace("<!--@games-list-->", `<div class="u-empty"><strong>Aucun projet publié pour le moment.</strong><p>Chaque jeu aura sa page dès qu'il sera prêt à être montré, avec son statut et ses informations réelles.</p><a class="u-link" href="/games">Retour à Games</a></div>`);
} else {
  list = list
    .replace("<!--@games-list-->", `<ul class="u-grid gm-cards">\n${projects.map(card).join("\n")}\n</ul>`)
    .replace(/<meta name="robots" content="noindex, follow" \/>\n/, "");
}
writeFileSync(listFile, list);

if (projects.length) {
  const tpl = readFileSync(join(ROOT, "partials", "game-project.html"), "utf-8");
  const gtag = readFileSync(join(ROOT, "partials", "gtag.html"), "utf-8");
  mkdirSync(join(out, "games", "projects"), { recursive: true });
  for (const p of projects) {
    const url = `${BASE}/games/projects/${p.slug}`;
    const fact = (k, v) => (v ? `<dt>${k}</dt><dd>${esc(v)}</dd>` : "");
    const facts = fact("Statut", STATUS[p.status]) + fact("Genre", p.genre) + fact("Plateformes", (p.platforms || []).join(", ")) + fact("Date", p.release);
    const ld = JSON.stringify({
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Accueil", item: `${BASE}/` },
        { "@type": "ListItem", position: 2, name: "Games", item: `${BASE}/games` },
        { "@type": "ListItem", position: 3, name: "Projets", item: `${BASE}/games/projects` },
        { "@type": "ListItem", position: 4, name: p.title, item: url },
      ],
    });
    const html = tpl
      .replace("<!--@gtag-->", gtag)
      .replace(/%%TITLE%%/g, esc(p.title))
      .replace(/%%SUMMARY%%/g, esc(p.summary))
      .replace(/%%URL%%/g, url)
      .replace(/%%OGIMAGE%%/g, p.image ? `${BASE}${p.image}` : `${BASE}/assets/og-games.jpg`)
      .replace("%%JSONLD%%", ld.replace(/</g, "\\u003c"))
      .replace("%%BADGES%%", badge(p) + (p.platforms || []).map((x) => `<span class="u-badge">${esc(x)}</span>`).join(""))
      .replace("%%DESCRIPTION%%", p.description.split(/\n\s*\n/).map((x) => `<p>${esc(x.trim())}</p>`).join("\n"))
      .replace("%%IMAGE%%", p.image ? `<img src="${esc(p.image)}" alt="${esc(p.imageAlt)}" />` : "")
      .replace("%%FACTS%%", facts)
      .replace("%%LINKS%%", (p.links || []).map((l) => `<a class="u-btn u-btn--secondary" href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.label)}</a>`).join(""));
    writeFileSync(join(out, "games", "projects", `${p.slug}.html`), html);
  }
}
console.log(`[games] ${projects.length} projet(s) publie(s), liste et fiches generees dans ${out}.`);
