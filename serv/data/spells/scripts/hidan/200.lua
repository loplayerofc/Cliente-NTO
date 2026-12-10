local combat = createCombatObject()
setCombatParam(combat, COMBAT_PARAM_TYPE, COMBAT_DEATHDAMAGE)	---defesa nivel 200
setCombatParam(combat, COMBAT_PARAM_BLOCKSHIELD, false)
setCombatParam(combat, COMBAT_PARAM_BLOCKARMOR, false)
setCombatParam(combat, COMBAT_PARAM_EFFECT, 314)
setCombatFormula(combat, COMBAT_FORMULA_LEVELMAGIC, -27, 1, -30, 1)

function onCastSpell(cid, var) 
if isSelado(cid) then return false end
return doCombat(cid, combat, var)
end