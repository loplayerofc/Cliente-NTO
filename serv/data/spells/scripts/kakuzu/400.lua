local combat = createCombatObject()
setCombatParam(combat, COMBAT_PARAM_TYPE, COMBAT_FUUTONDAMAGE)	---ataque nivel 400
setCombatParam(combat, COMBAT_PARAM_BLOCKSHIELD, false)
setCombatParam(combat, COMBAT_PARAM_BLOCKARMOR, false)
setCombatFormula(combat, COMBAT_FORMULA_LEVELMAGIC, -75, 1, -80, 1)

local function onCastSpell2(parameters)
    return isCreature(parameters.cid) and doCombat(parameters.cid, combat, parameters.var)
end

function onCastSpell(cid, var) 
if isSelado(cid) then return false end
local target = variantToNumber(var)
local parameters = { cid = cid, var = var}
effect(target, {3, 1}, 1000)
effect(target, {2, 1}, 1001)
addEvent(effect, 200, target, {0, 0}, 876)
addEvent(effect, 300, target, {0, -1}, 876)
addEvent(effect, 200, target, {1, 1}, 877)
addEvent(effect, 300, target, {1, 0}, 877)
addEvent(onCastSpell2, 300, parameters)
return true
end 