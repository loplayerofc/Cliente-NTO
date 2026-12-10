local function effectPrision(cid)
if isCreature(cid) then
local pos = getCreaturePosition(cid)
doSendMagicEffect({x=pos.x+2, y=pos.y+3, z=pos.z}, 1199)
end
return true
end

function onCastSpell(cid, var)
local target = variantToNumber(var)
local time = 3 -- tempo paralyzado

if isLimboProtection(cid, target) then return true end

effectPrision(target)
addEvent(effectPrision, 300, target)
addEvent(effectPrision, 700, target)
addEvent(effectPrision, 1100, target)
Trap(target, 3)
return true
end