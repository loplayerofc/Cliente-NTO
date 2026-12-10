local presentes = {18442,18441,18446,18358}

local function addReward(cid)
local randomChance = math.random(1, #presentes)
doBroadcastMessage("[Blood Castle] O jogador "..getCreatureName(cid).." Deu o ataque final no Arcanjo obtendo a gloria!")
doPlayerSendTextMessage(cid, 25, "Parabens voce venceu o evento Blood Castle e recebeu 1 box aleatorio, 50 Jp Ienes e 1 vale roleta para a roleta de premios e 2 gold token!")
doSendMagicEffect(getCreaturePosition(cid), 66)
if getPlayerLevel(cid) >= 500 and getPlayerLevel(cid) < 700 then
doPlayerAddLevel(cid, 1)
elseif getPlayerLevel(cid) < 500 then
doPlayerAddLevel(cid, 2)
end
local s  = doPlayerAddItem(cid, presentes[randomChance],1)
doItemSetAttribute(s, 'description', 'Conquistada pelo '..getCreatureName(cid)..' no Blood Casttle ['..os.date('%d/%m/%Y %X', os.time())..']')
doTeleportThing(cid, bloodconfig.templo)
addPresencePoints(cid, 15)
doPlayerAddItem(cid, 2160, 50)
doPlayerAddItem(cid, 17090, 1)
doPlayerAddItem(cid, 18320, 2)
doPlayerAddEventPoints(cid, 20)
end



function onDeath(cid, corpse, deathList)
if isMonster(cid) and string.lower(getCreatureName(cid)) == string.lower("Arcanjo") then
local winner = deathList[1]
if isMonster(deathList[1]) then
winner = getCreatureMaster(deathList[1])
end
addReward(winner)
local tp = doCreateTeleport(1387, bloodconfig.templo, bloodconfig.estatua)
doItemSetAttribute(tp, "aid", 4727)
addEvent(removeTpa, bloodconfig.tempoSaida*1000)
setGlobalStorageValue(bloodconfig.playersStorage, 0)
putWalls()
putStones()
end
return true
end