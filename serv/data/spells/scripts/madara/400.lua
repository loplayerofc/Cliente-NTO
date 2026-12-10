local combat = createCombatObject()
setCombatParam(combat, COMBAT_PARAM_TYPE, COMBAT_PHYSICALDAMAGE)
setCombatParam(combat, COMBAT_PARAM_BLOCKSHIELD, false)
setCombatParam(combat, COMBAT_PARAM_BLOCKARMOR, false)
setCombatFormula(combat, COMBAT_FORMULA_LEVELMAGIC, -80, 1, -82, 1)

local function onCastSpell2(parameters)
    return isCreature(parameters.cid) and doCombat(parameters.cid, combat, parameters.var)
end
 
function onCastSpell(cid, var) 
if isSelado(cid) then return false end
local target = variantToNumber(var)
local c_Pos = getCreaturePosition(cid)
local parameters = { cid = cid, var = var}
effect(target, {3, 0}, 616)
addEvent(effect, 300, target, {0, 1}, 95)
addEvent(effect, 300, target, {0, -1}, 95)
addEvent(effect, 300, target, {2, -1}, 95)
addEvent(effect, 300, target, {2, 1}, 95)
addEvent(effect, 300, target, {1, 0}, 95)
addEvent(effect, 300, target, {4, 0}, 51)
addEvent(onCastSpell2, 200, parameters)
doSendMagicEffect({x=c_Pos.x+3,y=c_Pos.y,z=c_Pos.z}, 501)
return true
end 