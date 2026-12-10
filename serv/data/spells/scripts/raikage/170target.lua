local combat = createCombatObject()
setCombatParam(combat, COMBAT_PARAM_TYPE, COMBAT_RAITONDAMAGE)
setCombatParam(combat, COMBAT_PARAM_BLOCKSHIELD, false)
setCombatParam(combat, COMBAT_PARAM_BLOCKARMOR, false)
setCombatFormula(combat, COMBAT_FORMULA_LEVELMAGIC, -37, 1, -40, 1)

local function onCastSpell1(parameters)
return isCreature(parameters.cid) and doCombat(parameters.cid, combat, parameters.var)
end

function onCastSpell(cid, var) 
if isSelado(cid) then return false end
local parameters = {cid = cid, var = var}
local target = variantToNumber(var)
effect(target, {3,0}, 51)
effect(target, {0,0}, 95)
effect(target, {0,0}, 369)
effect(target, {0,1}, 369)
addEvent(effect, 200, target, {4,0}, 51)
addEvent(effect, 200, target, {1,0}, 95)
addEvent(effect, 200, target, {1,1}, 369)
addEvent(effect, 200, target, {1,0}, 369)
addEvent(effect, 400, target, {5,0}, 51)
addEvent(effect, 400, target, {2,0}, 95)
addEvent(effect, 400, target, {2,1}, 369)
addEvent(effect, 400, target, {2,0}, 369)
addEvent(onCastSpell1, 200, parameters)
return true
end