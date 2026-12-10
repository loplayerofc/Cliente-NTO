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
local talkUser = NPCHANDLER_CONVbehavior == CONVERSATION_DEFAULT and 0 or cid
local shopWindow = {}
local t = {
          [18692] = {price = 30, elo = 15}, -- [ID DO ITEM QUE SERÁ VENDIDO] = {QUANTO IRÁ CUSTAR}
		  [18487] = {price = 10},
		  [17090] = {price = 6},
		  [2658] = {price = 60},
		  [15483] = {price = 60},
		  [2070] = {price = 10},
		  [16125] = {price = 2000},
		  [18149] = {price = 100},
          }
local onBuy = function(cid, item, subType, amount, ignoreCap, inBackpacks)
        local price = t[item].price*amount 
        if getPlayerEventPoints(cid) >= price then
		    if subType ~= 0 then
			doPlayerAddEloPoints(cid, subType*amount)
			doPlayerRemoveEventoPoints(cid, price)
			selfSay(string.format("You bought %d elo points for %d event points", subType*amount, price), cid)
		    else
			for b=1, amount do
			doPlayerAddItem(cid, item)
			end
			doPlayerRemoveEventoPoints(cid, price)
			selfSay(string.format("You bought %d %s for %d event points ", amount, getItemNameById(item), price), cid)
		    end
        else
		selfSay("você não tem "..price.." Event Points", cid)     
        end
        return true
end
if (msgcontains(msg, 'trade') or msgcontains(msg, 'TRADE'))then
    for var, ret in pairs(t) do
    table.insert(shopWindow, {id = var, subType = (ret.elo or 0), buy = ret.price, sell = 0, name = (ret.elo and "EloPoints" or getItemNameById(var))})
    end
openShopWindow(cid, shopWindow, onBuy, onSell)
end
return true
end
npcHandler:setCallback(CALLBACK_MESSAGE_DEFAULT, creatureSayCallback)
npcHandler:addModule(FocusModule:new())