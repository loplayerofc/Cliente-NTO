local combat = createCombatObject()
setCombatParam(combat, COMBAT_PARAM_TYPE, COMBAT_TAIJUTSUDAMAGE)
setCombatParam(combat, COMBAT_PARAM_BLOCKSHIELD, false)
setCombatParam(combat, COMBAT_PARAM_BLOCKARMOR, false)
setCombatFormula(combat, COMBAT_FORMULA_LEVELMAGIC, -22.5, 1, -25, 1)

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

local function sendEffect(cid)
local c_Pos = getCreaturePosition(cid)
doSendMagicEffect({x=c_Pos.x+2, y=c_Pos.y, z=c_Pos.z}, 100)
doSendMagicEffect({x=c_Pos.x+2, y=c_Pos.y+2, z=c_Pos.z}, 101)
doSendMagicEffect({x=c_Pos.x+2, y=c_Pos.y+2, z=c_Pos.z}, 102)
doSendMagicEffect({x=c_Pos.x, y=c_Pos.y+2, z=c_Pos.z}, 103)
return true
end

local function onCastSpell1(parameters)
    return isCreature(parameters.cid) and sendEffect(parameters.cid) and doCombat(parameters.cid, combat, parameters.var)
end
 
 
function onCastSpell(cid, var) 
if isSelado(cid) then return false end
local parameters = { cid = cid, var = var}
addEvent(onCastSpell1, 100, parameters)
addEvent(onCastSpell1, 300, parameters)
return true
end 