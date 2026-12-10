local combat = createCombatObject()
setCombatParam(combat, COMBAT_PARAM_TYPE, COMBAT_ENTONDAMAGE)		---ataque nivel 400
setCombatParam(combat, COMBAT_PARAM_DISTANCEEFFECT, 83)
setCombatParam(combat, COMBAT_PARAM_BLOCKSHIELD, false)
setCombatParam(combat, COMBAT_PARAM_BLOCKARMOR, false)
setCombatFormula(combat, COMBAT_FORMULA_LEVELMAGIC, -75, 1, -80, 1)

function onCastSpell(cid, var) 
if isSelado(cid) then return false end
local t_Pos = getCreaturePosition(variantToNumber(var))
local c_Pos = getCreaturePosition(cid)
doSendMagicEffect({x=t_Pos.x+1, y=t_Pos.y+1, z=t_Pos.z}, 174)
doSendMagicEffect({x=c_Pos.x+3, y=c_Pos.y, z=c_Pos.z}, 366)
addEvent(doCombat, 200, cid, combat, var)
return true
end