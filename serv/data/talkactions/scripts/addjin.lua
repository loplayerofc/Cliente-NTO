local bijuus = {"Shukaku","Matatabi","Isobu","Son Goku","Kokuou","Saiken","Choumei","Gyuki","Kurama","Juubi"}

function onSay(cid, words, param)
local t = string.explode(param, ",")
	if(not t3]) or (not tonumber(t3])) then
		doPlayerSendTextMessage(cid, MESSAGE_STATUS_CONSOLE_BLUE, "/addjin player], valor].")
		return true
	end

	local tid = getPlayerByNameWildcard(t1])
	if(not tid or (isPlayerGhost(tid) and getPlayerGhostAccess(tid) > getPlayerGhostAccess(cid))) then
		doPlayerSendTextMessage(cid, MESSAGE_STATUS_CONSOLE_BLUE, "Player " .. param .. " not found.")
		return true
	end
	
	doPlayerAddPremiumDays(tid, t3])
	doPlayerSendTextMessage(cid, MESSAGE_INFO_DESCR, "Você adicionou "..t3].." Premium days ao jogador "..t1])  
    doPlayerSendTextMessage(tid, MESSAGE_INFO_DESCR, "Foram adicionados "..t3].." Premium days na sua account.")   
return true  
end