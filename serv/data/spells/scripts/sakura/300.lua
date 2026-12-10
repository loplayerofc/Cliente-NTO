local combat = createCombatObject()
setCombatParam(combat, COMBAT_PARAM_TYPE, COMBAT_DOTONDAMAGE)			---cura nivel 300	
setCombatParam(combat, COMBAT_PARAM_EFFECT, 0)
setCombatParam(combat, COMBAT_PARAM_BLOCKSHIELD, false)
setCombatParam(combat, COMBAT_PARAM_BLOCKARMOR, false)
setCombatFormula(combat, COMBAT_FORMULA_LEVELMAGIC, -52, 1, -52, 1)

function onCastSpell(cid, var) 
if isSelado(cid) then return false end
local t_Pos = getCreaturePosition(variantToNumber(var))
doSendMagicEffect({x=t_Pos.x+1, y=t_Pos.y, z=t_Pos.z}, 1010)
doSendMagicEffect({x=t_Pos.x+2, y=t_Pos.y, z=t_Pos.z}, 51)
doSendMagicEffect({x=t_Pos.x+5, y=t_Pos.y, z=t_Pos.z}, 51)
return doCombat(cid, combat, var)
end
