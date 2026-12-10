local combat = createCombatObject()
setCombatParam(combat, COMBAT_PARAM_TYPE, COMBAT_BAKUTONDAMAGE)
setCombatParam(combat, COMBAT_PARAM_DISTANCEEFFECT, 28)
setCombatParam(combat, COMBAT_PARAM_EFFECT, 214)
setCombatFormula(combat, COMBAT_FORMULA_LEVELMAGIC, -40, 1, -42, 1)		---ataque nivel 170

function onCastSpell(cid, var)
if isSelado(cid) then return false end
return doCombat(cid, combat, var)
end
