local combat = createCombatObject()
setCombatParam(combat, COMBAT_PARAM_TYPE, COMBAT_RAITONDAMAGE)		---ataque nivel 300
setCombatParam(combat, COMBAT_PARAM_BLOCKSHIELD, false)
setCombatParam(combat, COMBAT_PARAM_BLOCKARMOR, false)
setCombatFormula(combat, COMBAT_FORMULA_LEVELMAGIC, -25, 1, -30, 1)

function onCastSpell(cid, var) 
if isSelado(cid) then return false end
local parameters = {cid = cid, var = var}
local t_Pos = getCreaturePosition(variantToNumber(var))
doSendMagicEffect(t_Pos, 132)
doSendMagicEffect({x=t_Pos.x+1, y=t_Pos.y, z=t_Pos.z}, 132)
doSendMagicEffect({x=t_Pos.x+2, y=t_Pos.y+2, z=t_Pos.z}, 283)
return doCombat(cid, combat, var)
end