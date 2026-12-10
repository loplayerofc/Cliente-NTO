function onCastSpell(cid, var)
if getPlayerStorageValue(cid, jin_Storage) > 0 then
doPlayerSendTextMessage(cid, MESSAGE_STATUS_CONSOLE_RED, "Você não pode selar mais bijuu, atualmente você é Jinchuuriki do "..jin.getPlayerBijuu(cid)..", espere o tempo acabar.")
return false
end
				 

         if isMonster(getCreatureTarget(cid)) then
                if jin_bijuus[getCreatureName(getCreatureTarget(cid)):lower()] then
	                     if getCreatureHealth(getCreatureTarget(cid)) <= getCreatureMaxHealth(getCreatureTarget(cid))/100*jin_percentHp then
						     
                             if math.random(1, 100) <= 40 then
	                         doSendMagicEffect(getThingPosition(getCreatureTarget(cid)), 238)
						     doBroadcastMessage("[====== Jinchuuriki System ======]\nO "..getCreatureName(getCreatureTarget(cid)).." foi Selado pelo player "..getCreatureName(cid).."")
	                         doPlayerSendTextMessage(cid, MESSAGE_STATUS_CONSOLE_ORANGE, "Você agora é Jinchuuriki do "..getCreatureName(getCreatureTarget(cid)):gsub("^%l", string.upper)..", use tamanho poder com sabedoria!!")
                             jin.setPlayerBijuu(cid, jin_bijuus[getCreatureName(getCreatureTarget(cid)):lower()].sto)
                             jin.setBijuuTime(cid, jin_TimeDay)
                             jin.doPlayerSetSpells(cid, jin_bijuus[getCreatureName(getCreatureTarget(cid)):lower()].spells)
						     doRemoveCreature(getCreatureTarget(cid))
	                         else
                             doPlayerSendTextMessage(cid, MESSAGE_STATUS_CONSOLE_RED, "Falhou.")
                            end 
                     else
                     doPlayerSendTextMessage(cid, MESSAGE_STATUS_CONSOLE_RED, "Você só pode selar o bijuu quando o hp dele estiver menor ou igual a "..jin_percentHp..".")
                     return false
                    end
                 else 
                 doPlayerSendTextMessage(cid, MESSAGE_STATUS_CONSOLE_RED, "Esse monstro não é um Bijuu.")   
                 return false
                end
             else
             doPlayerSendTextMessage(cid, MESSAGE_STATUS_CONSOLE_RED, "Você só pode selar as Bijuus como Jinchuuriki.")
             return false
            end 
return false
end