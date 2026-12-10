local combat = createCombatObject()
setCombatParam(combat, COMBAT_PARAM_TYPE, CONDITION_YIN)		---ataque nivel 300
setCombatParam(combat, COMBAT_PARAM_BLOCKSHIELD, false)
setCombatParam(combat, COMBAT_PARAM_BLOCKARMOR, false)
setCombatFormula(combat, COMBAT_FORMULA_LEVELMAGIC, -28, 1, -31, 1)

arr = {
{1, 1, 1},
{1, 1, 1},
{1, 1, 1},
{1, 3, 1}
}

local area = createCombatArea(arr)
setCombatArea(combat, area)

local X = {
[0] = {{1, -1}, 785},
[1] = {{4, 1}, 783},
[2] = {{1, 4}, 786},
[3] = {{-1, 1}, 784}
}

local function onCastSpell1(parameters)
    return isCreature(parameters.cid) and doCombat(parameters.cid, combat, parameters.var)
end

function onCastSpell(cid, var) 
if isSelado(cid) then return false end
local parameters = { cid = cid, var = var}
local c_Pos = getCreaturePosition(cid)
local dir = getCreatureLookDirection(cid)
doSendMagicEffect({x=c_Pos.x+X[dir][1][1], y=c_Pos.y+X[dir][1][2], z=c_Pos.z}, X[dir][2])
addEvent(onCastSpell1,200, parameters)
return doCombat(cid, combat, var)
end