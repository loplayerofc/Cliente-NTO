local config = {
time = 15, -- tempo em segundos que ficará healando
percent = 5, --- porcentagem da vida que cura
effect = 843, --- efeito que vai sair
mana = 1 -- quanto custa de mana
}
function onCastSpell(cid, var)
if getCreatureMana(cid) >= config.mana then
local i = 0
doCreatureAddMana(cid, -config.mana, 0)
    while i < config.time do
    i = i+1
        addEvent(function()
            if isCreature(cid) then
                if getCreatureMaxHealth(cid) ~= getCreatureHealth(cid) then
                local lifedraw = math.ceil(getCreatureMaxHealth(cid) * (config.percent)/100)
                local pos = getPlayerPosition(cid)
                doCreatureAddHealth(cid, lifedraw, 1) 
                doSendAnimatedText(pos, "+"..lifedraw , TEXTCOLOR_GREEN) 
                doSendMagicEffect(pos, config.effect)
                end
            end
        end, 1000*i)
    end
else
doPlayerSendCancel(cid, RETURNVALUE_NOTENOUGHMANA)
end
return true
end