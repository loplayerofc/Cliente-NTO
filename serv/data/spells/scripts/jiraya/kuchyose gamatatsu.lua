local combat = createCombatObject()

local condition = createConditionObject(CONDITION_OUTFIT, false, false, 5)
setConditionParam(condition, CONDITION_PARAM_TICKS, 10000)
addOutfitCondition(condition, {lookType = 639})
setCombatCondition(combat, condition)

local condition = createConditionObject(CONDITION_PARALYZE, false, false, 5)
setConditionParam(condition, CONDITION_PARAM_TICKS, 10000)
setConditionParam(condition, CONDITION_PARAM_SPEED, -6000)
setCombatCondition(combat, condition)

function onCastSpell(cid, var)
if isSelado(cid) then return false end
local target = variantToNumber(var)
if isLimboProtection(cid, target) then return true end
doSendMagicEffect(getCreaturePosition(target), 10)
return doCombat(cid, combat, var)
end