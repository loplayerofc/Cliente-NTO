local function seal(c_name, target, time)
if isCreature(target) then
local t_Pos = getCreaturePosition(target)
doPlayerSendTextMessage(target,19,"Voce foi Selado pelo player "..c_name.." por "..time.." Segundos!")
doSendMagicEffect({x=t_Pos.x+1, y=t_Pos.y+1, z=t_Pos.z}, 307)
doSendAnimatedText(t_Pos, "SELADO", math.random(01,255))
exhaustion.set(target, 32999, time)
end
end

function onCastSpell(cid, var)
local target = variantToNumber(var)
if not isPlayer(target) then doPlayerSendCancel(cid, "Voce so pode usar esta magia em players!") return false end
local t_Pos = getCreaturePosition(target)
doSendMagicEffect({x=t_Pos.x+1, y=t_Pos.y, z=t_Pos.z}, 307)
doCreatureAddMana(target, - getCreatureMana(target))
addEvent(seal, 600,getCreatureName(cid), target, 3)
return true
end