local combat = createCombatObject()
setCombatParam(combat, COMBAT_PARAM_TYPE, COMBAT_YINDAMAGE)	---ataque nivel 200
setCombatParam(combat, COMBAT_PARAM_BLOCKSHIELD, false)
setCombatParam(combat, COMBAT_PARAM_BLOCKARMOR, false)
setCombatFormula(combat, COMBAT_FORMULA_LEVELMAGIC, -30, 1, -32, 1)

local function onCastSpell1(parameters)
    return isCreature(parameters.cid) and doCombat(parameters.cid, combat, parameters.var)
end
 
function onCastSpell(cid, var) 
if isSelado(cid) then return false end
local parameters = { cid = cid, var = var}
local target = variantToNumber(var)
local c_Pos = getCreaturePosition(cid)
doSendMagicEffect({x = c_Pos.x+3, y = c_Pos.y+1, z = c_Pos.z}, 972)
addEvent(effect, 200, target, {1,3}, 814)
return addEvent(onCastSpell1, 400, parameters)
end
