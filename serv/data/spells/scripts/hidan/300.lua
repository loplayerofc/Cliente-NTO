local combat = createCombatObject()
setCombatParam(combat, COMBAT_PARAM_TYPE, COMBAT_DEATHDAMAGE)	---defesa nivel 300
setCombatParam(combat, COMBAT_PARAM_BLOCKSHIELD, false)
setCombatParam(combat, COMBAT_PARAM_BLOCKARMOR, false)
setCombatFormula(combat, COMBAT_FORMULA_LEVELMAGIC, -57, 1, -60, 1)

function onCastSpell(cid, var) 
if isSelado(cid) then return false end
local t_Pos = getCreaturePosition(variantToNumber(var))
doSendMagicEffect({x=t_Pos.x+3, y=t_Pos.y+3, z=t_Pos.z}, 1029)
return doCombat(cid, combat, var)
end