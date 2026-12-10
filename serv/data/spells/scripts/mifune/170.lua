local combat = createCombatObject()
setCombatParam(combat, COMBAT_PARAM_TYPE, COMBAT_KENDAMAGE)		---defesa nivel 170
setCombatParam(combat, COMBAT_PARAM_BLOCKSHIELD, false)
setCombatParam(combat, COMBAT_PARAM_BLOCKARMOR, false)
setCombatFormula(combat, COMBAT_FORMULA_LEVELMAGIC, -40, 1, -42, 1)

function onCastSpell(cid, var) 
if isSelado(cid) then return false end
local t_Pos = getCreaturePosition(variantToNumber(var))
doSendMagicEffect({x=t_Pos.x+1, y=t_Pos.y+1, z=t_Pos.z}, 735)
doSendMagicEffect({x=t_Pos.x, y=t_Pos.y+2, z=t_Pos.z}, 735)
doSendMagicEffect({x=t_Pos.x+2, y=t_Pos.y, z=t_Pos.z}, 735)
doSendMagicEffect({x=t_Pos.x+1, y=t_Pos.y+1, z=t_Pos.z}, 1151)
doSendMagicEffect({x=t_Pos.x+2, y=t_Pos.y+2, z=t_Pos.z}, 1151)
doSendMagicEffect({x=t_Pos.x, y=t_Pos.y, z=t_Pos.z}, 1151)
return doCombat(cid, combat, var)
end
