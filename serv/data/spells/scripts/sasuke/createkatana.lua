function onCastSpell(cid, var)
if isSelado(cid) then return false end
local s = doPlayerAddItem(cid, 10524)
doItemSetAttribute(s, "description", "Owner: " .. getCreatureName(cid))
doItemSetAttribute(s, "dono", getCreatureName(cid))
doSendMagicEffect(getCreaturePosition(cid), 272)
return true
end