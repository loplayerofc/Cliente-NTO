function onDeath(cid, corpse, deathList)
if isMonster(cid) and string.lower(getCreatureName(cid)) == string.lower("Guarda Do Portao") then
if isPlayer(deathList[1]) then
doPlayerAddItem(deathList[1], 17090, 1)
doBroadcastMessage("[Blood Castle] O jogador "..getCreatureName(deathList[1]).." derrotou o Guarda do Portao! Prossigam para a sala do arcanjo!")
end
if isMonster(deathList[1]) then
local dono = getCreatureMaster(deathList[1])
doPlayerAddItem(dono, 17090, 1)
doBroadcastMessage("[Blood Castle] O jogador "..getCreatureName(dono).." derrotou o Guarda do Portao! Prossigam para a sala do arcanjo!")
end
removeWalls()
createAngel()
end
return true
end