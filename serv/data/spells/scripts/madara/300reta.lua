local combat = createCombatObject()
setCombatParam(combat, COMBAT_PARAM_TYPE, COMBAT_PHYSICALDAMAGE)		---ataque nivel 300
setCombatParam(combat, COMBAT_PARAM_BLOCKSHIELD, false)
setCombatParam(combat, COMBAT_PARAM_BLOCKARMOR, false)
setCombatFormula(combat, COMBAT_FORMULA_LEVELMAGIC, -62, 1, -64, 1)

local arr = {
{1, 1, 1},
{1, 1, 1},
{1, 1, 1},
{1, 1, 1},
{1, 1, 1},
{1, 3, 1},
}

local area = createCombatArea(arr)
setCombatArea(combat, area)

local X = {
[0] = {{3, -1}, 411},
[1] = {{8, 0}, 408},
[2] = {{3, 7}, 410},
[3] = {{-1, 0}, 409}
}

function onCastSpell(cid, var) 
if isSelado(cid) then return false end
local c_Pos = getCreaturePosition(cid)
local dir = getCreatureLookDirection(cid)
doSendMagicEffect({x=c_Pos.x+X[dir][1][1], y=c_Pos.y+X[dir][1][2], z=c_Pos.z}, X[dir][2])
return doCombat(cid, combat, var)
end