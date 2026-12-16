"""Portable structural/relational tests. NOT a MariaDB or OTX execution test."""
import hashlib
import importlib.util
import pathlib
import re
import sqlite3
import secrets
import sys
import tempfile
import unittest

ROOT = pathlib.Path(__file__).resolve().parents[1]
SCHEMA = (ROOT / "database/schema.sql").read_text()
spec = importlib.util.spec_from_file_location("seed_test", ROOT / "database/seed_test.py")
seed = importlib.util.module_from_spec(spec)
spec.loader.exec_module(seed)

def portable_schema():
    # Deliberate narrow translation for SQLite only; MySQL syntax acceptance needs MariaDB.
    sql = re.sub(r"\bINT NOT NULL AUTO_INCREMENT PRIMARY KEY\b", "INTEGER PRIMARY KEY AUTOINCREMENT", SCHEMA)
    sql = re.sub(r"\s+ENGINE=InnoDB", "", sql)
    sql = re.sub(r"\s+UNSIGNED\b", "", sql)
    return sql

class SchemaTest(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.path = pathlib.Path(self.temp.name) / "test.sqlite"
        self.db = sqlite3.connect(self.path)
        self.db.execute("PRAGMA foreign_keys=ON")
        self.db.executescript(portable_schema())
    def tearDown(self):
        self.db.close()
        self.temp.cleanup()
    def columns(self, table):
        return {row[1] for row in self.db.execute(f"PRAGMA table_info(`{table}`)")}
    def test_core_contract(self):
        required = {
            "accounts": "id name password salt premdays lastday key warnings lang_id group_id create_date create_ip premium_points",
            "players": "id account_id group_id world_id sex vocation experience level maglevel health healthmax blessings pvp_blessing mana manamax manaspent soul lookbody lookfeet lookhead looklegs looktype lookaddons posx posy posz cap lastlogin lastlogout lastip conditions skull skulltime guildnick rank_id town_id balance stamina direction loss_experience loss_mana loss_skills loss_containers loss_items marriage promotion description offlinetraining_time offlinetraining_skill save online deleted broadcasting viewers ip elo_points graduation resets auction_balance",
            "player_items": "player_id pid sid itemtype count attributes serial",
            "player_depotitems": "player_id pid sid itemtype count attributes serial",
            "player_skills": "player_id skillid value count",
            "player_autoloot": "player_id autoloot_list",
            "player_storage": "player_id key value",
            "houses": "id world_id owner warnings lastwarning paid isprotected clear name town size price rent doors beds tiles guild",
            "tile_store": "house_id world_id data serial",
            "house_data": "house_id world_id data serial",
            "tile_items": "tile_id world_id sid pid itemtype count attributes serial",
        }
        for table, columns in required.items():
            self.assertFalse(set(columns.split()) - self.columns(table), table)
        self.assertEqual(self.db.execute("SELECT value FROM server_config WHERE config='db_version'").fetchone(), ("44",))
        self.assertEqual(self.db.execute("SELECT COUNT(*) FROM accounts").fetchone(), (0,))
    def test_private_seed_and_save_roundtrip(self):
        password = secrets.token_hex(20)
        salt = "a"*40
        sql = seed.build_seed("TestAccount", "Test Ninja", password, salt)
        self.assertNotIn(password, sql)
        # Model the server's real oncreate_players trigger, not a server login.
        self.db.executescript("CREATE TRIGGER oncreate_players AFTER INSERT ON players BEGIN " +
            " ".join(f"INSERT INTO player_skills(player_id,skillid,value) VALUES (NEW.id,{i},10);" for i in range(7)) + " END;")
        sql = sql.replace("START TRANSACTION;", "BEGIN;").replace("SET @test_account = LAST_INSERT_ID();", "").replace("@test_account", "(SELECT id FROM accounts WHERE name='TestAccount')")
        self.db.executescript(sql)
        a = self.db.execute("SELECT id,password,salt FROM accounts WHERE name='TestAccount'").fetchone()
        self.assertEqual(a[1], hashlib.sha1((a[2] + password).encode()).hexdigest())
        p = self.db.execute("SELECT id,level,experience,health,mana FROM players WHERE account_id=?", (a[0],)).fetchone()
        self.assertEqual(p[1:], (8,4200,185,35))
        self.assertEqual(self.db.execute("SELECT COUNT(*) FROM player_skills WHERE player_id=?", (p[0],)).fetchone(), (7,))
        self.db.execute("UPDATE players SET experience=4500, health=135, mana=25 WHERE id=?", (p[0],))
        self.db.execute("INSERT INTO player_items(player_id,pid,sid,itemtype,count,attributes,serial) VALUES(?,?,?,?,?,?,?)", (p[0],3,101,1,1,b"test","serial-test"))
        self.db.execute("INSERT INTO player_storage(player_id,`key`,value) VALUES(?,?,?)",(p[0],"mission", "2"))
        self.db.execute("INSERT INTO player_depotitems(player_id,pid,sid,itemtype,count,attributes) VALUES(?,?,?,?,?,?)",(p[0],1,101,2,3,b""))
        self.db.commit()
        self.db.close()
        self.db=sqlite3.connect(self.path)
        self.db.execute("PRAGMA foreign_keys=ON")
        self.assertEqual(self.db.execute("SELECT experience,health,mana FROM players WHERE id=?", (p[0],)).fetchone(), (4500,135,25))
        self.assertEqual(self.db.execute("SELECT serial FROM player_items").fetchone(), ("serial-test",))
        self.assertEqual(self.db.execute("SELECT value FROM player_storage").fetchone(), ("2",))
        self.assertEqual(self.db.execute("SELECT count FROM player_depotitems").fetchone(), (3,))
        with self.assertRaises(sqlite3.IntegrityError):
            self.db.execute("INSERT INTO player_items(player_id,pid,sid,itemtype,count,attributes) VALUES(?,?,?,?,?,?)",(p[0],3,101,2,1,b""))
        with self.assertRaises(sqlite3.IntegrityError):
            self.db.execute("INSERT INTO player_storage(player_id,`key`,value) VALUES(999,'invalid','1')")
    def test_seed_validation(self):
        password = secrets.token_hex(20)
        for a,p,w in [("10","Test Ninja",password),("abc';","Test Ninja",password),("Valid","Test';",password),("Valid","Test Ninja","short")]:
            with self.assertRaises(ValueError): seed.build_seed(a,p,w,"a"*40)
    def test_no_destructive_commands(self):
        self.assertNotRegex(SCHEMA, r"(?im)^\s*(DROP|TRUNCATE|DELETE|UPDATE)\b")
        self.assertNotIn("INSERT INTO `accounts`",SCHEMA)
        self.assertNotIn("INSERT INTO `players`",SCHEMA)

if __name__ == "__main__":
    unittest.main()
