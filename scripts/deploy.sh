#!/usr/bin/env bash
# Собирает сайт и публикует его в ветку gh-pages.
#
# Запуск из корня проекта:
#   bash scripts/deploy.sh
#
# Сайт живёт на своём домене (см. DOMAIN ниже), поэтому base = "/", а не
# "/<repo>/". CNAME кладётся в корень сборки: без него GitHub Pages сбрасывает
# привязку домена при каждом обновлении ветки.
#
# Почему не GitHub Actions: у gh-токена нет scope workflow, поэтому загрузить
# .github/workflows/*.yml он не может. Когда scope выдадут
# (gh auth refresh -s workflow), автодеплой можно вернуть.

set -euo pipefail

REPO_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
BRANCH="gh-pages"
DOMAIN="swaaag.space"
REMOTE_URL="$(git -C "$REPO_DIR" remote get-url origin)"

cd "$REPO_DIR"

echo "==> Сборка (домен $DOMAIN)"
npm run build

# GitHub Pages не знает про SPA: прямые ссылки вида /release/123 отдают 404.
# Копия index.html под именем 404.html отдаёт приложение, и роутер показывает
# нужный экран.
cp dist/index.html dist/404.html
printf '%s' "$DOMAIN" > dist/CNAME

echo "==> Публикация в $BRANCH"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

cp -r dist/. "$TMP"/

cd "$TMP"
git init -q
git checkout -q -b "$BRANCH"
git add -A
git -c user.name="N1LSF" -c user.email="egormalakhov05@mail.ru" commit -q -m "Deploy $(date -u +%Y-%m-%dT%H:%MZ)"
git remote add origin "$REMOTE_URL"
git push -f origin "$BRANCH"

echo "==> Готово: https://$DOMAIN/"
