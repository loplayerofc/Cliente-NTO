local config = { 
duration = 30, --- duração
effect = 800, -- efeito que sai ao falar a spell
skills = {{C_NINJUTSU, 35}, {C_DISTANCE, 35}}
} 


function onCastSpell(cid, var)
if #getCreatureSummons(cid) < 4 then
doPlayerSendCancel(cid, "Need four heart summons")
return false
end

removeSummons(cid)
doSetCreatureOutfit(cid, {lookType = 1140}, config.duration * TIME_SECONDS)
local c_Pos = getCreaturePosition(cid)
doSendMagicEffect({x = c_Pos.x+2, y = c_Pos.y + 1, z = c_Pos.z}, 857)
doCreatureAddBuff(cid, config.skills, 1000, 0, config.duration, 3)
createLoopEffectBuff(cid, config.duration, config.effect, {0,0}, 500, true, 3)
return true
end