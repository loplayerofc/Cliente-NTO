function onCastSpell(cid, var)
local target = variantToNumber(var)
if not isPlayer(target) then doPlayerSendCancel(cid, "Voce so pode usar est em players!") return false end
if getCreatureCondition(target, CONDITION_ATTRIBUTES, jin_cond_id) then doPlayerSendCancel(cid, "O player não esta no modo bijuu")  return false end
doSendMagicEffect(getCreaturePosition(target), 732)
doPlayerSendTextMessage(target,19,"Sua bijuu foi selada pelo player "..getCreatureName(cid).."!")
doRemoveCondition(target, CONDITION_ATTRIBUTES, jin_cond_id)
doRemoveCondition(target, CONDITION_OUTFIT, jin_cond_id)
return true
end
