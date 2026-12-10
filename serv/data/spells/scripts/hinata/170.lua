local combat = createCombatObject()
setCombatParam(combat, COMBAT_PARAM_TYPE, COMBAT_TAIJUTSUDAMAGE)		---cura nivel 170
setCombatParam(combat, COMBAT_PARAM_BLOCKSHIELD, false)
setCombatParam(combat, COMBAT_PARAM_BLOCKARMOR, false)
setCombatFormula(combat, COMBAT_FORMULA_LEVELMAGIC, -35, 1, -40, 1)

local function onCastSpell2(parameters)
    return isCreature(parameters.cid) and doCombat(parameters.cid, combat, parameters.var)
end
 
function onCastSpell(cid, var) 
if isSelado(cid) then return false end
local target = variantToNumber(var)
local parameters = { cid = cid, var = var}
effect(getCreaturePosition(target), 1013)
addEvent(effect, 150, target, {1,1}, 444)
addEvent(onCastSpell2, 150, parameters)
return true
end 