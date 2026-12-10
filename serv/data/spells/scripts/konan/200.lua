local combat = createCombatObject()
setCombatParam(combat, COMBAT_PARAM_TYPE, 32)	---defesa nivel 400
setCombatParam(combat, COMBAT_PARAM_BLOCKSHIELD, false)
setCombatParam(combat, COMBAT_PARAM_BLOCKARMOR, false)
setCombatFormula(combat, COMBAT_FORMULA_LEVELMAGIC, -25, 1, -30, 1)

local function onCastSpell2(parameters)
    return isCreature(parameters.cid) and doCombat(parameters.cid, combat, parameters.var)
end

function onCastSpell(cid, var) 
if isSelado(cid) then return false end
local c_Pos = getCreaturePosition(cid)
local target = variantToNumber(var)
local parameters = { cid = cid, var = var}
creatureMagicEffect(target, {{589, {1,0}}, {589, {2,0}}, {589, {3,0}}, {589, {0,0}}, {589, {-1,0}}, {589, {1,1}}, {589, {1,2}}, {589, {1,-1}}, {589, {1,-2}}})
addEvent(creatureMagicEffect, 300, target, {{589, {1,0}}, {589, {2,-1}}, {589, {3,-2}}, {589, {2,1}}, {589, {3,2}}, {589, {0,1}}, {589, {-1,2}}, {589, {0,-1}}, {589, {-1,-2}}})
addEvent(creatureMagicEffect, 600, target, {{589, {1,0}}, {589, {2,0}}, {589, {3,0}}, {589, {0,0}}, {589, {-1,0}}, {589, {1,1}}, {589, {1,2}}, {589, {1,-1}}, {589, {1,-2}}})
addEvent(onCastSpell2, 400, parameters)
doSendMagicEffect({x=c_Pos.x+1,y=c_Pos.y,z=c_Pos.z}, 1162)
return true
end 
