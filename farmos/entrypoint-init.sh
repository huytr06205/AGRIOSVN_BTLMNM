#!/usr/bin/env bash
set -euo pipefail

PG_DB="${POSTGRES_DB:-farm}"
PG_USER="${POSTGRES_USER:-farm}"
PG_PASS="${POSTGRES_PASSWORD:-farm_secret_pass}"
SITE_NAME="${FARMOS_SITE_NAME:-AgriOS VN - Nong Trai Thong Minh}"
ADMIN_USER="${FARMOS_ADMIN_USER:-admin}"
ADMIN_PASS="${FARMOS_ADMIN_PASS:-admin123}"
DRUSH="/opt/drupal/vendor/bin/drush"
[ -x "$DRUSH" ] || DRUSH="drush"

until pg_isready -h db -p 5432 -U "$PG_USER" -d "$PG_DB" >/dev/null 2>&1; do sleep 2; done
mkdir -p /opt/drupal/web/sites/default/files

if ! "$DRUSH" --root=/opt/drupal/web status --field=bootstrap 2>/dev/null | grep -qi "Successful"; then
  "$DRUSH" --root=/opt/drupal/web site:install farm \
    --db-url="pgsql://${PG_USER}:${PG_PASS}@db:5432/${PG_DB}" \
    --site-name="$SITE_NAME" --account-name="$ADMIN_USER" --account-pass="$ADMIN_PASS" -y

  for mod in basic_auth farm_land farm_plant farm_sensor farm_data_stream farm_data_stream_basic \
             farm_seeding farm_input farm_harvest farm_observation farm_activity farm_quantity_standard; do
    "$DRUSH" --root=/opt/drupal/web en "$mod" -y || true
  done

  cp /usr/local/share/farmos/services.cors.yml /opt/drupal/web/sites/default/services.yml
  CFG="/opt/drupal/web/sites/default/settings.php"
  if [ -f "$CFG" ] && ! grep -q "trusted_host_patterns" "$CFG"; then
    chmod u+w "$CFG"
    printf "\n\$settings['trusted_host_patterns'] = ['^localhost$','^127\.0\.0\.1$','^farmos$','^.*$'];\n" >> "$CFG"
    chmod u-w "$CFG" || true
  fi
  chown -R www-data:www-data /opt/drupal/web/sites/default/files
  "$DRUSH" --root=/opt/drupal/web cr
else
  chown -R www-data:www-data /opt/drupal/web/sites/default/files || true
fi

exec apache2-foreground
