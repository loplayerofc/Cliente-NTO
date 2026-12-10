local function onDash(cid)
	local poslook = getCreatureLookPosition(cid)
	poslook.stackpos = STACKPOS_TOP_MOVEABLE_ITEM_OR_CREATURE
	if isWalkable(poslook) then
		if not isCreature(getThingfromPos(poslook).uid) then
			doMoveCreature(cid, getPlayerLookDirection(cid))
			doSendMagicEffect({x=getThingPos(cid).x, y=getThingPos(cid).y, z=getThingPos(cid).z}, 1036)
			return true
		else
			doMoveCreature(cid, getPlayerLookDirection(cid))
doSetCreatureOutfit(cid, {lookType = 932}, -1)
			doSendMagicEffect(getCreaturePosition(getThingfromPos(poslook).uid), 4)
			return true
		end
	end
	return true
end

local distance = 9
function onCastSpell(cid, var)
	for i = 0, distance do
		addEvent(onDash,10*i,cid)
	end
	addEvent(doRemoveCondition, 300, cid, CONDITION_OUTFIT) 
	return true
end