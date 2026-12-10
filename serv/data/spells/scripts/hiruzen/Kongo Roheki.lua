function onCastSpell(cid, var)
local target = variantToNumber(var)
if isLimboProtection(cid, target) then return true end
effect(target, {3,3}, 658)
addEvent(effect, 300, target, {1,1}, 659)
addEvent(effect, 500, target, {1,1}, 659)
addEvent(effect, 700, target, {1,1}, 659)
addEvent(effect, 900, target, {1,1}, 659)
addEvent(effect, 1100, target, {1,1}, 659)
addEvent(effect, 1300, target, {1,1}, 659)
Trap(target, 3)
return true
end