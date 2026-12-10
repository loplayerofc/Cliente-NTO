local combat1 = createCombatObject()
setCombatParam(combat1, COMBAT_PARAM_TYPE, COMBAT_DEATHDAMAGE)	---defesa nivel 350
setCombatParam(combat1, COMBAT_PARAM_BLOCKSHIELD, false)
setCombatParam(combat1, COMBAT_PARAM_BLOCKARMOR, false)
setCombatFormula(combat1, COMBAT_FORMULA_LEVELMAGIC, -65, 1, -70, 1)

arr1 = {
	{1, 1, 1, 1, 1},
	{1, 1, 1, 1, 1},
	{1, 1, 3, 1, 1},
	{1, 1, 1, 1, 1},
	{1, 1, 1, 1, 1}
}

local area1 = createCombatArea(arr1)
setCombatArea(combat1, area1)
 
local function onCastSpell1(parameters)
    return isCreature(parameters.cid) and doCombat(parameters.cid, combat1, parameters.var)
end
 

local function Explosion(cid)
if isCreature(cid) then
local c_Pos = getCreaturePosition(cid)
doSendMagicEffect({x=c_Pos.x+1, y=c_Pos.y, z=c_Pos.z}, 536)
doSendMagicEffect({x=c_Pos.x-1, y=c_Pos.y, z=c_Pos.z}, 536)
doSendMagicEffect({x=c_Pos.x, y=c_Pos.y+1, z=c_Pos.z}, 536)
doSendMagicEffect({x=c_Pos.x, y=c_Pos.y-1, z=c_Pos.z}, 536)
doSendMagicEffect({x=c_Pos.x+1, y=c_Pos.y+1, z=c_Pos.z}, 536)
doSendMagicEffect({x=c_Pos.x-1, y=c_Pos.y-1, z=c_Pos.z}, 536)
doSendMagicEffect({x=c_Pos.x+1, y=c_Pos.y-1, z=c_Pos.z}, 536)
doSendMagicEffect({x=c_Pos.x-1, y=c_Pos.y+1, z=c_Pos.z}, 536)
end
return true
end

local function Espada(cid)
local c_Pos = getCreaturePosition(cid)
doSendMagicEffect({x=c_Pos.x+1, y=c_Pos.y, z=c_Pos.z}, 315)
doSendMagicEffect({x=c_Pos.x-1, y=c_Pos.y, z=c_Pos.z}, 315)
doSendMagicEffect({x=c_Pos.x, y=c_Pos.y+1, z=c_Pos.z}, 315)
doSendMagicEffect({x=c_Pos.x, y=c_Pos.y-1, z=c_Pos.z}, 315)
doSendMagicEffect({x=c_Pos.x+1, y=c_Pos.y+1, z=c_Pos.z}, 315)
doSendMagicEffect({x=c_Pos.x-1, y=c_Pos.y-1, z=c_Pos.z}, 315)
doSendMagicEffect({x=c_Pos.x+1, y=c_Pos.y-1, z=c_Pos.z}, 315)
doSendMagicEffect({x=c_Pos.x-1, y=c_Pos.y+1, z=c_Pos.z}, 315)
return true
end
 
function onCastSpell(cid, var) 
if isSelado(cid) then return false end
local parameters = { cid = cid, var = var}
Espada(cid)
addEvent(Explosion, 300, cid)
addEvent(onCastSpell1, 200, parameters)
return true
end 