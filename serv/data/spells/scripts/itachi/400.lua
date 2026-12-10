local combat = createCombatObject()
setCombatParam(combat, COMBAT_PARAM_TYPE, COMBAT_YINDAMAGE)		---ataque nivel 400
setCombatParam(combat, COMBAT_PARAM_BLOCKSHIELD, false)
setCombatParam(combat, COMBAT_PARAM_BLOCKARMOR, false)
setCombatFormula(combat, COMBAT_FORMULA_LEVELMAGIC, -80, 1, -83, 1)

local distance = createCombatObject()
setCombatParam(distance, COMBAT_PARAM_DISTANCEEFFECT, 153)

local function onCastSpell1(parameters)
    return isCreature(parameters.cid) and doCombat(parameters.cid, combat, parameters.var)
end

local function onDistance(parameters)
    return isCreature(parameters.cid) and doCombat(parameters.cid, distance, parameters.var)
end

function onCastSpell(cid, var) 
if isSelado(cid) then return false end
local target = variantToNumber(var)
local parameters = { cid = cid, var = var}
local c_Pos = getCreaturePosition(cid)
doSendMagicEffect({x = c_Pos.x+3, y = c_Pos.y, z = c_Pos.z}, 285)
addEvent(effect, 200, target, {2,1}, 286)
addEvent(onCastSpell1, 300, parameters)
return addEvent(onDistance, 100, parameters)
end

