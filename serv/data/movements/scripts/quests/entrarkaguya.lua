function onStepIn(cid, item, position, fromPosition)
if isPlayer(cid) then
    if getPlayerLevel(cid) >= 550 then
        if getPlayerStorageValue(cid, 40000) >=14 then
	        if getPlayerStorageValue(cid, 9082) >= 1 then
		        if getPlayerItemCount(cid,11057) >= 1 and getPlayerItemCount(cid,10528) >= 1 then
			    doTeleportThing(cid, {x = 266, y = 3944, z = 7})
			    else
			    doTeleportThing(cid, fromPosition)
			    doPlayerSendCancel(cid, "É necessario Possuir o selo uchiha e o Yata no Kagami")
			    end
			else
		    doTeleportThing(cid, fromPosition)
            doPlayerSendCancel(cid, "Apenas aventureiros que desbloquearam a {Reino de Kaguya Parte 3} pode prosseguir")
            end 
        else			
        doTeleportThing(cid, fromPosition)
        doPlayerSendCancel(cid, "Apenas aventureiros que desbloquearam a saga 14 pode prosseguir")
        end
    else
    doTeleportThing(cid, fromPosition)
    doPlayerSendCancel(cid, "Apenas Aventureiros com Nivel 550 ou superior pode prosseguir")
    end
end
return true
end
