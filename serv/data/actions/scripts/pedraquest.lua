function onUse(cid, item, fromPosition, itemEx, toPosition)
        if isKillerBee(cid) or isRaikage(cid) then 
        doRemoveItem(item.uid)
	    local item = doCreateItem(9727, 1, fromPosition)
		doSendMagicEffect(fromPosition, 212)
		doDecayItem(item)
		return true
		end
	return doPlayerSendCancel(cid, "Apenas Raikage ou Killer Bee podem quebrar esta pedra")
end