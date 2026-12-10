function onStartup()
	db.query("UPDATE `players` SET `online` = 0 WHERE `world_id` = " .. getConfigValue('worldId') .. ";")
	doSetGameState(GAMESTATE_CLOSED)
	return true
end
