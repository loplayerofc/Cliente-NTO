local combat = createCombatObject()
setCombatParam(combat, COMBAT_PARAM_TYPE, COMBAT_SUNADAMAGE)		---defesa nivel 300
setCombatParam(combat, COMBAT_PARAM_BLOCKSHIELD, false)
setCombatParam(combat, COMBAT_PARAM_BLOCKARMOR, false)
setCombatFormula(combat, COMBAT_FORMULA_LEVELMAGIC, -55, 1, -60, 1)

local arr = {
{1},
{1},
{1},
{3},
}

local area = createCombatArea(arr)
setCombatArea(combat, area)

local X = {
[0] = {{0, -1}, 932},
[1] = {{3, 0}, 933},
[2] = {{0, 3}, 934},
[3] = {{1, 0}, 931}
}

function onCastSpell(cid, var) 
if isSelado(cid) then return false end
local c_Pos = getCreaturePosition(cid)
local dir = getCreatureLookDirection(cid)
doSendMagicEffect({x=c_Pos.x+X[dir][1][1], y=c_Pos.y+X[dir][1][2], z=c_Pos.z}, X[dir][2])
return doCombat(cid, combat, var)
end