local keywordHandler = KeywordHandler:new()
local npcHandler = NpcHandler:new(keywordHandler)
NpcSystem.parseParameters(npcHandler)
local talkState = {}
function onCreatureAppear(cid) npcHandler:onCreatureAppear(cid) end
function onCreatureDisappear(cid) npcHandler:onCreatureDisappear(cid) end
function onCreatureSay(cid, type, msg) npcHandler:onCreatureSay(cid, type, msg) end

function onThink() npcHandler:onThink() end
function creatureSayCallback(cid, type, msg)
if(not npcHandler:isFocused(cid)) then
return false
end

local talkUser = NPCHANDLER_CONVBEHAVIOR == CONVERSATION_DEFAULT and 0 or cid


if msgcontains(msg, "negociar") or msgcontains(msg, "presente") then
npcHandler:say("Esta e a lista disponivel:\n-{1 ryo} por 15 cranio.\n-{chakra shuriken} por 80 cerebro.\n-{ticket} por 30 coracao.\n-{golden} ticket por 50 cerebro.\n-{stamina injector} por 200 cerebro.", cid)
end

--------------------------1 ryo--------------------------------
if msgcontains(msg, "1 ryo") or msgcontains(msg, "1 ryo") then
npcHandler:say("Quer mesmo 1 ryo por 25 cranios? {yes} or {no}.", cid)
talkState[talkUser] = 1

elseif msgcontains(msg, "no") and talkState[talkUser] == 1 then
npcHandler:say("Voce quem sabe...", cid)
talkState[talkUser] = 1

elseif msgcontains(msg, "yes") and talkState[talkUser] == 1 then
if doPlayerRemoveItem(cid, 19268, 15) == TRUE then
npcHandler:say("Aqui esta seu dinheiro! obrigado e volte sempre(assassino de qualidade, 25 cranios huf).", cid)
doPlayerAddItem(cid, 18149, 1)
else
npcHandler:say("Voce nao tem {cranios} suficientes, deve matar aventureiros com nivel 401 a 499 para conseguir com facilidade", cid)
end
end
--------------------------chakra shuriken--------------------------------
if msgcontains(msg, "chakra shuriken") or msgcontains(msg, "chakra shuriken") then
npcHandler:say("Quer mesmo uma Chakra Shuriken por 80 cerebro? {yes} or {no}.", cid)
talkState[talkUser] = 2

elseif msgcontains(msg, "no") and talkState[talkUser] == 2 then
npcHandler:say("certo sem problemas...", cid)
talkState[talkUser] = 2

elseif msgcontains(msg, "yes") and talkState[talkUser] == 2 then
if doPlayerRemoveItem(cid, 13922, 80) == TRUE then
npcHandler:say("excelente! obrigado e volte sempre...(caramba, esses jovens de hoje sao um perigo)...", cid)
doPlayerAddItem(cid, 7428, 1)
else
npcHandler:say("Voce nao tem {cerebros} suficientes, deve matar aventureiros acima do nivel 500 para conseguir com facilidade", cid)
end
end
--------------------------ticket--------------------------------
if msgcontains(msg, "ticket") or msgcontains(msg, "ticket") then
npcHandler:say("Quer mesmo um ticket por 10 coracao? {yes} or {no}.", cid)
talkState[talkUser] = 3

elseif msgcontains(msg, "no") and talkState[talkUser] == 3 then
npcHandler:say("Odeio Pobres...", cid)
talkState[talkUser] = 3

elseif msgcontains(msg, "yes") and talkState[talkUser] == 3 then
if doPlayerRemoveItem(cid, 5943, 30) == TRUE then
npcHandler:say("excelente! obrigado e volte sempre", cid)
doPlayerAddItem(cid, 17090, 1)
else
npcHandler:say("Voce nao tem {coracao} suficientes, deve matar aventureiros abaixo do nivel 400 para conseguir com facilidade", cid)
end
end
--------------------------golden ticket--------------------------------
if msgcontains(msg, "golden") or msgcontains(msg, "golden") then
npcHandler:say("Quer mesmo um golden ticket por 30 coracao? {yes} or {no}.", cid)
talkState[talkUser] = 4

elseif msgcontains(msg, "no") and talkState[talkUser] == 4 then
npcHandler:say("Odeio Pobres...", cid)
talkState[talkUser] = 4

elseif msgcontains(msg, "yes") and talkState[talkUser] == 4 then
if doPlayerRemoveItem(cid, 13922, 50) == TRUE then
npcHandler:say("excelente! obrigado e volte sempre", cid)
doPlayerAddItem(cid, 18487, 1)
else
npcHandler:say("Voce nao tem {coracao} suficientes, deve matar aventureiros abaixo do nivel 400 para conseguir com facilidade", cid)
end
end
--------------------------stamina injector--------------------------------
if msgcontains(msg, "stamina injector") or msgcontains(msg, "stamina injector") then
npcHandler:say("Quer mesmo um stamina injector por 50 cerebro? {yes} or {no}.", cid)
talkState[talkUser] = 5

elseif msgcontains(msg, "no") and talkState[talkUser] == 5 then
npcHandler:say("Certo, aguardo pelo seu retorno...", cid)
talkState[talkUser] = 5

elseif msgcontains(msg, "yes") and talkState[talkUser] == 5 then
if doPlayerRemoveItem(cid, 13922, 200) == TRUE then
npcHandler:say("excelente! obrigado e volte sempre", cid)
doPlayerAddItem(cid, 11125, 1)
else
npcHandler:say("Voce nao tem {cerebro} suficientes, deve matar aventureiros acima do nivel 500 para conseguir com facilidade", cid)
end
end



end
npcHandler:setCallback(CALLBACK_MESSAGE_DEFAULT, creatureSayCallback)
npcHandler:addModule(FocusModule:new())