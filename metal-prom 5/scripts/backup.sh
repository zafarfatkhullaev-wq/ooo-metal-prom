#!/bin/sh
set -eu
umask 077
: "${BACKUP_DIR:?Set BACKUP_DIR to a protected volume}"
: "${PGSERVICE:?Set PGSERVICE to a configured source service}"
dest="$BACKUP_DIR/$(date -u +%Y-%m-%dT%H-%M-%SZ)"
mkdir -p "$dest"
pg_dump --format=custom --no-owner --no-privileges --schema=public --file="$dest/database.dump"
pg_restore --list "$dest/database.dump" >"$dest/catalog.txt"
node scripts/files.mjs backup "$dest"
touch "$dest/complete"
