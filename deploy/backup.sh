#!/usr/bin/env bash
# Sauvegarde de DevSign : la base (fichiers, calques, images, comptes, jetons).
#   ./backup.sh [dossier de destination]
# À lancer chaque nuit avec cron (umask 077), puis à copier hors du VPS.
set -euo pipefail
cd "$(dirname "$0")"

dest="${1:-$HOME/devsign-backups}"
stamp="$(date +%Y-%m-%d_%H%M)"
mkdir -p "$dest"

# Copie cohérente de la base, même pendant que l'app écrit (SQLite de Node, VACUUM INTO).
docker compose exec -T devsign sh -c '
  set -e
  rm -f /data/backup.db
  node -e "new (require(\"node:sqlite\").DatabaseSync)(\"/data/devsign.db\").exec(\"VACUUM INTO \x27/data/backup.db\x27\")"
  gzip -c /data/backup.db
  rm -f /data/backup.db
' > "$dest/devsign-$stamp.db.gz"

# Garde les 14 dernières sauvegardes.
ls -1t "$dest"/devsign-*.db.gz | tail -n +15 | xargs -r rm --
echo "Sauvegarde : $dest/devsign-$stamp.db.gz"
