local config = { 
storage = 42522,
cooldown = 75,  --- tempo entre um uso e outro
duration = 45, --- duração
effect = 495, -- efeito que sai ao falar a spell
skills = {{C_NINJUTSU, 15},{C_SWORD, 30}}
} 


function onCastSpell(cid, var)
doCreatureAddBuff(cid, config.skills, 1000, 0, config.duration, 3)
createLoopEffectBuff(cid, config.duration, config.effect, false, 500, true, 3)
return true
end