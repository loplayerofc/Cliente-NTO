#!/usr/bin/env bash
# Real SQL integration on a disposable database only. No exposed host port.
set -euo pipefail
cd "$(dirname "$0")/../.."
container="wonsr-schema-${RANDOM}-$$"
password="$(python3 -c 'import secrets; print(secrets.token_hex(24))')"
cleanup() { docker rm -f "$container" >/dev/null 2>&1 || true; }
trap cleanup EXIT
docker run -d --name "$container" --network none \
  -e MARIADB_ROOT_PASSWORD="$password" -e MARIADB_DATABASE=wonsr_test mariadb:10.11 >/dev/null
db() { docker exec -i -e MYSQL_PWD="$password" "$container" mariadb --protocol=socket -uroot -N -B "$@"; }
ready=0
for i in $(seq 1 90); do
  if docker exec "$container" sh -c 'test "$(cat /proc/1/comm)" = mariadbd' >/dev/null 2>&1 && db wonsr_test -e 'SELECT 1' >/dev/null 2>&1; then ready=1; break; fi
  sleep 1
done
test "$ready" = 1
db wonsr_test < server/database/schema.sql
# Test-only equivalent of OTX oncreate_players. Real OTX installs this at startup.
db wonsr_test <<'SQL'
CREATE TRIGGER oncreate_players AFTER INSERT ON players FOR EACH ROW
INSERT INTO player_skills(player_id,skillid,value) VALUES
(NEW.id,0,10),(NEW.id,1,10),(NEW.id,2,10),(NEW.id,3,10),(NEW.id,4,10),(NEW.id,5,10),(NEW.id,6,10);
SQL
python3 - <<'PY' | db wonsr_test
import sys,secrets
sys.path.insert(0,"server/database")
from seed_test import build_seed
print(build_seed("CiAccount","Ci Ninja",secrets.token_hex(20),secrets.token_hex(20)))
PY
test "$(db wonsr_test -e "SELECT value FROM server_config WHERE config='db_version'")" = 44
test "$(db wonsr_test -e 'SELECT COUNT(*) FROM player_skills')" = 7
test "$(db wonsr_test -e "SELECT CONCAT(level,':',experience,':',health,':',mana) FROM players")" = "8:4200:185:35"
db wonsr_test <<'SQL'
UPDATE players SET experience=4500, health=140, mana=25 WHERE name='Ci Ninja';
INSERT INTO player_items(player_id,pid,sid,itemtype,count,attributes,serial)
SELECT id,3,101,1,1,X'00','ci-serial' FROM players;
INSERT INTO player_depotitems(player_id,pid,sid,itemtype,count,attributes)
SELECT id,1,101,2,3,X'' FROM players;
INSERT INTO player_storage(player_id,`key`,value) SELECT id,'ci-mission','2' FROM players;
SQL
# Restart database to verify persistence (not OTX save/load).
docker restart "$container" >/dev/null
ready=0
for i in $(seq 1 90); do
  if docker exec "$container" sh -c 'test "$(cat /proc/1/comm)" = mariadbd' >/dev/null 2>&1 && db wonsr_test -e 'SELECT 1' >/dev/null 2>&1; then ready=1; break; fi
  sleep 1
done
test "$ready" = 1
test "$(db wonsr_test -e "SELECT CONCAT(experience,':',health,':',mana) FROM players")" = "4500:140:25"
test "$(db wonsr_test -e 'SELECT serial FROM player_items')" = ci-serial
test "$(db wonsr_test -e 'SELECT count FROM player_depotitems')" = 3
test "$(db wonsr_test -e 'SELECT value FROM player_storage')" = 2
if db wonsr_test -e "INSERT INTO player_storage(player_id,\`key\`,value) VALUES(999999,'orphan','1')" >/dev/null 2>&1; then
  echo "FAIL: foreign key not enforced"; exit 1
fi
if db wonsr_test -e "INSERT INTO player_items(player_id,pid,sid,itemtype,count,attributes) SELECT id,3,101,2,1,X'' FROM players" >/dev/null 2>&1; then
  echo "FAIL: duplicated inventory slot"; exit 1
fi
echo "MariaDB: schema import, seed, 7 skills, restart persistence and constraints OK. OTX/desktop login NOT tested."
