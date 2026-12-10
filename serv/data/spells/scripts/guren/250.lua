local combat = createCombatObject()
setCombatParam(combat, COMBAT_PARAM_TYPE, COMBAT_SHOTONDAMAGE)		---ataque nivel 250
setCombatParam(combat, COMBAT_PARAM_EFFECT, 281)
setCombatParam(combat, COMBAT_PARAM_BLOCKSHIELD, false)
setCombatParam(combat, COMBAT_PARAM_BLOCKARMOR, false)
setCombatFormula(combat, COMBAT_FORMULA_LEVELMAGIC, -45, 1, -50, 1)

function onCastSpell(cid, var) 
if isSelado(cid) then return false end
return doCombat(cid, combat, var)
end
