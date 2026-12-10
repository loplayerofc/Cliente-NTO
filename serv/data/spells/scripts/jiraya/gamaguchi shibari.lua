local config = {
pos = {x = 2143, y = 3503, z = 8}, -- posição que será teleportado
effectIn = 703, -- efeito ao ser teleportado
effectOut = 705, -- efeito ao voltar
duration = 20, -- tempo pra voltar
raio = {x = 7, y = 5},
key = 19623
}

local function spawnEffectPos(pos, effect, quant, delay)
for i = 1, quant do
addEvent(doSendMagicEffect, i*delay, pos, effect)
end
end

local function adjustPos(c_Pos, t_Pos)
local X = t_Pos.x - c_Pos.x
local Y = t_Pos.y - c_Pos.y
return {x = config.pos.x+X, y = config.pos.y+Y, z = config.pos.z}
end


local function teleportAll(cid, pos) 
local players = getAllPlayersInArea({x = pos.x-config.raio.x, y = pos.y-config.raio.y, z = pos.z}, {x = pos.x+config.raio.x, y = pos.y+config.raio.y, z = pos.z})
for _, pid in ipairs(players) do
    if isWalkable(getCreaturePosition(pid), true) and not getCreatureIn(pid, AREA_ARENA) and not getCreatureIn(pid, AREA_TRAINER) then
        savePos(pid, config.key)
        doTeleportThing(pid, adjustPos(pos, getCreaturePosition(pid)))
        addEvent(tpEffect, TIME_SECONDS * config.duration, pid, getPos(pid, config.key), config.effectOut)
            if pid ~= cid then
            doPlayerSendTextMessage(pid, 27, "You were teleported by ".. getCreatureName(cid) ..".")
            end
        for i = 0,config.duration  do
            addEvent(function()
                if isPlayer(pid) then
                doPlayerSendTextMessage(pid,25,"You'll be back in " .. config.duration -i .. " second(s)")
                end
            end, TIME_SECONDS * i)
        end
    end
end
end


function onCastSpell(cid, var) 
if isSelado(cid) then return false end

if getCreatureIn(cid, AREA_KAMUI) or getCreatureIn(cid, AREA_ARENA) or getCreatureIn(cid, AREA_GENJUTSU) or getCreatureIn(cid, AREA_GGN) or getCreatureIn(cid, AREA_TRAINER) or getCreatureIn(cid, AREA_EVENT) then
doPlayerSendCancel(cid, "You cannot use this jutsu here.")
return false
end

local c_Pos = getPlayerPosition(cid)

teleportAll(cid, c_Pos) 
doSendMagicEffect({x = c_Pos.x+1, y = c_Pos.y, z = c_Pos.z}, config.effectIn)
spawnEffectPos({x = c_Pos.x+1, y = c_Pos.y, z = c_Pos.z}, 704, 110, 100)
doPlayerSendTextMessage(cid, 27, "You teleported yourself.")
return true
end