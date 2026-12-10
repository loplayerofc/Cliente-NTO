function onCastSpell(cid, var)
local target = variantToNumber(var)
if isLimboProtection(cid, target) then return true end
local t_Pos = getCreaturePosition(target)
Trap(target, 3)
doSendMagicEffect({x=t_Pos.x+2, y=t_Pos.y, z=t_Pos.z}, 571)
return true
end