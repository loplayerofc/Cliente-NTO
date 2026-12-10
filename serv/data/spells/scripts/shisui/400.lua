local combat = createCombatObject()
setCombatParam(combat, COMBAT_PARAM_TYPE, COMBAT_ENTONDAMAGE)
setCombatParam(combat, COMBAT_PARAM_DISTANCEEFFECT, 105)
setCombatParam(combat, COMBAT_PARAM_BLOCKSHIELD, false)
setCombatParam(combat, COMBAT_PARAM_BLOCKARMOR, false)
setCombatFormula(combat, COMBAT_FORMULA_LEVELMAGIC, -50, 1, -52, 1)

local function onCastSpell1(parameters)
    return isCreature(parameters.cid) and doCombat(parameters.cid, combat, parameters.var)
end

function onCastSpell(cid, var) 
if isSelado(cid) then return false end
local c_Pos = getCreaturePosition(cid)
local parameters = { cid = cid, var = var}
doSendMagicEffect({x=c_Pos.x+2, y=c_Pos.y+1, z=c_Pos.z}, 518)
doSendMagicEffect({x=c_Pos.x-3, y=c_Pos.y, z=c_Pos.z}, 519)
doSendMagicEffect({x=c_Pos.x+4, y=c_Pos.y, z=c_Pos.z}, 520)
addEvent(onCastSpell1, 100, parameters)
return doCombat(cid, combat, var)
end
