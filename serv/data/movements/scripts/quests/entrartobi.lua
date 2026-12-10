function onStepIn(cid, item, position, fromPosition)
if isPlayer(cid) then
    if getPlayerLevel(cid) >= 550 then
        if getPlayerStorageValue(cid, 40000) >=14 then
	        if getPlayerStorageValue(cid, 9093) >= 1 then
		        if getPlayerItemCount(cid,12269) >= 1 and getPlayerItemCount(cid,10704) >= 1 and getPlayerItemCount(cid,10699) >= 1 then
			    doTeleportThing(cid, {x = 144, y = 80, z = 7})
			    else
			    doTeleportThing(cid, fromPosition)
			    doPlayerSendCancel(cid, "E necessario possui {1} Katon Element, {1} hachibi tail e {1} Isobu Tail para usar como sacrificio e obter a recompensa")
			    end
			else
		    doTeleportThing(cid, fromPosition)
            doPlayerSendCancel(cid, "Apenas aqueles que caminharam para conquistar o {Elemento Fogo} pode prosseguir")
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
