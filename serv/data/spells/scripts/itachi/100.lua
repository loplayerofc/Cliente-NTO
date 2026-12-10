local combat1 = createCombatObject()
setCombatParam(combat1, COMBAT_PARAM_TYPE, COMBAT_KATONDAMAGE)
setCombatParam(combat1, COMBAT_PARAM_BLOCKSHIELD, false)
setCombatParam(combat1, COMBAT_PARAM_BLOCKARMOR, false)
setCombatParam(combat1, COMBAT_PARAM_DISTANCEEFFECT, 0)
setCombatFormula(combat1, COMBAT_FORMULA_LEVELMAGIC, -7.5, 1, -10, 1)



arr1 = {
	{0, 0, 0, 0, 0, 0, 0},
	{0, 1, 1, 1, 1, 1, 0},
	{0, 1, 1, 1, 1, 1, 0},
	{0, 1, 1, 3, 1, 1, 0},
	{0, 1, 1, 1, 1, 1, 0},
	{0, 1, 1, 1, 1, 1, 0},
	{0, 0, 0, 0, 0, 0, 0}
}


local area1 = createCombatArea(arr1)
setCombatArea(combat1, area1)
 
local function onCastSpell1(parameters)
    return isCreature(parameters.cid) and doCombat(parameters.cid, combat1, parameters.var)
end
 
function onCastSpell(cid, var) 
if isSelado(cid) then return false end
local tPos = getCreaturePosition(variantToNumber(var))
local parameters = { cid = cid, var = var}
doSendMagicEffect({x=tPos.x+1, y=tPos.y-2, z=tPos.z}, 104)
doSendMagicEffect({x=tPos.x+2, y=tPos.y-2, z=tPos.z}, 105)
doSendMagicEffect({x=tPos.x+1, y=tPos.y-1, z=tPos.z}, 104)
doSendMagicEffect({x=tPos.x+2, y=tPos.y-1, z=tPos.z}, 105)
doSendMagicEffect({x=tPos.x+1, y=tPos.y+2, z=tPos.z}, 104)
doSendMagicEffect({x=tPos.x+2, y=tPos.y+1, z=tPos.z}, 105)
doSendMagicEffect({x=tPos.x+1, y=tPos.y+1, z=tPos.z}, 104)
doSendMagicEffect({x=tPos.x+2, y=tPos.y+2, z=tPos.z}, 105)
doSendMagicEffect({x=tPos.x-2, y=tPos.y+2, z=tPos.z}, 107)
doSendMagicEffect({x=tPos.x-2, y=tPos.y+1, z=tPos.z}, 106)
doSendMagicEffect({x=tPos.x-1, y=tPos.y+2, z=tPos.z}, 107)
doSendMagicEffect({x=tPos.x-1, y=tPos.y+1, z=tPos.z}, 106)
doSendMagicEffect({x=tPos.x+2, y=tPos.y+2, z=tPos.z}, 107)
doSendMagicEffect({x=tPos.x+2, y=tPos.y+1, z=tPos.z}, 106)
doSendMagicEffect({x=tPos.x+1, y=tPos.y+2, z=tPos.z}, 107)
doSendMagicEffect({x=tPos.x+1, y=tPos.y+1, z=tPos.z}, 106)
addEvent(onCastSpell1, 100, parameters)
addEvent(onCastSpell1, 200, parameters)
return true
end 