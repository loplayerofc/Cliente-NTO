function onStepIn(cid, item, position, fromPosition)
if isPlayer(cid) and  getPlayerStorageValue(cid, 40000) < 9 then
doTeleportThing(cid, fromPosition)
doPlayerSendCancel(cid, "Apenas aventureiros que desbloquearam a saga 9 pode passar")
return false
end

doTeleportThing(cid, {x = 1198, y = 2259, z = 8})
return true
end