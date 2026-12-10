local function seal(c_name, target, time)
if isCreature(target) then
local t_Pos = getCreaturePosition(target)
doPlayerSendTextMessage(target,19,"Voce foi Selado pelo player "..c_name.." por "..time.." Segundos!")
doSendMagicEffect({x=t_Pos.x+2, y=t_Pos.y+2, z=t_Pos.z}, 1175)
doSendAnimatedText(t_Pos, "SELADO", math.random(01,255))
exhaustion.set(target, 32999, time)
end
end

local duration = 3 -- tempo para voltar em segundos

function onCastSpell(cid, var)
local target = variantToNumber(var)
if not isPlayer(target) then doPlayerSendCancel(cid, "Voce so pode usar esta magia em players!") return false end
local t_Pos = getCreaturePosition(target)
doCreatureAddHealth(cid, - getCreatureMaxHealth(cid)/3)
doSendMagicEffect({x=t_Pos.x+2, y=t_Pos.y+2, z=t_Pos.z}, 1175)
addEvent(seal, 600,getCreatureName(cid), target, duration)
return true
end
