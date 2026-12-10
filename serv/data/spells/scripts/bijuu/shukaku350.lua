local combat = createCombatObject()
setCombatParam(combat, COMBAT_PARAM_TYPE, COMBAT_PHYSICALDAMAGE)
setCombatParam(combat, COMBAT_PARAM_EFFECT, 0)
setCombatParam(combat, COMBAT_PARAM_BLOCKSHIELD, false)
setCombatParam(combat, COMBAT_PARAM_BLOCKARMOR, false)
setCombatFormula(combat, COMBAT_FORMULA_LEVELMAGIC, -18, 1, -19, 1)

function onCastSpell(cid, var) 
if isSelado(cid) then return false end
if getPlayerStorageValue(cid, 10215) < 1 then doPlayerSendCancel(cid, "Voce precisa estar no Modo Bijuu para usar esta spell.") return false end
creatureMagicEffect(variantToNumber(var), { {54, {0, -1}}, {54, {1, -1}} })
attackdist(cid, combat, var, {{4, {-2, 0}}, {4, {3, 0}}})
addEvent(attackdist, 100, cid, combat, var, {{4, {-2, -2}}, {4, {3, -2}}})
addEvent(attackdist, 200, cid, combat, var, {{136, {-2, -4}}, {30, {3, -4}}})
addEvent(attackdist, 300, cid, combat, var, {{30, {-3, -2}}, {4, {4, -3}}})
return true
end
