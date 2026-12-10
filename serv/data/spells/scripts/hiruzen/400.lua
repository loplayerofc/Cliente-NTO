local combat = createCombatObject()
setCombatParam(combat, COMBAT_PARAM_TYPE, COMBAT_PHYSICALDAMAGE)		---ataque nivel 400
setCombatParam(combat, COMBAT_PARAM_EFFECT, 0)
setCombatParam(combat, COMBAT_PARAM_BLOCKSHIELD, false)
setCombatParam(combat, COMBAT_PARAM_BLOCKARMOR, false)
setCombatFormula(combat, COMBAT_FORMULA_LEVELMAGIC, -16, 1, -18, 1)

local function dist_effect(cid, combat, var, adjust, eff)
local target = variantToNumber(var)
if isCreature(cid) and isCreature(target) then
local t_Pos = getCreaturePosition(target)
doSendDistanceShoot({x=t_Pos.x+adjust[1], y=t_Pos.y+adjust[2], z=t_Pos.z}, t_Pos,eff)
return doCombat(cid, combat, var)
end
end


function onCastSpell(cid, var)
if isSelado(cid) then return false end
local target = variantToNumber(var)
effect(target, {-1,0}, 667)
effect(target, {3,0}, 667)

dist_effect(cid, combat, var, {-2,-1}, 107)
addEvent(dist_effect , 100 , cid, combat, var, {2,-1}, 107)
addEvent(dist_effect , 200 , cid, combat, var, {-2,-1}, 107)
addEvent(dist_effect , 200 , cid, combat, var, {2,-1}, 107)
addEvent(dist_effect , 300 , cid, combat, var, {-2,-1}, 107)
addEvent(dist_effect , 300 , cid, combat, var, {2,-1}, 107)
return true
end
