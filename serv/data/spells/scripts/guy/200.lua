local combat = createCombatObject()
setCombatParam(combat, COMBAT_PARAM_TYPE, COMBAT_TAIJUTSUDAMAGE)		---balanço nivel 200
setCombatParam(combat, COMBAT_PARAM_BLOCKSHIELD, false)
setCombatParam(combat, COMBAT_PARAM_BLOCKARMOR, false)
setCombatFormula(combat, COMBAT_FORMULA_LEVELMAGIC, -30, 1, -32, 1)

local function onCastSpell1(parameters)
    return isCreature(parameters.cid) and doCombat(parameters.cid, combat, parameters.var)
end
 
function onCastSpell(cid, var)
if isSelado(cid) then return false end
local target = variantToNumber(var)
local parameters = { cid = cid, var = var}
effect(target, {1,1}, 611)
addEvent(effect, 300, target, {1,0}, 474)
addEvent(onCastSpell1, 300, parameters)
return true
end 