local combat = createCombatObject()
setCombatParam(combat, COMBAT_PARAM_TYPE, COMBAT_FUUTONDAMAGE)		--balanço nivel 50
setCombatParam(combat, COMBAT_PARAM_EFFECT, 580)
setCombatParam(combat, COMBAT_PARAM_BLOCKSHIELD, false)
setCombatParam(combat, COMBAT_PARAM_BLOCKARMOR, false)
setCombatFormula(combat, COMBAT_FORMULA_LEVELMAGIC, -7, 1, -8, 1)

local area = createCombatArea({
{1, 1, 1},
{1, 3, 1},
{1, 1, 1},
})

setCombatArea(combat, area)

function onCastSpell(cid, var) 
if isSelado(cid) then return false end
return doCombat(cid, combat, var)
end 