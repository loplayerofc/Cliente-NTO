local duration = 5

local function onMoveCobraDir(uid, dir, count, delay)
if isCreature(uid) then
    if isWalkable(getPosByDir(getCreaturePosition(uid),dir)) then
    doMoveCreature(uid, dir)
        if count > 0 then
        addEvent(onMoveCobraDir, delay, uid, dir, count-1, delay)
        end
    end
end
end

local function removeCobras(cid)
local c_Pos = getPlayerPosition(cid)
return isCreature(cid) and doSendMagicEffect({x=c_Pos.x+1, y=c_Pos.y, z=c_Pos.z}, 343) and doAppear(cid)
end

local function removeCobra(uid)
if isCreature(uid) then
doRemoveCreature(uid)
end
end

local function addCobras(cid, quant, removetime)
if isCreature(cid) then
local anyPos, pos = {x= 2181, y=3577, z= 7}, getCreaturePosition(cid)
doSendMagicEffect({x=pos.x+1, y=pos.y+2, z=pos.z}, 523)
    local toPos = {
        {x = pos.x, y = pos.y -1, z = pos.z},
        {x = pos.x +1, y = pos.y, z = pos.z},
        {x = pos.x, y = pos.y + 1, z = pos.z},
        {x = pos.x -1, y = pos.y, z = pos.z}
    }
    for i = 1, quant do
            local Cobra = doCreateMonster("kuchyose hebi shiro", anyPos)
			setCreatureName(Cobra, getCreatureName(cid), "a " .. getCreatureName(cid))
			local toPos =  isWalkable(toPos[i]) and toPos[i] or pos
            addEvent(doTeleportThing, 100, Cobra, toPos)
			addEvent(removeCobra, removetime * TIME_SECONDS, Cobra)
			onMoveCobraDir(Cobra, i-1, 2, 300)
    end
end
end

function onCastSpell(cid, var) if isSelado(cid) then return false end
if getPlayerStorageValue(cid, 16700) > 1 then
doPlayerSendCancel(cid, "Voce nao pode usar esta Spell dentro do Evento!")
return false
end
   
setCreatureBattleLockTime(cid, duration)
doDisapear(cid)
doSetCreatureOutfit(cid, {lookType = 961}, duration * TIME_SECONDS)
addCobras(cid, 4, duration)
addEvent(removeCobras, duration * TIME_SECONDS, cid)
    return true
end
           
