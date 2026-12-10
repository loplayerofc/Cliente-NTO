function onCastSpell(cid, var)
local target = variantToNumber(var)
if not isPlayer(target) then doPlayerSendCancel(cid, "Use somente em players.") return false end
if isLimboProtection(cid, target) then return true end
doSendMagicEffect(getCreaturePosition(target), 168)
Trap(target, 3)
return true
end