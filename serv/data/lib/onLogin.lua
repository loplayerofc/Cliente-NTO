local config = {
	loginMessage = getConfigValue('loginMessage'),
	useFragHandler = getBooleanFromString(getConfigValue('useFragHandler'))
}
local vocation_day = createConditionObject(CONDITION_ATTRIBUTES, false , false, 11)
setConditionParam(vocation_day, CONDITION_PARAM_TICKS, -1) -- Tempo que ira durar
setConditionParam(vocation_day, CONDITION_PARAM_STAT_MAGICLEVEL, 15) -- Quanto de magic level ira adicionar
local function addConditionVocDay(cid)
if isCreature(cid) and getPlayerVocation(cid) == getStorage(25000) then
doPlayerSendTextMessage(cid, MESSAGE_STATUS_CONSOLE_BLUE, "Vocation of the day, ninjutsu +15.")
return doAddCondition(cid, vocation_day)
end
end



function playerLogin(cid)
	local msgfirstlogin = "Bem Vindo Ao WO-Naruto Shinobi, verifique se esta utilizado o cliente versao 1.7"
	doPlayerPopupFYI(cid, msgfirstlogin)
	doPlayerSetLossPercent(cid, PLAYERLOSS_ITEMS, 100)
	doPlayerSetLossPercent(cid, PLAYERLOSS_SKILLS, 20)
	local loss = getConfigValue('deathLostPercent')
	if(loss ~= nil) then
		doPlayerSetLossPercent(cid, PLAYERLOSS_EXPERIENCE, loss * 5)
		doPlayerSetLossPercent(cid, PLAYERLOSS_MANA, loss * 5)
	end

	local accountManager = getPlayerAccountManager(cid)
	if(accountManager == MANAGER_NONE) then
		local lastLogin, str = getPlayerLastLoginSaved(cid), config.loginMessage
		if(lastLogin > 0) then
			doPlayerSendTextMessage(cid, MESSAGE_STATUS_DEFAULT, str)
			str = "Your last visit was on " .. os.date("%a %b %d %X %Y", lastLogin) .. "."
		end

		doPlayerSendTextMessage(cid, MESSAGE_STATUS_DEFAULT, str)
	elseif(accountManager == MANAGER_NAMELOCK) then
		doPlayerSendTextMessage(cid, MESSAGE_STATUS_CONSOLE_ORANGE, "Este Nickname esta bloqueado!! Qual outro nick deseja por?")
	elseif(accountManager == MANAGER_ACCOUNT) then
		doPlayerSendTextMessage(cid, MESSAGE_STATUS_CONSOLE_ORANGE, "Ola diga 'account' para criar sua conta ou vaza do server 'cancel'.")
		doPlayerSendTextMessage(cid, MESSAGE_STATUS_CONSOLE_ORANGE, "Bem Vindo ao Nto Insanity!")
	else
		doPlayerSendTextMessage(cid, MESSAGE_STATUS_CONSOLE_ORANGE, "Ola, diga 'account' para criar sua conta ou fale 'recover' para recuperar uma conta perdida.")
		doPlayerSendTextMessage(cid, MESSAGE_STATUS_CONSOLE_ORANGE, "Servidor novo")
	end

	if(not isPlayerGhost(cid)) then
		doSendMagicEffect(getCreaturePosition(cid), CONST_ME_TELEPORT)
	end
	
	
	if getPlayerStorageValue(cid, 10215) >= 1 then -- buff bijuu
	setPlayerStorageValue(cid, 10215, 0)
	end

    doPlayerOpenChannel(cid, 21) -- Loot Channel
	setPlayerStorageValue(cid, "lootch", 1)
	
	if isPlayerGhost(cid) and getPlayerGroupId(cid) <= 2 then
	setPlayerGroupId(cid, 2)
	doCreatureExecuteTalkAction(cid, "/ghost", true)
	setPlayerGroupId(cid, 1)
	end

	exhaustion.set(cid,14100,-1) --  KugutsuShunshin
	doPlayerOpenChannel(cid, 10) -- chat loot
	if isGaara(cid) then
	registerCreatureEvent(cid, "Gaara Defense")
	end
	
	if isKakuzu(cid) then
	registerCreatureEvent(cid, "HeartEat")
	end

	registerCreatureEvent(cid, "Mail")
	registerCreatureEvent(cid, "GuildMotd")

	registerCreatureEvent(cid, "Idle")
	if(config.useFragHandler) then
		registerCreatureEvent(cid, "SkullCheck")
	end
	       registerCreatureEvent(cid, "ProtDeath")
		   registerCreatureEvent(cid, "Premiolvl200")
		   registerCreatureEvent(cid, "Premiolvl400")
		   registerCreatureEvent(cid, "Premiolvl600")
		   registerCreatureEvent(cid, "LevelSpeed")
           registerCreatureEvent(cid, "Biohazard")
		   registerCreatureEvent(cid, "Attack2")
	       registerCreatureEvent(cid, "Attack")
           registerCreatureEvent(cid, "ZombieAttack")
           registerCreatureEvent(cid, "WeaponMana")
		   registerCreatureEvent(cid, "showVoc")
	       registerCreatureEvent(cid, "ReportBug")
	       registerCreatureEvent(cid, "AdvanceSave")
		   registerCreatureEvent(cid, "Evento")
		   registerCreatureEvent(cid, "Recompensa")
		   registerCreatureEvent(cid, "Respawn")     
		   registerCreatureEvent(cid, "PlayerDeath")
           registerCreatureEvent(cid, "AdvancedSkill")
		   registerCreatureEvent(cid, "Imortaly")
		   registerCreatureEvent(cid, "SummonAntKillPlayer")
		   registerCreatureEvent(cid, "guardablood")
		   registerCreatureEvent(cid, "arcanjoblood")
		   registerCreatureEvent(cid, "morrerblood")
		   registerCreatureEvent(cid, "loginblood")
		   registerCreatureEvent(cid, "GuildTarget")
		   registerCreatureEvent(cid, "GuildCombat")
		   registerCreatureEvent(cid, "AdvLevelSpells")
		   registerCreatureEvent(cid, "DropItemEffect")
		   registerCreatureEvent(cid, "NonCorvo")
		   registerCreatureEvent(cid, "NonCorvo2")
		   registerCreatureEvent(cid, "Protection")   
		   registerCreatureEvent(cid, "NpcSay") -- OK
		   registerCreatureEvent(cid, "DesbugarSaga")
		   registerCreatureEvent(cid, "MaxSpeed")
		   registerCreatureEvent(cid, "MaxMl")
		   registerCreatureEvent(cid, "MaxLevel")
		   registerCreatureEvent(cid, "Armadilha3")
		   -- registerCreatureEvent(cid, "SpawnDuende")
		   -- registerCreatureEvent(cid, "noel")
		   
		   
		   
		   registerCreatureEvent(cid, "castChannel")  -- Cast
	setPlayerStorageValue(cid, "broadcast", -1)
	db.executeQuery("UPDATE `players` SET `broadcasting` = 0, `viewers` = 0 WHERE `id` = " .. getPlayerGUID(cid))
		   
		   
-- addEvent(addConditionVocDay, 100 ,cid) --  Vocation Day
addConditionVocDay(cid)
addBonusElo(cid) --  Elo System
return true
end