local combat = createCombatObject()
setCombatParam(combat, COMBAT_PARAM_TYPE, COMBAT_FUUTONDAMAGE)		---balanço nivel 300
setCombatParam(combat, COMBAT_PARAM_DISTANCEEFFECT, 138)
setCombatParam(combat, COMBAT_PARAM_BLOCKSHIELD, false)
setCombatParam(combat, COMBAT_PARAM_BLOCKARMOR, false)
setCombatFormula(combat, COMBAT_FORMULA_LEVELMAGIC, -55, 1, -60, 1)

local combat1 = createCombatObject()
setCombatParam(combat1, COMBAT_PARAM_TYPE, COMBAT_FUUTONDAMAGE)		---balanço nivel 300
setCombatParam(combat1, COMBAT_PARAM_DISTANCEEFFECT, 138)

function onCastSpell(cid, var) 
if isSelado(cid) then return false end
addEvent(doCombat,100,cid, combat1, var)
addEvent(doCombat,200,cid, combat1, var)
addEvent(doCombat,300,cid, combat1, var)
return doCombat(cid, combat, var)
end
