local config = { 
duration = 5, --- duração
effect = 318 -- efeito que sai ao falar a spell
} 


local function returnInvi(uid)
    if isCreature(uid) then
    doCreatureExecuteTalkAction(uid, "/ghost", true)
    addEvent(setPlayerGroupId,10, uid, 1)
    end
end

local function doEffect(cid, eff, count, delay)
    if isCreature(cid) then
    local c_Pos = getCreaturePosition(cid)
    doSendMagicEffect({x = c_Pos.x+2, y = c_Pos.y+2, z = c_Pos.z}, eff)
        if count > 1 then
        addEvent(doEffect, delay, cid, eff, count-1, delay)
        end
    end
end

function onCastSpell(cid, var)
setPlayerGroupId(cid, 2)
doCreatureExecuteTalkAction(cid, "/ghost", true)
doSendMagicEffect(getCreaturePosition(cid), config.effect)
addEvent(returnInvi, config.duration * TIME_SECONDS, cid)
doEffect(cid, config.effect, 25, 200)
doPlayerSendTextMessage(cid, 27, "Voce esta invisivel por ".. config.duration .." segundos.")
return true
end