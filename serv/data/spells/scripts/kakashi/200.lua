local combat1 = createCombatObject()
setCombatParam(combat1, COMBAT_PARAM_TYPE, COMBAT_PHYSICALDAMAGE)	---ataque nivel 200
setCombatParam(combat1, COMBAT_PARAM_EFFECT, 134)
setCombatParam(combat1, COMBAT_PARAM_BLOCKSHIELD, false)
setCombatParam(combat1, COMBAT_PARAM_BLOCKARMOR, false)
setCombatFormula(combat1, COMBAT_FORMULA_LEVELMAGIC, -25, 1, -30, 1)

local combat2 = createCombatObject()
setCombatParam(combat2, COMBAT_PARAM_TYPE, COMBAT_PHYSICALDAMAGE)
setCombatParam(combat2, COMBAT_PARAM_EFFECT, 134)

local arr1 = {
	{1, 1, 1},
	{1, 3, 1},
	{1, 1, 1},
}

local arr2 = {
	{1, 0},
	{0, 2},
}

local area1 = createCombatArea(arr1)
local area2 = createCombatArea(arr2)
setCombatArea(combat1, area1)
setCombatArea(combat2, area2)
 
local function onCastSpell1(parameters)
    return isCreature(parameters.cid) and doCombat(parameters.cid, combat1, parameters.var)
end
 
local function onCastSpell2(parameters)
    return isCreature(parameters.cid) and doCombat(parameters.cid, combat2, parameters.var)
end

function onCastSpell(cid, var) 
if isSelado(cid) then return false end
local c_Pos = getCreaturePosition(cid)
local parameters = { cid = cid, var = var}
doSendMagicEffect({x=c_Pos.x+2, y=c_Pos.y+1, z=c_Pos.z}, 138)
doSendMagicEffect({x=c_Pos.x, y=c_Pos.y+1, z=c_Pos.z}, 138)
doSendMagicEffect({x=c_Pos.x+1, y=c_Pos.y, z=c_Pos.z}, 138)
doSendMagicEffect({x=c_Pos.x+1, y=c_Pos.y+2, z=c_Pos.z}, 138)
addEvent(onCastSpell2, 200, parameters)
return addEvent(onCastSpell1, 100, parameters)
end 