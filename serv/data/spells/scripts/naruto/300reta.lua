local combat = createCombatObject()
setCombatParam(combat, COMBAT_PARAM_TYPE, COMBAT_FUUTONDAMAGE)
setCombatParam(combat, COMBAT_PARAM_BLOCKSHIELD, false)
setCombatParam(combat, COMBAT_PARAM_BLOCKARMOR, false)
setCombatFormula(combat, COMBAT_FORMULA_LEVELMAGIC, -35, 1, -39, 1)

arr = {
{1, 1, 1},
{1, 1, 1},
{1, 1, 1},
{1, 3, 1},
}

local area = createCombatArea(arr)
setCombatArea(combat, area)

local config = {
[0] = {x = 1, y = -1, eff = 782},
[1] = {x = 5, y = 1, eff = 779},
[2] = {x = 1, y = 5, eff = 781},
[3] = {x = -1, y = 1, eff = 780},
}

function onCastSpell(cid, var) 
if isSelado(cid) then return false end
local c_Pos = getCreaturePosition(cid)
local dir = getCreatureLookDirection(cid)
doSendMagicEffect({x = c_Pos.x+config[dir].x, y = c_Pos.y+config[dir].y, z = c_Pos.z}, config[dir].eff)
doCombat(cid, combat, var)
return true
end