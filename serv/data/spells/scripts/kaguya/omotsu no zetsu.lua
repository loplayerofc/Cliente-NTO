function onCastSpell(cid, var)
local target = variantToNumber(var)
if not isPlayer(target) then doPlayerSendCancel(cid, "Use apenas em players.") return false end
if isLimboProtection(cid, target) then return true end

local t_Pos = getCreaturePosition(target)
doSendMagicEffect({x=t_Pos.x-2, y=t_Pos.y, z=t_Pos.z}, 816)
doSendMagicEffect({x=t_Pos.x+1, y=t_Pos.y, z=t_Pos.z}, 817)
Trap(target, 3)
return true
end