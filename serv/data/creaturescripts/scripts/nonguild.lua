function onCombat(cid, target)
if not isPlayer(target) then return true end
if getTileInfo(getThingPos(cid)).hardcore and getTileInfo(getThingPos(target)).hardcore then return true end
if (getPlayerGuildId(cid) ~= getPlayerGuildId(target)) or isPlayer(target) == false or getPlayerGuildId(cid) == nil or getPlayerGuildId(cid) <= 0 then return true end
	doPlayerSendCancel(cid, "Voce nao pode atacar players da mesma guild.")
	return false
end

function onTarget(cid, target)
if not isPlayer(target) then return true end
if getTileInfo(getThingPos(cid)).hardcore and getTileInfo(getThingPos(target)).hardcore then return true end
if (getPlayerGuildId(cid) ~= getPlayerGuildId(target)) or isPlayer(target) == false or getPlayerGuildId(cid) == nil or getPlayerGuildId(cid) <= 0 then return true end
	doPlayerSendCancel(cid, "Voce nao pode atacar players da mesma guild.")
	return false
end