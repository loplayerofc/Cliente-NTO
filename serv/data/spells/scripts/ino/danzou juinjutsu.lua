local conditionMUTED = createConditionObject(CONDITION_MUTED)
setConditionParam(conditionMUTED, CONDITION_PARAM_TICKS, 5000)

function onCastSpell(cid, var)
local target = variantToNumber(var)
if isPlayer(cid) and (not(isPlayer(target))) then
doPlayerSendCancel(cid, "Use somente em Players.")
return false
end
if isLimboProtection(cid, target) then return addSpellDelay(cid, 8, 120) end

if hasCondition(target, CONDITION_MUTED) == true then
return false
end

doSendAnimatedText(getCreaturePosition(target), "MUTADO", 215)
doAddCondition(target, conditionMUTED)
doSendMagicEffect(getCreaturePosition(target), 635)
Trap(target, 5)
return true
end