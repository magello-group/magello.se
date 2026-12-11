#!/usr/bin/env bash
# Publicerar docs/ till en S3-bucket med rätt cache-huvuden.
#
#   S3_BUCKET=min-bucket [S3_PREFIX=magello] [CLOUDFRONT_ID=E123...] npm run deploy
#
# Kräver AWS CLI med inloggning (aws configure / aws sso login).
# Filer som tagits bort lokalt tas även bort i bucketen (--delete).
set -euo pipefail

: "${S3_BUCKET:?Ange S3_BUCKET, t.ex. S3_BUCKET=magello-web}"
DEST="s3://${S3_BUCKET}/${S3_PREFIX:+${S3_PREFIX%/}/}"
SITE="$(cd "$(dirname "$0")/.." && pwd)/docs"

[ -d "$SITE" ] || { echo "Hittar inte $SITE. Kör npm run build först."; exit 1; }

echo "Publicerar $SITE -> $DEST"

# 1. Optimerade bilder och typsnitt har innehållsberoende namn: cacha i ett år.
aws s3 sync "$SITE" "$DEST" --delete \
  --exclude "*" --include "img/*" --include "assets/fonts/*" \
  --cache-control "public, max-age=31536000, immutable"

# 2. Övriga filer (CSS, JS, logotyper, pdf): cacha en dag.
aws s3 sync "$SITE" "$DEST" --delete \
  --exclude "*.html" --exclude "*.xml" --exclude "img/*" --exclude "assets/fonts/*" --exclude ".nojekyll" \
  --cache-control "public, max-age=86400"

# 3. HTML och flöden: kontrollera alltid om det finns en ny version.
aws s3 sync "$SITE" "$DEST" --delete \
  --exclude "*" --include "*.html" --include "*.xml" \
  --cache-control "public, max-age=0, must-revalidate"

if [ -n "${CLOUDFRONT_ID:-}" ]; then
  aws cloudfront create-invalidation --distribution-id "$CLOUDFRONT_ID" --paths "/*" >/dev/null
  echo "CloudFront-cachen töms."
fi
echo "Klart."
