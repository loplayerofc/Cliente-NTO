local x = {
{468,469},
{483,484}

}

local function openId(item)
for c,l in pairs(x) do
    if item == l[1] then
	return l[2]
	end
end
return false
end

function onUse(cid, item, fromPosition, itemEx, toPosition)
	local newID = openId(itemEx.itemid) 
	if newID then
		doTransformItem(itemEx.uid, newID)
		doDecayItem(itemEx.uid)
		doSendMagicEffect(toPosition, CONST_ME_POFF)
		doRemoveItem(item.uid)
		return true
	end


	return false
end
