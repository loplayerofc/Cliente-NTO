local combat = createCombatObject()
setCombatParam(combat, COMBAT_PARAM_TYPE, COMBAT_FUUTONDAMAGE)		---cura nivel 300
setCombatParam(combat, COMBAT_PARAM_BLOCKSHIELD, false)
setCombatParam(combat, COMBAT_PARAM_BLOCKARMOR, false)
setCombatFormula(combat, COMBAT_FORMULA_LEVELMAGIC, -20, 1, -21, 1)
 
local function onDamage(parameters)
    return isCreature(parameters.cid) and doCombat(parameters.cid, combat, parameters.var)
end

function onCastSpell(cid, var) 
if isSelado(cid) then return false end
local t_Pos = getCreaturePosition(variantToNumber(var))
doSendMagicEffect({x=t_Pos.x+2, y=t_Pos.y+1, z=t_Pos.z}, 439)
addEvent(doSendMagicEffect, 200, {x=t_Pos.x+1, y=t_Pos.y+2, z=t_Pos.z}, 439)
addEvent(doSendMagicEffect, 400, t_Pos, 439)
addEvent(doSendMagicEffect, 600, {x=t_Pos.x+1, y=t_Pos.y, z=t_Pos.z}, 439)
addEvent(doSendMagicEffect, 800, {x=t_Pos.x, y=t_Pos.y+1, z=t_Pos.z}, 439)
addEvent(doSendMagicEffect, 1000, t_Pos, 439)
addEvent(onDamage, 100, parameters)
addEvent(onDamage, 500, parameters)
addEvent(onDamage, 1000, parameters)
return true
end