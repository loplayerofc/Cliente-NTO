local combat = createCombatObject()
setCombatParam(combat, COMBAT_PARAM_TYPE, COMBAT_PHYSICALDAMAGE)		---balanço nivel 50
setCombatParam(combat, COMBAT_PARAM_BLOCKSHIELD, false)
setCombatParam(combat, COMBAT_PARAM_BLOCKARMOR, false)
setCombatFormula(combat, COMBAT_FORMULA_LEVELMAGIC, -8, 1, -9, 1)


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
setCombatArea(combat, area1)
 
local function onCastSpell1(parameters)
return isCreature(parameters.cid) and doCombat(parameters.cid, combat, parameters.var)
end

function onCastSpell(cid, var) 
if isSelado(cid) then return false end
local c_Pos = getCreaturePosition(cid)
local parameters = { cid = cid, var = var}
doSendMagicEffect({x=c_Pos.x+3, y=c_Pos.y-1, z=c_Pos.z}, 170)
doSendMagicEffect({x=c_Pos.x+2, y=c_Pos.y-1, z=c_Pos.z}, 171)
doSendMagicEffect({x=c_Pos.x+3, y=c_Pos.y, z=c_Pos.z}, 170)
doSendMagicEffect({x=c_Pos.x+2, y=c_Pos.y, z=c_Pos.z}, 171)
doSendMagicEffect({x=c_Pos.x+3, y=c_Pos.y+2, z=c_Pos.z}, 170)
doSendMagicEffect({x=c_Pos.x+2, y=c_Pos.y+2, z=c_Pos.z}, 171)
doSendMagicEffect({x=c_Pos.x+3, y=c_Pos.y+3, z=c_Pos.z}, 170)
doSendMagicEffect({x=c_Pos.x+2, y=c_Pos.y+3, z=c_Pos.z}, 171)
doSendMagicEffect({x=c_Pos.x-2, y=c_Pos.y+3, z=c_Pos.z}, 173)
doSendMagicEffect({x=c_Pos.x-2, y=c_Pos.y+2, z=c_Pos.z}, 172)
doSendMagicEffect({x=c_Pos.x-1, y=c_Pos.y+3, z=c_Pos.z}, 173)
doSendMagicEffect({x=c_Pos.x-1, y=c_Pos.y+2, z=c_Pos.z}, 172)
doSendMagicEffect({x=c_Pos.x+2, y=c_Pos.y+3, z=c_Pos.z}, 173)
doSendMagicEffect({x=c_Pos.x+2, y=c_Pos.y+2, z=c_Pos.z}, 172)
doSendMagicEffect({x=c_Pos.x+3, y=c_Pos.y+3, z=c_Pos.z}, 173)
doSendMagicEffect({x=c_Pos.x+3, y=c_Pos.y+2, z=c_Pos.z}, 172)
doSendMagicEffect({x=c_Pos.x, y=c_Pos.y+3, z=c_Pos.z}, 173)
doSendMagicEffect({x=c_Pos.x, y=c_Pos.y+2, z=c_Pos.z}, 172)
doSendMagicEffect({x=c_Pos.x+4, y=c_Pos.y+2, z=c_Pos.z}, 172)
doSendMagicEffect({x=c_Pos.x+4, y=c_Pos.y+3, z=c_Pos.z}, 173)
addEvent(onCastSpell1, 100, parameters)
addEvent(onCastSpell1, 200, parameters)
return true
end 