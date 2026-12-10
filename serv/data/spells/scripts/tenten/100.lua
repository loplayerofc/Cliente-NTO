local combat1 = createCombatObject()
setCombatParam(combat1, COMBAT_PARAM_TYPE, COMBAT_PHYSICALDAMAGE)
setCombatParam(combat1, COMBAT_PARAM_DISTANCEEFFECT, 15)
setCombatParam(combat1, COMBAT_PARAM_BLOCKSHIELD, false)
setCombatParam(combat1, COMBAT_PARAM_BLOCKARMOR, false)
setCombatParam(combat1, COMBAT_PARAM_EFFECT, 199)
setCombatFormula(combat1, COMBAT_FORMULA_LEVELMAGIC, -18.4, 1, -18.5, 1)

local combat2 = createCombatObject()
setCombatParam(combat2, COMBAT_PARAM_TYPE, COMBAT_PHYSICALDAMAGE)
setCombatParam(combat2, COMBAT_PARAM_DISTANCEEFFECT, 15)
setCombatParam(combat2, COMBAT_PARAM_BLOCKSHIELD, false)
setCombatParam(combat2, COMBAT_PARAM_BLOCKARMOR, false)
setCombatParam(combat2, COMBAT_PARAM_EFFECT, 199)
setCombatFormula(combat2, COMBAT_FORMULA_LEVELMAGIC, -19.1, 1, -17.6, 1)

 
local function onCastSpell1(parameters)
    return isCreature(parameters.cid) and doCombat(parameters.cid, combat1, parameters.var)
end
 
local function onCastSpell2(parameters)
    return isCreature(parameters.cid) and doCombat(parameters.cid, combat2, parameters.var)
end
 
function onCastSpell(cid, var) 
if isSelado(cid) then return false end
local parameters = { cid = cid, var = var}
onCastSpell1(parameters)
addEvent(onCastSpell2, 400, parameters)
return true
end 