local config = { 
duration = 30, --- duração
effect = 50, -- efeito que sai ao falar a spell
skills = {{C_NINJUTSU, 7}, {C_GLOVE, 8}, {C_SHIELD, 8}}
} 


function onCastSpell(cid, var)
doCreatureAddBuff(cid, config.skills, 1000, 0, config.duration, 3)
createLoopEffectBuff(cid, config.duration, config.effect, {1,0}, 500, true, 3)
return true
end