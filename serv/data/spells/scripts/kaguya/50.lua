local combat = createCombatObject()
setCombatParam(combat, COMBAT_PARAM_TYPE, COMBAT_PHYSICALDAMAGE)	---ataque nivel 50
setCombatParam(combat, COMBAT_PARAM_EFFECT, 810)
setCombatParam(combat, COMBAT_PARAM_BLOCKSHIELD, false)
setCombatParam(combat, COMBAT_PARAM_BLOCKARMOR, false)
setCombatFormula(combat, COMBAT_FORMULA_LEVELMAGIC, -12, 1, -15, 1)

function onCastSpell(cid, var) 
if isSelado(cid) then return false end
return doCombat(cid, combat, var)
end
