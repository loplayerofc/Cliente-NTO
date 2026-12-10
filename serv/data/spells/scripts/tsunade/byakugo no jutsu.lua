local config = { 
duration = 30, --- duração
effect = 183, -- efeito que sai ao falar a spell
skills = {{C_NINJUTSU, 25}, {C_GLOVE, 25}}
} 

function onCastSpell(cid, var)
doCreatureAddBuff(cid, config.skills, 1000, 0, config.duration, 3)
createLoopEffectBuff(cid, config.duration, config.effect, false, 300, true, 3)
return true
end