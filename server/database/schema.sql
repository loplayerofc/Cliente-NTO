-- WONSR 8.60: reconstructed from the supplied OTX source and Lua scripts.
-- IMPORT ONLY INTO A NEW EMPTY LOCAL TEST DATABASE. No DROP or real account data.
-- Final migration shape 44 (serial/broadcasting and house protection already included).
-- The engine creates its own five MySQL triggers at startup (checkTriggers()).
CREATE TABLE `server_config` (
  `config` VARCHAR(35) NOT NULL PRIMARY KEY,
  `value` VARCHAR(255) NOT NULL DEFAULT ''
) ENGINE=InnoDB;
CREATE TABLE `accounts` (
  `id` INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `name` VARCHAR(32) NOT NULL UNIQUE,
  `password` VARCHAR(128) NOT NULL,
  `salt` VARCHAR(40) NOT NULL DEFAULT '',
  `key` VARCHAR(128) NOT NULL DEFAULT '',
  `premdays` INT NOT NULL DEFAULT 0,
  `lastday` BIGINT NOT NULL DEFAULT 0,
  `group_id` INT NOT NULL DEFAULT 1,
  `warnings` INT NOT NULL DEFAULT 0,
  `lang_id` INT NOT NULL DEFAULT 0,
  `create_date` BIGINT NOT NULL DEFAULT 0,
  `create_ip` BIGINT UNSIGNED NOT NULL DEFAULT 0,
  `premium_points` BIGINT NOT NULL DEFAULT 0,
  `email` VARCHAR(255) NOT NULL DEFAULT ''
) ENGINE=InnoDB;
CREATE TABLE `players` (
  `id` INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
  `name` VARCHAR(255) NOT NULL UNIQUE,
  `account_id` INT NOT NULL,
  `world_id` TINYINT UNSIGNED NOT NULL DEFAULT 0,
  `group_id` INT NOT NULL DEFAULT 1,
  `sex` TINYINT UNSIGNED NOT NULL DEFAULT 1,
  `vocation` INT NOT NULL DEFAULT 0,
  `level` INT UNSIGNED NOT NULL DEFAULT 1,
  `experience` BIGINT UNSIGNED NOT NULL DEFAULT 0,
  `health` INT NOT NULL DEFAULT 150,
  `healthmax` INT NOT NULL DEFAULT 150,
  `mana` INT NOT NULL DEFAULT 0,
  `manamax` INT NOT NULL DEFAULT 0,
  `manaspent` BIGINT UNSIGNED NOT NULL DEFAULT 0,
  `maglevel` INT UNSIGNED NOT NULL DEFAULT 0,
  `soul` INT NOT NULL DEFAULT 0,
  `lookbody` INT NOT NULL DEFAULT 0,
  `lookfeet` INT NOT NULL DEFAULT 0,
  `lookhead` INT NOT NULL DEFAULT 0,
  `looklegs` INT NOT NULL DEFAULT 0,
  `looktype` INT NOT NULL DEFAULT 0,
  `lookaddons` INT NOT NULL DEFAULT 0,
  `lookmount` INT NOT NULL DEFAULT 0,
  `town_id` INT NOT NULL DEFAULT 1,
  `posx` INT NOT NULL DEFAULT 0,
  `posy` INT NOT NULL DEFAULT 0,
  `posz` INT NOT NULL DEFAULT 0,
  `conditions` BLOB NOT NULL,
  `cap` INT NOT NULL DEFAULT 400,
  `lastlogin` BIGINT NOT NULL DEFAULT 0,
  `lastlogout` BIGINT NOT NULL DEFAULT 0,
  `lastip` INT UNSIGNED NOT NULL DEFAULT 0,
  `ip` VARCHAR(17) NOT NULL DEFAULT '0',
  `save` TINYINT NOT NULL DEFAULT 1,
  `online` TINYINT NOT NULL DEFAULT 0,
  `deleted` BIGINT NOT NULL DEFAULT 0,
  `skull` TINYINT NOT NULL DEFAULT 0,
  `skulltime` BIGINT NOT NULL DEFAULT 0,
  `rank_id` INT NOT NULL DEFAULT 0,
  `guildnick` VARCHAR(255) NOT NULL DEFAULT '',
  `blessings` INT NOT NULL DEFAULT 0,
  `pvp_blessing` TINYINT NOT NULL DEFAULT 0,
  `balance` BIGINT UNSIGNED NOT NULL DEFAULT 0,
  `stamina` INT NOT NULL DEFAULT 151200000,
  `direction` TINYINT NOT NULL DEFAULT 2,
  `loss_experience` INT NOT NULL DEFAULT 100,
  `loss_mana` INT NOT NULL DEFAULT 100,
  `loss_skills` INT NOT NULL DEFAULT 100,
  `loss_containers` INT NOT NULL DEFAULT 100,
  `loss_items` INT NOT NULL DEFAULT 100,
  `marriage` INT UNSIGNED NOT NULL DEFAULT 0,
  `promotion` INT NOT NULL DEFAULT 0,
  `description` VARCHAR(255) NOT NULL DEFAULT '',
  `offlinetraining_time` INT NOT NULL DEFAULT 43200,
  `offlinetraining_skill` INT NOT NULL DEFAULT -1,
  `broadcasting` TINYINT NOT NULL DEFAULT 0,
  `viewers` INT NOT NULL DEFAULT 0,
  `elo_points` INT NOT NULL DEFAULT 0,
  `graduation` INT NOT NULL DEFAULT 0,
  `resets` INT NOT NULL DEFAULT 0,
  `auction_balance` BIGINT NOT NULL DEFAULT 0,
  FOREIGN KEY (`account_id`) REFERENCES `accounts`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB;
CREATE TABLE `player_skills` (
  `player_id` INT NOT NULL, `skillid` INT NOT NULL, `value` INT NOT NULL DEFAULT 10, `count` BIGINT UNSIGNED NOT NULL DEFAULT 0,
  PRIMARY KEY (`player_id`,`skillid`), FOREIGN KEY (`player_id`) REFERENCES `players`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB;
CREATE TABLE `player_spells` (
  `player_id` INT NOT NULL, `name` VARCHAR(255) NOT NULL,
  PRIMARY KEY (`player_id`,`name`), FOREIGN KEY (`player_id`) REFERENCES `players`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB;
CREATE TABLE `player_items` (
  `player_id` INT NOT NULL, `pid` INT NOT NULL, `sid` INT NOT NULL, `itemtype` INT UNSIGNED NOT NULL, `count` INT NOT NULL DEFAULT 0,
  `attributes` BLOB NOT NULL, `serial` VARCHAR(255) NOT NULL DEFAULT '',
  PRIMARY KEY (`player_id`,`sid`), FOREIGN KEY (`player_id`) REFERENCES `players`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB;
CREATE TABLE `player_depotitems` (
  `player_id` INT NOT NULL, `pid` INT NOT NULL, `sid` INT NOT NULL, `itemtype` INT UNSIGNED NOT NULL, `count` INT NOT NULL DEFAULT 0,
  `attributes` BLOB NOT NULL, `serial` VARCHAR(255) NOT NULL DEFAULT '',
  PRIMARY KEY (`player_id`,`sid`), FOREIGN KEY (`player_id`) REFERENCES `players`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB;
CREATE TABLE `player_storage` (
  `player_id` INT NOT NULL, `key` VARCHAR(32) NOT NULL, `value` VARCHAR(255) NOT NULL DEFAULT '0',
  PRIMARY KEY (`player_id`,`key`), FOREIGN KEY (`player_id`) REFERENCES `players`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB;
CREATE TABLE `player_autoloot` (
  `player_id` INT NOT NULL PRIMARY KEY, `autoloot_list` BLOB NOT NULL,
  FOREIGN KEY (`player_id`) REFERENCES `players`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB;
CREATE TABLE `player_viplist` (
  `player_id` INT NOT NULL, `vip_id` INT NOT NULL,
  PRIMARY KEY (`player_id`,`vip_id`), FOREIGN KEY (`player_id`) REFERENCES `players`(`id`) ON DELETE CASCADE,
  FOREIGN KEY (`vip_id`) REFERENCES `players`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB;
CREATE TABLE `account_viplist` (
  `account_id` INT NOT NULL, `world_id` TINYINT UNSIGNED NOT NULL DEFAULT 0, `player_id` INT NOT NULL,
  PRIMARY KEY (`account_id`,`player_id`), FOREIGN KEY (`account_id`) REFERENCES `accounts`(`id`) ON DELETE CASCADE,
  FOREIGN KEY (`player_id`) REFERENCES `players`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB;
CREATE TABLE `global_storage` (
  `world_id` TINYINT UNSIGNED NOT NULL DEFAULT 0, `key` VARCHAR(32) NOT NULL, `value` VARCHAR(255) NOT NULL DEFAULT '0',
  PRIMARY KEY (`world_id`,`key`)
) ENGINE=InnoDB;
CREATE TABLE `houses` (
  `id` INT UNSIGNED NOT NULL, `world_id` TINYINT UNSIGNED NOT NULL DEFAULT 0, `owner` INT NOT NULL DEFAULT 0,
  `name` VARCHAR(255) NOT NULL DEFAULT '', `town` INT NOT NULL DEFAULT 0, `size` INT NOT NULL DEFAULT 0,
  `price` INT NOT NULL DEFAULT 0, `rent` INT NOT NULL DEFAULT 0, `doors` INT NOT NULL DEFAULT 0, `beds` INT NOT NULL DEFAULT 0,
  `tiles` INT NOT NULL DEFAULT 0, `guild` TINYINT NOT NULL DEFAULT 0, `paid` BIGINT NOT NULL DEFAULT 0,
  `warnings` INT NOT NULL DEFAULT 0, `lastwarning` BIGINT NOT NULL DEFAULT 0, `clear` TINYINT NOT NULL DEFAULT 0,
  `isprotected` TINYINT NOT NULL DEFAULT 0, PRIMARY KEY (`id`,`world_id`)
) ENGINE=InnoDB;
CREATE TABLE `house_lists` (
  `house_id` INT UNSIGNED NOT NULL, `world_id` TINYINT UNSIGNED NOT NULL DEFAULT 0, `listid` INT NOT NULL, `list` TEXT NOT NULL,
  PRIMARY KEY (`house_id`,`world_id`,`listid`), FOREIGN KEY (`house_id`,`world_id`) REFERENCES `houses`(`id`,`world_id`) ON DELETE CASCADE
) ENGINE=InnoDB;
CREATE TABLE `house_data` (
  `house_id` INT UNSIGNED NOT NULL, `world_id` TINYINT UNSIGNED NOT NULL DEFAULT 0, `data` LONGBLOB NOT NULL, `serial` VARCHAR(255) NOT NULL DEFAULT '',
  PRIMARY KEY (`house_id`,`world_id`), FOREIGN KEY (`house_id`,`world_id`) REFERENCES `houses`(`id`,`world_id`) ON DELETE CASCADE
) ENGINE=InnoDB;
CREATE TABLE `tile_store` (
  `house_id` INT UNSIGNED NOT NULL, `world_id` TINYINT UNSIGNED NOT NULL DEFAULT 0, `data` LONGBLOB NOT NULL, `serial` VARCHAR(255) NOT NULL DEFAULT '',
  FOREIGN KEY (`house_id`,`world_id`) REFERENCES `houses`(`id`,`world_id`) ON DELETE CASCADE
) ENGINE=InnoDB;
CREATE TABLE `tiles` (
  `id` INT NOT NULL, `world_id` TINYINT UNSIGNED NOT NULL DEFAULT 0, `house_id` INT UNSIGNED NOT NULL,
  `x` INT NOT NULL, `y` INT NOT NULL, `z` INT NOT NULL,
  PRIMARY KEY (`id`,`world_id`), FOREIGN KEY (`house_id`,`world_id`) REFERENCES `houses`(`id`,`world_id`) ON DELETE CASCADE
) ENGINE=InnoDB;
CREATE TABLE `tile_items` (
  `tile_id` INT NOT NULL, `world_id` TINYINT UNSIGNED NOT NULL DEFAULT 0, `sid` INT NOT NULL, `pid` INT NOT NULL,
  `itemtype` INT UNSIGNED NOT NULL, `count` INT NOT NULL DEFAULT 0, `attributes` BLOB NOT NULL, `serial` VARCHAR(255) NOT NULL DEFAULT '',
  PRIMARY KEY (`tile_id`,`world_id`,`sid`), FOREIGN KEY (`tile_id`,`world_id`) REFERENCES `tiles`(`id`,`world_id`) ON DELETE CASCADE
) ENGINE=InnoDB;
CREATE TABLE `house_auctions` (
  `house_id` INT UNSIGNED NOT NULL, `world_id` TINYINT UNSIGNED NOT NULL DEFAULT 0, `player_id` INT NOT NULL,
  `bid` INT UNSIGNED NOT NULL DEFAULT 0, `limit` INT UNSIGNED NOT NULL DEFAULT 0, `endtime` BIGINT NOT NULL DEFAULT 0,
  PRIMARY KEY (`house_id`,`world_id`), FOREIGN KEY (`house_id`,`world_id`) REFERENCES `houses`(`id`,`world_id`) ON DELETE CASCADE,
  FOREIGN KEY (`player_id`) REFERENCES `players`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB;
CREATE TABLE `bans` (
  `id` INT NOT NULL AUTO_INCREMENT PRIMARY KEY, `type` INT NOT NULL, `value` BIGINT UNSIGNED NOT NULL,
  `param` BIGINT UNSIGNED NOT NULL DEFAULT 4294967295, `active` TINYINT NOT NULL DEFAULT 1,
  `expires` BIGINT NOT NULL DEFAULT 0, `added` BIGINT NOT NULL DEFAULT 0, `admin_id` INT NOT NULL DEFAULT 0,
  `comment` TEXT NOT NULL, `reason` INT NOT NULL DEFAULT 0, `action` INT NOT NULL DEFAULT 0, `statement` VARCHAR(255) NOT NULL DEFAULT ''
) ENGINE=InnoDB;
CREATE TABLE `guilds` (
  `id` INT NOT NULL AUTO_INCREMENT PRIMARY KEY, `world_id` TINYINT UNSIGNED NOT NULL DEFAULT 0,
  `name` VARCHAR(255) NOT NULL, `ownerid` INT NOT NULL, `creationdata` BIGINT NOT NULL DEFAULT 0,
  `motd` VARCHAR(255) NOT NULL DEFAULT '', `checkdata` BIGINT NOT NULL DEFAULT 0, `balance` BIGINT NOT NULL DEFAULT 0,
  UNIQUE (`name`,`world_id`), FOREIGN KEY (`ownerid`) REFERENCES `players`(`id`)
) ENGINE=InnoDB;
CREATE TABLE `guild_ranks` (
  `id` INT NOT NULL AUTO_INCREMENT PRIMARY KEY, `guild_id` INT NOT NULL, `name` VARCHAR(255) NOT NULL, `level` INT NOT NULL,
  FOREIGN KEY (`guild_id`) REFERENCES `guilds`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB;
CREATE TABLE `guild_invites` (
  `player_id` INT NOT NULL, `guild_id` INT NOT NULL, PRIMARY KEY (`player_id`,`guild_id`),
  FOREIGN KEY (`player_id`) REFERENCES `players`(`id`) ON DELETE CASCADE, FOREIGN KEY (`guild_id`) REFERENCES `guilds`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB;
CREATE TABLE `guild_wars` (
  `id` INT NOT NULL AUTO_INCREMENT PRIMARY KEY, `guild_id` INT NOT NULL, `enemy_id` INT NOT NULL,
  `begin` BIGINT NOT NULL DEFAULT 0, `end` BIGINT NOT NULL DEFAULT 0, `frags` INT UNSIGNED NOT NULL DEFAULT 0, `payment` BIGINT UNSIGNED NOT NULL DEFAULT 0,
  `guild_kills` INT NOT NULL DEFAULT 0, `enemy_kills` INT NOT NULL DEFAULT 0, `status` INT NOT NULL DEFAULT 0,
  FOREIGN KEY (`guild_id`) REFERENCES `guilds`(`id`) ON DELETE CASCADE, FOREIGN KEY (`enemy_id`) REFERENCES `guilds`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB;
CREATE TABLE `player_deaths` (
  `id` INT NOT NULL AUTO_INCREMENT PRIMARY KEY, `player_id` INT NOT NULL, `date` BIGINT NOT NULL, `level` INT NOT NULL,
  FOREIGN KEY (`player_id`) REFERENCES `players`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB;
CREATE TABLE `killers` (
  `id` INT NOT NULL AUTO_INCREMENT PRIMARY KEY, `death_id` INT NOT NULL, `final_hit` TINYINT NOT NULL DEFAULT 0,
  `unjustified` TINYINT NOT NULL DEFAULT 0, `war` INT NOT NULL DEFAULT 0,
  FOREIGN KEY (`death_id`) REFERENCES `player_deaths`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB;
CREATE TABLE `player_killers` (
  `kill_id` INT NOT NULL, `player_id` INT NOT NULL,
  FOREIGN KEY (`kill_id`) REFERENCES `killers`(`id`) ON DELETE CASCADE, FOREIGN KEY (`player_id`) REFERENCES `players`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB;
CREATE TABLE `environment_killers` (
  `kill_id` INT NOT NULL, `name` VARCHAR(255) NOT NULL,
  FOREIGN KEY (`kill_id`) REFERENCES `killers`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB;
CREATE TABLE `guild_kills` (
  `id` INT NOT NULL AUTO_INCREMENT PRIMARY KEY, `guild_id` INT NOT NULL, `war_id` INT NOT NULL, `death_id` INT NOT NULL,
  FOREIGN KEY (`guild_id`) REFERENCES `guilds`(`id`) ON DELETE CASCADE,
  FOREIGN KEY (`war_id`) REFERENCES `guild_wars`(`id`) ON DELETE CASCADE,
  FOREIGN KEY (`death_id`) REFERENCES `player_deaths`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB;
CREATE TABLE `player_namelocks` (
  `player_id` INT NOT NULL, `name` VARCHAR(255) NOT NULL, `new_name` VARCHAR(255) NOT NULL, `date` BIGINT NOT NULL,
  FOREIGN KEY (`player_id`) REFERENCES `players`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB;
CREATE TABLE `player_statements` (
  `id` INT NOT NULL AUTO_INCREMENT PRIMARY KEY, `player_id` INT NOT NULL, `channel_id` INT NOT NULL DEFAULT 0,
  `text` VARCHAR(255) NOT NULL, `date` BIGINT NOT NULL DEFAULT 0,
  FOREIGN KEY (`player_id`) REFERENCES `players`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB;
CREATE TABLE `server_motd` (`id` INT UNSIGNED NOT NULL, `world_id` TINYINT UNSIGNED NOT NULL DEFAULT 0, `text` TEXT NOT NULL, PRIMARY KEY (`id`,`world_id`)) ENGINE=InnoDB;
CREATE TABLE `server_record` (`record` INT NOT NULL, `timestamp` BIGINT NOT NULL, `world_id` TINYINT UNSIGNED NOT NULL DEFAULT 0, PRIMARY KEY (`timestamp`,`record`,`world_id`)) ENGINE=InnoDB;
CREATE TABLE `server_reports` (
  `id` INT NOT NULL AUTO_INCREMENT PRIMARY KEY, `player_id` INT NOT NULL DEFAULT 0, `world_id` TINYINT UNSIGNED NOT NULL DEFAULT 0,
  `posx` INT NOT NULL DEFAULT 0, `posy` INT NOT NULL DEFAULT 0, `posz` INT NOT NULL DEFAULT 0, `timestamp` BIGINT NOT NULL DEFAULT 0,
  `report` TEXT NOT NULL, `reads` INT NOT NULL DEFAULT 0
) ENGINE=InnoDB;
CREATE TABLE `login_history` (
  `account_id` INT NOT NULL DEFAULT 0, `player_id` INT NOT NULL, `type` TINYINT NOT NULL DEFAULT 0,
  `login` TINYINT NOT NULL DEFAULT 0, `ip` INT UNSIGNED NOT NULL DEFAULT 0, `date` BIGINT NOT NULL DEFAULT 0,
  FOREIGN KEY (`player_id`) REFERENCES `players`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB;
CREATE TABLE `market_offers` (
  `id` INT NOT NULL AUTO_INCREMENT PRIMARY KEY, `player_id` INT NOT NULL, `sale` TINYINT NOT NULL DEFAULT 0,
  `itemtype` INT NOT NULL, `amount` INT NOT NULL, `created` BIGINT NOT NULL, `anonymous` TINYINT NOT NULL DEFAULT 0, `price` INT UNSIGNED NOT NULL DEFAULT 0,
  FOREIGN KEY (`player_id`) REFERENCES `players`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB;
CREATE TABLE `market_history` (
  `id` INT NOT NULL AUTO_INCREMENT PRIMARY KEY, `player_id` INT NOT NULL, `sale` TINYINT NOT NULL DEFAULT 0,
  `itemtype` INT NOT NULL, `amount` INT NOT NULL, `price` INT UNSIGNED NOT NULL DEFAULT 0, `expires_at` BIGINT NOT NULL, `inserted` BIGINT NOT NULL, `state` TINYINT NOT NULL,
  FOREIGN KEY (`player_id`) REFERENCES `players`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB;
-- Extra tables referenced by supplied Lua scripts; no purchases or balances seeded.
CREATE TABLE `auction_system` (
  `id` INT NOT NULL AUTO_INCREMENT PRIMARY KEY, `player` INT NOT NULL, `item_name` VARCHAR(255) NOT NULL,
  `item_id` INT NOT NULL, `count` INT NOT NULL, `cost` BIGINT NOT NULL, `date` BIGINT NOT NULL,
  FOREIGN KEY (`player`) REFERENCES `players`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB;
CREATE TABLE `znote_accounts` (`account_id` INT NOT NULL PRIMARY KEY, `points` BIGINT NOT NULL DEFAULT 0, FOREIGN KEY (`account_id`) REFERENCES `accounts`(`id`) ON DELETE CASCADE) ENGINE=InnoDB;
CREATE TABLE `znote_shop_orders` (
  `id` INT NOT NULL AUTO_INCREMENT PRIMARY KEY, `account_id` INT NOT NULL,
  `type` INT NOT NULL, `itemid` INT NOT NULL, `count` INT NOT NULL,
  FOREIGN KEY (`account_id`) REFERENCES `accounts`(`id`) ON DELETE CASCADE
) ENGINE=InnoDB;
CREATE INDEX `ix_tiles_position` ON `tiles` (`world_id`,`x`,`y`,`z`);
CREATE INDEX `ix_bans_type` ON `bans` (`type`,`value`,`active`);
CREATE INDEX `ix_players_account` ON `players` (`account_id`,`world_id`,`deleted`);
-- Set only after every CREATE succeeds; no migration runs against an incomplete schema.
INSERT INTO `server_config` (`config`,`value`) VALUES ('db_version','44');
