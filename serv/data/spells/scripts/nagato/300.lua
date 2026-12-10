local combat = createCombatObject()
setCombatParam(combat, COMBAT_PARAM_TYPE, COMBAT_LIFEDRAIN)	---ataque nivel 200
setCombatParam(combat, COMBAT_PARAM_BLOCKSHIELD, false)
setCombatParam(combat, COMBAT_PARAM_BLOCKARMOR, false)
setCombatFormula(combat, COMBAT_FORMULA_LEVELMAGIC, -50, 1, -55, 1)

function onCastSpell(cid, var) 
if isSelado(cid) then return false end
local target = variantToNumber(var)
local t_Pos = getCreaturePosition(target)
doSendMagicEffect(getCreaturePosition(cid), 270)
doSendMagicEffect({x=t_Pos.x+2, y=t_Pos.y-1, z=t_Pos.z}, 263)
doSendMagicEffect(t_Pos, 843)
if isPlayer(target) then doCreatureAddHealth(cid, getCreatureHealth(target) / 100 * 1) end
return doCombat(cid, combat, var)
end
