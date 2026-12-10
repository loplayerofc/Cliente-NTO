local combat1 = createCombatObject()
setCombatParam(combat1, COMBAT_PARAM_TYPE, COMBAT_PHYSICALDAMAGE)	---balanço nivel 250
setCombatParam(combat1, COMBAT_PARAM_DISTANCEEFFECT, 73)
setCombatParam(combat1, COMBAT_PARAM_EFFECT, 548)
setCombatParam(combat1, COMBAT_PARAM_BLOCKSHIELD, false)
setCombatParam(combat1, COMBAT_PARAM_BLOCKARMOR, false)
setCombatFormula(combat1, COMBAT_FORMULA_LEVELMAGIC, -45, 1, -50, 1)

local function onCastSpell1(parameters)
    return isCreature(parameters.cid) and doCombat(parameters.cid, combat1, parameters.var)
end
 
function onCastSpell(cid, var) 
if isSelado(cid) then return false end
local c_Pos = getPlayerPosition(cid)
local parameters = { cid = cid, var = var}
addEvent(onCastSpell1, 200, parameters)
doSendMagicEffect({x=c_Pos.x+1, y=c_Pos.y+1, z=c_Pos.z}, 363)
return true
end 