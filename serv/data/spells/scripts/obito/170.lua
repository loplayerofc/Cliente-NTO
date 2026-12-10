local combat = createCombatObject()
setCombatParam(combat, COMBAT_PARAM_TYPE, COMBAT_FIREDAMAGE)		---defesa nivel 170
setCombatParam(combat, COMBAT_PARAM_EFFECT, 196)
setCombatParam(combat, COMBAT_PARAM_BLOCKSHIELD, false)
setCombatParam(combat, COMBAT_PARAM_BLOCKARMOR, false)
setCombatFormula(combat, COMBAT_FORMULA_LEVELMAGIC, -40, 1, -42, 1)

function onCastSpell(cid, var) 
if isSelado(cid) then return false end
return doCombat(cid, combat, var)
end
