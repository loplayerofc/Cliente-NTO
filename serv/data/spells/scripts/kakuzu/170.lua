local combat = createCombatObject()
setCombatParam(combat, COMBAT_PARAM_TYPE, COMBAT_RAITONDAMAGE)
setCombatFormula(combat, COMBAT_FORMULA_LEVELMAGIC, -35, 1, -40, 1)		---ataque nivel 170

function onCastSpell(cid, var)
if isSelado(cid) then return false end
local t_Pos = getCreaturePosition(variantToNumber(var))
doSendMagicEffect({x=t_Pos.x+3, y=t_Pos.y+2, z=t_Pos.z}, 1004)
return doCombat(cid, combat, var)
end
