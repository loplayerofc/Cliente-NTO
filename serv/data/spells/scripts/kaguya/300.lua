local combat = createCombatObject()
setCombatParam(combat, COMBAT_PARAM_TYPE, COMBAT_ENERGYDAMAGE)	---ataque nivel 300
setCombatParam(combat, COMBAT_PARAM_EFFECT, 0)
setCombatParam(combat, COMBAT_PARAM_BLOCKSHIELD, false)
setCombatParam(combat, COMBAT_PARAM_BLOCKARMOR, false)
setCombatFormula(combat, COMBAT_FORMULA_LEVELMAGIC, -60, 1, -62, 1)

function onCastSpell(cid, var) 
if isSelado(cid) then return false end
local t_Pos = getCreaturePosition(variantToNumber(var))
doSendMagicEffect({x=t_Pos.x+4, y=t_Pos.y+3, z=t_Pos.z}, 654)
doSendMagicEffect({x=t_Pos.x, y=t_Pos.y-3, z=t_Pos.z}, 632)
doSendMagicEffect({x=t_Pos.x, y=t_Pos.y+3, z=t_Pos.z}, 635)
doSendMagicEffect({x=t_Pos.x-3, y=t_Pos.y, z=t_Pos.z}, 649)
doSendMagicEffect({x=t_Pos.x+3, y=t_Pos.y, z=t_Pos.z}, 653)
return doCombat(cid, combat, var)
end
