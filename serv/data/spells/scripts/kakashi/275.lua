local combat1 = createCombatObject()
setCombatParam(combat1, COMBAT_PARAM_TYPE, COMBAT_PHYSICALDAMAGE)
setCombatParam(combat1, COMBAT_PARAM_EFFECT, 134)
setCombatParam(combat1, COMBAT_PARAM_BLOCKSHIELD, false)
setCombatParam(combat1, COMBAT_PARAM_BLOCKARMOR, false)
setCombatFormula(combat1, COMBAT_FORMULA_LEVELMAGIC, -56, 1, -61, 1)

local arr1 = {
{1},
{1},
{1},
{1},
{1},
{3}
}

local area1 = createCombatArea(arr1)
setCombatArea(combat1, area1)

function onCastSpell(cid, var) 
if isSelado(cid) then return false end


local p = getCreaturePosition(cid)
local x = {
[0] = {x=p.x+1, y=p.y-1, z=p.z},
[1] = {x=p.x+7, y=p.y+1, z=p.z},
[2] = {x=p.x+1, y=p.y+7, z=p.z},
[3] = {x=p.x-1, y=p.y+1, z=p.z}
}
local y = {
[0] = 172,
[1] = 170,
[2] = 173,
[3] = 171
}
pos = x[getCreatureLookDirection(cid)]
eff = y[getCreatureLookDirection(cid)]
doSendMagicEffect(pos, eff)
doCreatureSay(cid, "Suiton Karyuu", TALKTYPE_MONSTER)

doCombat(cid, combat1, var)
return true
end