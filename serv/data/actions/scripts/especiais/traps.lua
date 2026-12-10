function onUse(cid, item, fromPosition, itemEx, toPosition)
    if getCreatureName(cid) ==  getItemAttribute(item.uid, "dono") or isRaikage(cid) then 
	doSendMagicEffect(fromPosition, 212)
	doRemoveItem(item.uid)
	end
return true
end