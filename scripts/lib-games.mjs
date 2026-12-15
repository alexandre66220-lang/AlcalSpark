/**
 * Lecture et validation de data/games.json (projets ALCALSPARK GAMES).
 *
 * Garde-fou : un projet n'est publie que s'il est marque "published": true
 * ET complet. Un champ manquant, un faux contenu evident (lorem, TODO,
 * "a definir"...) ou une valeur hors liste fait echouer le build, jamais
 * l'inverse : on prefere ne rien afficher plutot qu'inventer.
 *
 * Champs d'un projet :
 *   slug        (obligatoire) minuscules, chiffres, tirets ; sert d'URL /games/projects/<slug>
 *   title       (obligatoire)
 *   status      (obligatoire) "en-developpement" | "annonce" | "sorti"
 *   summary     (obligatoire) une phrase, 160 caracteres max (carte + meta description)
 *   description (obligatoire) texte de la page projet (paragraphes separes par une ligne vide)
 *   published   (obligatoire) true pour publier
 *   genre       (optionnel)
 *   platforms   (optionnel) liste de textes, uniquement des plateformes reelles
 *   release     (optionnel) texte libre fourni par vous (ex. "2027" ou "T2 2027")
 *   image       (optionnel) chemin sous /assets/games/..., fichier existant ; "imageAlt" obligatoire avec
 *   links       (optionnel) liste de { label, url } en https
 */
import { readFileSync, existsSync } from "fs";
import { resolve, dirname, join } from "path";
import { fileURLToPath } from "url";

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
export const STATUS = {
  "en-developpement": "En développement",
  annonce: "Annoncé",
  sorti: "Sorti",
};
const PLACEHOLDER = /lorem|ipsum|todo|a d[ée]finir|à d[ée]finir|tbd|xxx|exemple de jeu|nom du jeu|coming soon placeholder/i;

export function loadGames(root = ROOT) {
  const errors = [];
  let raw;
  try {
    raw = JSON.parse(readFileSync(join(root, "data", "games.json"), "utf-8"));
  } catch (e) {
    return { projects: [], errors: [`data/games.json illisible : ${e.message}`] };
  }
  if (!Array.isArray(raw.projects)) return { projects: [], errors: ["data/games.json : 'projects' doit etre une liste"] };

  const seen = new Set();
  const projects = [];
  raw.projects.forEach((p, i) => {
    const where = `data/games.json projet #${i + 1}${p && p.slug ? ` (${p.slug})` : ""}`;
    const need = (cond, msg) => { if (!cond) errors.push(`${where} : ${msg}`); };
    if (!p || typeof p !== "object") return errors.push(`${where} : objet attendu`);
    if (p.published !== true) return; // brouillon : ignore, jamais publie
    need(typeof p.slug === "string" && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(p.slug), "slug invalide (minuscules, chiffres, tirets)");
    need(!seen.has(p.slug), "slug en double");
    seen.add(p.slug);
    need(typeof p.title === "string" && p.title.trim().length > 0, "title manquant");
    need(Object.prototype.hasOwnProperty.call(STATUS, p.status), `status doit valoir ${Object.keys(STATUS).join(" | ")}`);
    need(typeof p.summary === "string" && p.summary.trim() && p.summary.length <= 160, "summary manquant ou plus long que 160 caracteres");
    need(typeof p.description === "string" && p.description.trim().length > 0, "description manquante");
    for (const k of ["title", "summary", "description", "genre", "release", "imageAlt"]) {
      if (typeof p[k] === "string" && PLACEHOLDER.test(p[k])) errors.push(`${where} : ${k} contient un texte provisoire`);
    }
    if (p.platforms !== undefined) need(Array.isArray(p.platforms) && p.platforms.every((x) => typeof x === "string" && x.trim()), "platforms doit etre une liste de textes");
    if (p.image !== undefined) {
      need(typeof p.image === "string" && /^\/assets\/games\/[\w./-]+$/.test(p.image), "image doit etre sous /assets/games/");
      need(typeof p.image === "string" && existsSync(join(root, p.image.replace(/^\//, ""))), "fichier image introuvable");
      need(typeof p.imageAlt === "string" && p.imageAlt.trim(), "imageAlt obligatoire avec image");
    }
    if (p.links !== undefined) {
      need(Array.isArray(p.links) && p.links.every((l) => l && typeof l.label === "string" && l.label.trim() && /^https:\/\/[^\s]+$/.test(l.url || "")), "links : { label, url https } attendus");
    }
    projects.push(p);
  });
  return { projects, errors };
}
