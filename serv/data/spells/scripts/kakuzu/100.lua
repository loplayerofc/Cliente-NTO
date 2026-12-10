local combat = createCombatObject()
setCombatParam(combat, COMBAT_PARAM_TYPE, COMBAT_RAITONDAMAGE)
setCombatParam(combat, COMBAT_PARAM_DISTANCEEFFECT, 28)
setCombatFormula(combat, COMBAT_FORMULA_LEVELMAGIC, -15, 1, -20, 1)		---ataque nivel 100

function onCastSpell(cid, var)
if isSelado(cid) then return false end
local t_Pos = getCreaturePosition(variantToNumber(var))
doSendMagicEffect({x=t_Pos.x+1, y=t_Pos.y+1, z=t_Pos.z}, 935)
return doCombat(cid, combat, var)
end
