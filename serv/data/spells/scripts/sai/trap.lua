local function effectPrision(cid)
if isCreature(cid) then
local pos = getCreaturePosition(cid)
doSendMagicEffect({x=pos.x+1, y=pos.y, z=pos.z}, 1081)
end
return true
end

function onCastSpell(cid, var)
local target = variantToNumber(var)
if isLimboProtection(cid, target) then return true end
effectPrision(target)
addEvent(effectPrision, 300, target)
addEvent(effectPrision, 700, target)
addEvent(effectPrision, 1100, target)
Trap(target, 3)
return true
end