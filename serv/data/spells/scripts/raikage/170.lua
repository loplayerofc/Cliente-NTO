local combat = createCombatObject()
setCombatParam(combat, COMBAT_PARAM_TYPE, COMBAT_RAITONDAMAGE)
setCombatParam(combat, COMBAT_PARAM_BLOCKSHIELD, false)
setCombatParam(combat, COMBAT_PARAM_BLOCKARMOR, false)
setCombatFormula(combat, COMBAT_FORMULA_LEVELMAGIC, -40, 1, -40, 1)

local arr = {
{1, 1, 1},
{1, 1, 1},
{0, 3, 0},
}

local area = createCombatArea(arr)
setCombatArea(combat, area)

local X = {
[0] = {{1, -1}, 292},
[1] = {{2, 1}, 290},
[2] = {{1, 2}, 293},
[3] = {{-1, 1}, 291}
}

function onCastSpell(cid, var) 
if isSelado(cid) then return false end
local c_Pos = getCreaturePosition(cid)
local dir = getCreatureLookDirection(cid)
doSendMagicEffect({x=c_Pos.x+X[dir][1][1], y=c_Pos.y+X[dir][1][2], z=c_Pos.z}, X[dir][2])
return doCombat(cid, combat, var)
end