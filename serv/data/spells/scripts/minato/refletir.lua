local config = { 
exausted = 45222,
cooldown = 90,  --- tempo entre um uso e outro
duration = 10, --- duração
} 

function onCastSpell(cid, var)
registerCreatureEvent(cid, "Reflect")
exhaustion.set(cid, 45223, config.duration)
doPlayerSendTextMessage(cid, 27, "Voce esta com o teleport do hiraishin ativo ativo por ".. config.duration .." segundos.")
return true
end