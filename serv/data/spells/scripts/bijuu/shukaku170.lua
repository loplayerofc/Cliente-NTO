local combat2 = createCombatObject()
setCombatParam(combat2, COMBAT_PARAM_TYPE, COMBAT_PHYSICALDAMAGE)
setCombatParam(combat2, COMBAT_PARAM_DISTANCEEFFECT, 148)
setCombatParam(combat2, COMBAT_PARAM_BLOCKSHIELD, false)
setCombatParam(combat2, COMBAT_PARAM_BLOCKARMOR, false)
setCombatFormula(combat2, COMBAT_FORMULA_LEVELMAGIC, -40, 1, -42, 1)

local function onCastSpell2(parameters)
    return isCreature(parameters.cid) and doCombat(parameters.cid, combat2, parameters.var)
end
 
function onCastSpell(cid, var) 
if isSelado(cid) then return false end
if getPlayerStorageValue(cid, 10215) < 1 then
doPlayerSendCancel(cid, "Voce precisa estar no Modo Bijuu para usar esta spell.")
return false
end

local t_Pos = getCreaturePosition(variantToNumber(var))
local parameters = { cid = cid, var = var}
addEvent(doSendMagicEffect, 200, {x=t_Pos.x+3, y=t_Pos.y, z=t_Pos.z}, 26)
addEvent(doSendMagicEffect, 300, {x=t_Pos.x+1, y=t_Pos.y, z=t_Pos.z}, 181)
addEvent(doSendMagicEffect, 300, {x=t_Pos.x, y=t_Pos.y, z=t_Pos.z}, 194)
addEvent(doSendMagicEffect, 400, {x=t_Pos.x, y=t_Pos.y-1, z=t_Pos.z}, 194)
addEvent(doSendMagicEffect, 500, {x=t_Pos.x, y=t_Pos.y-2, z=t_Pos.z}, 194)
addEvent(doSendMagicEffect, 600, {x=t_Pos.x, y=t_Pos.y-3, z=t_Pos.z}, 194)
addEvent(doSendMagicEffect, 600, {x=t_Pos.x+1, y=t_Pos.y-3, z=t_Pos.z}, 194)
addEvent(doSendMagicEffect, 500, {x=t_Pos.x+1, y=t_Pos.y-2, z=t_Pos.z}, 194)
addEvent(doSendMagicEffect, 400, {x=t_Pos.x+1, y=t_Pos.y-1, z=t_Pos.z}, 194)
addEvent(doSendMagicEffect, 300, {x=t_Pos.x+1, y=t_Pos.y, z=t_Pos.z}, 194)
addEvent(doSendMagicEffect, 300, {x=t_Pos.x+2, y=t_Pos.y+1, z=t_Pos.z}, 283)
addEvent(doSendMagicEffect, 500, {x=t_Pos.x+2, y=t_Pos.y-1, z=t_Pos.z}, 283)
addEvent(doSendMagicEffect, 500, {x=t_Pos.x+1, y=t_Pos.y+1, z=t_Pos.z}, 52)
addEvent(doSendMagicEffect, 300, {x=t_Pos.x-1, y=t_Pos.y, z=t_Pos.z}, 194)
addEvent(doSendMagicEffect, 400,  {x=t_Pos.x-1, y=t_Pos.y-1, z=t_Pos.z}, 194)
addEvent(doSendMagicEffect, 500, {x=t_Pos.x-1, y=t_Pos.y-2, z=t_Pos.z}, 194)
addEvent(doSendMagicEffect, 600, {x=t_Pos.x-1, y=t_Pos.y-3, z=t_Pos.z}, 194)
addEvent(doSendMagicEffect, 600, {x=t_Pos.x+2, y=t_Pos.y-3, z=t_Pos.z}, 194)
addEvent(doSendMagicEffect, 500, {x=t_Pos.x+2, y=t_Pos.y-2, z=t_Pos.z}, 194)
addEvent(doSendMagicEffect, 400, {x=t_Pos.x+2, y=t_Pos.y-1, z=t_Pos.z}, 194)
addEvent(doSendMagicEffect, 300, {x=t_Pos.x+2, y=t_Pos.y, z=t_Pos.z}, 194)
addEvent(doSendMagicEffect, 500, {x=t_Pos.x+2, y=t_Pos.y, z=t_Pos.z}, 52)
addEvent(doSendMagicEffect, 500, {x=t_Pos.x+1, y=t_Pos.y, z=t_Pos.z}, 52)
addEvent(doSendMagicEffect, 500, {x=t_Pos.x, y=t_Pos.y+1, z=t_Pos.z}, 52)
addEvent(doSendMagicEffect, 500, {x=t_Pos.x-1, y=t_Pos.y+1, z=t_Pos.z}, 52)
addEvent(doSendMagicEffect, 500, {x=t_Pos.x-1, y=t_Pos.y, z=t_Pos.z}, 52)
addEvent(doSendMagicEffect, 500, {x=t_Pos.x-1, y=t_Pos.y-1, z=t_Pos.z}, 52)
addEvent(doSendMagicEffect, 500, {x=t_Pos.x, y=t_Pos.y-1, z=t_Pos.z}, 52)
addEvent(doSendMagicEffect, 500, {x=t_Pos.x+1, y=t_Pos.y-1, z=t_Pos.z}, 52)
addEvent(doSendMagicEffect, 500, {x=t_Pos.x+2, y=t_Pos.y-1, z=t_Pos.z}, 52)
addEvent(doSendMagicEffect, 500, {x=t_Pos.x-2, y=t_Pos.y-1, z=t_Pos.z}, 52)
addEvent(doSendMagicEffect, 500, {x=t_Pos.x-2, y=t_Pos.y, z=t_Pos.z}, 52)
addEvent(doSendMagicEffect, 500, {x=t_Pos.x-1, y=t_Pos.y-1, z=t_Pos.z}, 52)
addEvent(doSendMagicEffect, 500, {x=t_Pos.x, y=t_Pos.y-1, z=t_Pos.z}, 52)
addEvent(onCastSpell2, 100, parameters)
return true
end 