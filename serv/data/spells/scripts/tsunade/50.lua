local combat1 = createCombatObject()
setCombatParam(combat1, COMBAT_PARAM_TYPE, COMBAT_DOTONDAMAGE)		---cura nivel 50
setCombatParam(combat1, COMBAT_PARAM_DISTANCEEFFECT, 15)
setCombatParam(combat1, COMBAT_PARAM_EFFECT, 536)
setCombatParam(combat1, COMBAT_PARAM_BLOCKSHIELD, false)
setCombatParam(combat1, COMBAT_PARAM_BLOCKARMOR, false)
setCombatFormula(combat1, COMBAT_FORMULA_LEVELMAGIC, -6, 1, -8, 1)

local function onCastSpell1(parameters)
    return isCreature(parameters.cid) and doCombat(parameters.cid, combat1, parameters.var)
end
 
function onCastSpell(cid, var) 
if isSelado(cid) then return false end
local parameters = { cid = cid, var = var}
addEvent(onCastSpell1, 200, parameters)
addEvent(onCastSpell1, 300, parameters)
return true
end 