local combat = createCombatObject()
setCombatParam(combat, COMBAT_PARAM_TYPE, COMBAT_FUUTONDAMAGE)		---defesa nivel 50
setCombatParam(combat, COMBAT_PARAM_EFFECT, 134)
setCombatParam(combat, COMBAT_PARAM_BLOCKSHIELD, false)
setCombatParam(combat, COMBAT_PARAM_BLOCKARMOR, false)
setCombatFormula(combat, COMBAT_FORMULA_LEVELMAGIC, -10, 1, -15, 1)

function onCastSpell(cid, var) 
if isSelado(cid) then return false end
doSendMagicEffect(getCreaturePosition(variantToNumber(var)), 456)
return doCombat(cid, combat, var)
end
