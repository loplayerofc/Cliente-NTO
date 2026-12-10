local config = { 
exausted = 12522,
cooldown = 300,  --- tempo entre um uso e outro
} 

function onCastSpell(cid, var)
if getCreatureIn(cid, AREA_TRAINER) or getCreatureIn(cid, AREA_EVENT) then
doPlayerSendCancel(cid, "You cannot use this jutsu here.")
return false
end
createLimbo(cid, allowLimbo(cid))
return true
end
           
