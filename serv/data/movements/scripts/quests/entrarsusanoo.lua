function onStepIn(cid, item, position, fromPosition)
if isPlayer(cid) then
    if getPlayerLevel(cid) >= 550 then
        if getPlayerStorageValue(cid, 40000) >=14 then
	        if getPlayerStorageValue(cid, 18220) >= 1 then
		        if getPlayerItemCount(cid,18885) >= 1 and getPlayerItemCount(cid,10704) >= 1 and getPlayerItemCount(cid,14383) >= 300 then
			    doTeleportThing(cid, {x = 2988, y = 3306, z = 7})
			    else
			    doTeleportThing(cid, fromPosition)
			    doPlayerSendCancel(cid, "E necessario possui {1} Naruto Doll, {1} hachibi tail e {300} demon flame essence para usar como sacrificio e obter a recompensa")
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
