local combat = createCombatObject()
setCombatParam(combat, COMBAT_PARAM_TYPE, COMBAT_DOTONDAMAGE)		---cura nivel 300
setCombatParam(combat, COMBAT_PARAM_BLOCKSHIELD, false)
setCombatParam(combat, COMBAT_PARAM_BLOCKARMOR, false)
setCombatFormula(combat, COMBAT_FORMULA_LEVELMAGIC, -55, 1, -60, 1)

local function onCastSpell1(parameters)
    return isCreature(parameters.cid) and doCombat(parameters.cid, combat, parameters.var)
end


function onCastSpell(cid, var) 
if isSelado(cid) then return false end
local t_Pos = getCreaturePosition(variantToNumber(var))
local parameters = { cid = cid, var = var}
doSendMagicEffect(t_Pos, 460)
doSendMagicEffect(t_Pos, 432)
doSendMagicEffect({x=t_Pos.x+1, y=t_Pos.y, z=t_Pos.z}, 432)
doSendMagicEffect({x=t_Pos.x-1, y=t_Pos.y, z=t_Pos.z}, 432)
doSendMagicEffect({x=t_Pos.x, y=t_Pos.y-1, z=t_Pos.z}, 432)
doSendMagicEffect({x=t_Pos.x, y=t_Pos.y+1, z=t_Pos.z}, 432)
addEvent(onCastSpell1, 100, parameters)
return true
end 
