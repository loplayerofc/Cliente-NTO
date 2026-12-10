local duration = 5

local function removeCorvos(cid)
local c_Pos = getPlayerPosition(cid)
return isCreature(cid) and doSendMagicEffect({x=c_Pos.x+1, y=c_Pos.y+1, z=c_Pos.z}, 533)
end

local function removeCorvo(uid)
if isCreature(uid) then
doRemoveCreature(uid)
end
end

local X = {
            [1] = {1,0},
			[2] = {-1,0},
			[3] = {0,1},
			[4] = {0,-1},
        }

local function spawnPos(pos, num)
return {x=pos.x+X[num][1], y=pos.y+X[num][2], z=pos.z}
end

local function addCorvos(cid, quant, removetime)
if isCreature(cid) then
local anyPos, c_Pos = {x= 2181, y=3577, z= 7}, getCreaturePosition(cid)
doSendMagicEffect({x=c_Pos.x+1, y=c_Pos.y+1, z=c_Pos.z}, 397)
    for i = 1, quant do
            local corvo = doCreateMonster("kuchyose corvo", anyPos)
			setCreatureName(corvo, getCreatureName(cid), "a " .. getCreatureName(cid))
			local spawnPos =  isWalkable(spawnPos(c_Pos, i)) and spawnPos(c_Pos, i) or c_Pos
            addEvent(doTeleportThing, 100, corvo, spawnPos)
			addEvent(removeCorvo, removetime * TIME_SECONDS, corvo)
    end
end
end

function onCastSpell(cid, var)
if isSelado(cid) then return false end
if getPlayerStorageValue(cid, 16700) > 1 then
doPlayerSendCancel(cid, "Voce nao pode usar esta Spell dentro do Evento!")
return false
end
   
setCreatureBattleLockTime(cid, duration)
doSetCreatureOutfit(cid, {lookType = 961}, duration * TIME_SECONDS)
addCorvos(cid, 4, duration)
addEvent(addCorvos, duration/2 * TIME_SECONDS, cid, 4, duration/2)
addEvent(removeCorvos, duration * TIME_SECONDS, cid)
    return true
end
           
