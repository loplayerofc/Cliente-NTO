function onStepIn(cid, item, position, fromPosition)
if isPlayer(cid) then
    if getPlayerLevel(cid) >= 550 then
        if getPlayerStorageValue(cid, 40000) >=14 then
	        if getPlayerStorageValue(cid, 18220) >= 1 then
		        if getPlayerItemCount(cid,10558) >= 400 and getPlayerItemCount(cid,11106) >= 1 and getPlayerItemCount(cid,10365) >= 400 then
			    doTeleportThing(cid, {x = 2449, y = 3511, z = 7})
			    else
			    doTeleportThing(cid, fromPosition)
			    doPlayerSendCancel(cid, "E necessario possui {400} Blue sphere piece, {1} uzukami token e {400} Chakra Potion para usar como sacrificio e obter a recompensa")
			    end
			else
		    doTeleportThing(cid, fromPosition)
            doPlayerSendCancel(cid, "Apenas aqueles que possuem o {chakra da kyuubi} pode prosseguir")
            end 
        else			
        doTeleportThing(cid, fromPosition)
        doPlayerSendCancel(cid, "Apenas aventureiros que desbloquearam a {saga} 14 pode prosseguir")
        end
    else
    doTeleportThing(cid, fromPosition)
    doPlayerSendCancel(cid, "Apenas Aventureiros com Nivel {550} ou superior pode prosseguir")
    end
end
return true
end
