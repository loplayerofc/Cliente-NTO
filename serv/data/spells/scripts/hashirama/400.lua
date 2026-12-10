local combat1 = createCombatObject()
setCombatParam(combat1, COMBAT_PARAM_TYPE, COMBAT_MOKUTONDAMAGE)	---defesa nivel 400
setCombatParam(combat1, COMBAT_PARAM_BLOCKSHIELD, false)
setCombatParam(combat1, COMBAT_PARAM_BLOCKARMOR, false)
setCombatFormula(combat1, COMBAT_FORMULA_LEVELMAGIC, -75, 1, -80, 1)

local function onCastSpell1(parameters)
    return isCreature(parameters.cid) and doCombat(parameters.cid, combat1, parameters.var)
end

function onCastSpell(cid, var) 
if isSelado(cid) then return false end
local target = variantToNumber(var)
local parameters = { cid = cid, var = var}
effect(target, {0, 0}, 1069)
addEvent(effect, 200, target, {1, 0}, 1068)
addEvent(effect, 200, target, {-1, 0}, 1068)
addEvent(effect, 200, target, {0, 1}, 1068)
addEvent(effect, 200, target, {0, -1}, 1068)
addEvent(effect, 400, target, {2, 0}, 1068)
addEvent(effect, 400, target, {-2, 0}, 1068)
addEvent(effect, 400, target, {0, 2}, 1068)
addEvent(effect, 400, target, {0, -2}, 1068)
addEvent(onCastSpell1, 100, parameters)
return true
end 