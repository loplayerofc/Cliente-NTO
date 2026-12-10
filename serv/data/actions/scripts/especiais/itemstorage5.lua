function onUse(cid, item)
   if getPlayerStorageValue(cid, 18220) < 1 then
      setPlayerStorageValue(cid, 18220, 1)
      doRemoveItem(item.uid, 1)
	  doPlayerSendTextMessage(cid, 22, "Voce obteve uma parte do chakra da kyuubi, com isto e possivel se manter de pe durante a presenca do demonio")
   end
   doPlayerSendTextMessage(cid, 22, "Voce ja possui uma parte do chakra da kyuubi, seu corpo nao aguenta mais do que isto")
   return true
end