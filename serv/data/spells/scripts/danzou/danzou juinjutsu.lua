local mute = createConditionObject(CONDITION_MUTED)
local duration = 2
function onCastSpell(cid, var)
if isSelado(cid) then return false end
local target = variantToNumber(var)
if not isPlayer(target) then doPlayerSendCancel(cid, "Use somente em players.") return false end
if isLimboProtection(cid, target) then return true end
setConditionParam(mute, CONDITION_PARAM_TICKS, duration * TIME_SECONDS)
if hasCondition(target, CONDITION_MUTED) then return false end
doSendAnimatedText(getCreaturePosition(target), "MUTADO", 215)
doAddCondition(target, mute)
doSendMagicEffect(getCreaturePosition(target), 635)
Trap(target, duration)
return true
end