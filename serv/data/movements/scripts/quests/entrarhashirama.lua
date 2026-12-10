function onStepIn(cid, item, position, fromPosition)
if isPlayer(cid) and  getPlayerStorageValue(cid, 40000) < 12 then
doTeleportThing(cid, fromPosition)
doPlayerSendCancel(cid, "Apenas aventureiros que desbloquearam a saga 12 e com niveis acima de 449 pode passar")
return false
end

doTeleportThing(cid, {x = 1639, y = 2527, z = 11})
return true
end