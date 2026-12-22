#!/bin/zsh
set -eu
cd "$(dirname "$0")"
export PATH="/usr/local/bin:/opt/homebrew/bin:$PATH"
export WRANGLER_HIDE_BANNER=true
if ! command -v node >/dev/null; then
 echo 'Установите Node.js 24 и снова запустите этот файл.'
 exit 1
fi
if [[ ! -x node_modules/.bin/wrangler ]]; then
 npm ci
fi
npm run cf:check
if ! node_modules/.bin/wrangler whoami --json >/dev/null 2>&1; then
 node_modules/.bin/wrangler login
fi
echo 'Публикация приложения apex-digital на Cloudflare Workers.'
echo 'Если в вашем аккаунте уже есть Worker apex-digital, его код будет обновлён.'
echo 'Используйте отдельную облачную базу PostgreSQL для Apex. При первом запуске сохраните выданные пароли владельцев.'
read -rs 'db_url?Вставьте адрес PostgreSQL (ввод скрыт) и нажмите Enter: '
echo
printf '%s' "$db_url" | node publish.mjs
unset db_url
