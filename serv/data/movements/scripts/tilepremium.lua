function onStepIn(cid, item, frompos, topos)
if not isPremium(cid) then
doTeleportThing(cid, fromPosition)
doSendMagicEffect(getCreaturePos(cid), 1)
doPlayerSendTextMessage(cid, MESSAGE_STATUS_CONSOLE_BLUE,"Voce precisa ser Jounin ou uma Graduacao superior.")
return false
end
return true
end