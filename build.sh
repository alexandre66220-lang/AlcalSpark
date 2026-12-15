#!/usr/bin/env bash
set -euo pipefail

echo "[build] Preparation du dossier de publication..."
rm -rf out
mkdir -p out

echo "[build] Copie des fichiers statiques du site principal..."
rsync -a \
  --exclude=blog-app \
  --exclude=blog-static \
  --exclude=out \
  --exclude=.git \
  --exclude=.gitignore \
  --exclude=build.sh \
  --exclude="*.toml" \
  --exclude="*.sh" \
  --exclude=design_handoff_alcalspark_da \
  --exclude=netlify \
  --exclude=package.json \
  --exclude=package-lock.json \
  --exclude=site.config.json \
  --exclude=node_modules \
  --exclude=/scripts \
  --exclude=/articles \
  --exclude=/_archive \
  --exclude=/_dev \
  --exclude=/partials \
  --exclude="*.md" \
  . out/

echo "[build] Verification du prompt SPARK (coherence avec site.config.json)..."
node scripts/check-prompt.mjs

echo "[build] Application de site.config.json (prix, horaires, liens)..."
node scripts/apply-config.mjs out

echo "[build] Pages Games (data/games.json)..."
node scripts/build-games.mjs out

echo "[build] Assemblage de la navigation et du pied de page communs..."
node scripts/build-nav.mjs out

echo "[build] Second passage de la config (blocs conditionnels des menus et pieds de page)..."
node scripts/apply-config.mjs out

# Build Next.js blog uniquement si les variables Sanity sont disponibles
if [ -n "${NEXT_PUBLIC_SANITY_PROJECT_ID:-}" ]; then
  echo "[build] Variables Sanity detectees, build du blog..."
  cd blog-app
  npm ci
  npm run build
  cd ..
  if [ -d blog-app/out/blog ]; then
    echo "[build] Fusion des pages blog..."
    cp -r blog-app/out/blog out/blog
  fi
  if [ -d blog-app/out/_next ]; then
    echo "[build] Copie des assets Next.js (CSS/JS)..."
    cp -r blog-app/out/_next out/_next
  fi
else
  echo "[build] Variables Sanity absentes, le blog Sanity est ignore (site statique seul)."
fi

# Articles de blog ecrits en HTML (blog-static/<slug>/index.html) : publies sous /blog/<slug>/,
# apres la fusion du blog Next.js pour ne pas etre ecrases ni imbriques dans out/blog.
if [ -d blog-static ]; then
  echo "[build] Ajout des articles de blog statiques..."
  mkdir -p out/blog
  cp -r blog-static/. out/blog/
fi

echo "[build] Interrupteurs de publication (offre professionnels, CGV)..."
node scripts/apply-offers-flag.mjs out

echo "[build] Termine. Publication depuis out/"
