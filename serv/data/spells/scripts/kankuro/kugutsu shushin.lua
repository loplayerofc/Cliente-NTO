local duration = 20

function onCastSpell(cid, var)
if isSelado(cid) then return false end
if getCreatureIn(cid, AREA_GENJUTSU) or getCreatureIn(cid, AREA_TRAINER) or getCreatureIn(cid, AREA_EVENT) then
doPlayerSendCancel(cid, "You cannot use this jutsu in this area.")
return false
end

registerCreatureEvent(cid, "KugutsuShunshin")
exhaustion.set(cid, 14100, duration)
doPlayerSendTextMessage(cid, MESSAGE_STATUS_CONSOLE_ORANGE, "Kugutsu Shunshin ativado "..duration.." seconds!")
doSendMagicEffect(getCreaturePos(cid), 190)
return true
end