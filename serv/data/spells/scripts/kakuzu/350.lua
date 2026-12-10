local combat = createCombatObject()
setCombatParam(combat, COMBAT_PARAM_TYPE, COMBAT_FIREDAMAGE)	---ataque nivel 350
setCombatParam(combat, COMBAT_PARAM_BLOCKSHIELD, false)
setCombatParam(combat, COMBAT_PARAM_BLOCKARMOR, false)
setCombatFormula(combat, COMBAT_FORMULA_LEVELMAGIC, -65, 1, -70, 1)
 
local function onCastSpell2(parameters)
    return isCreature(parameters.cid) and doCombat(parameters.cid, combat, parameters.var)
end

function onCastSpell(cid, var) 
if isSelado(cid) then return false end
local target = variantToNumber(var)
local parameters = { cid = cid, var = var}
effect(target, {1, 1}, 317)
addEvent(effect, 100, target, {2, 2}, 327)
addEvent(effect, 100, target, {1, 0}, 310)
addEvent(onCastSpell2, 300, parameters)
return true
end 