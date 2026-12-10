local combat = createCombatObject()
setCombatParam(combat, COMBAT_PARAM_TYPE, COMBAT_BAKUTONDAMAGE)	---defesa nivel 200
setCombatParam(combat, COMBAT_PARAM_DISTANCEEFFECT, 0)
setCombatParam(combat, COMBAT_PARAM_BLOCKSHIELD, false)
setCombatParam(combat, COMBAT_PARAM_BLOCKARMOR, false)
setCombatFormula(combat, COMBAT_FORMULA_LEVELMAGIC, -25, 1, -30, 1)


function onCastSpell(cid, var) 
if isSelado(cid) then return false end
local t_Pos = getCreaturePosition(variantToNumber(var))
doSendMagicEffect({x=t_Pos.x+1, y=t_Pos.y+1, z=t_Pos.z}, 629)
return doCombat(cid, combat, var)
end