local config = { 
exausted = 41222,
cooldown = 120,  --- tempo entre um uso e outro
duration = 5, --- duração
eff_delay = 30,
buff_duration = 20,
skills = {{C_SHIELD, 20}}
} 

local function loopEffect(cid, n)
if isPlayer(cid) then
local pos = getCreaturePosition(cid)
if n > 0 then
doSendMagicEffect({x=pos.x+2, y=pos.y+1, z=pos.z}, 714)
addEvent(loopEffect, config.eff_delay, cid, n-1)
else
doCreatureAddBuff(cid, config.skills, 0, 0, config.buff_duration, 4)
doSendMagicEffect({x=pos.x+2, y=pos.y+1, z=pos.z}, 715)
end
end
return true
end

local function removeSpell(cid)
if isPlayer(cid) then
doCreatureSetNoMove(cid, false)
doPlayerSendTextMessage(cid, 27, "Seus cristais foram quebrados.")
end
return true
end


function onCastSpell(cid, var)
doCreatureSetNoMove(cid, true)
setCreatureBattleLockTime(cid, config.duration)
loopEffect(cid, 65)
addEvent(removeSpell , config.duration*TIME_SECONDS, cid)
doPlayerSendTextMessage(cid, 27, "Suishou Douka ativado por ".. config.duration .." segundos.")
return true
end