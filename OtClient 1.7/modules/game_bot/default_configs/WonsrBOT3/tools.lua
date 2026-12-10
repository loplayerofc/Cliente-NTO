-- tools tab
setDefaultTab("Tools")

-- allows to test/edit bot lua scripts ingame, you can have multiple scripts like this, just change storage.ingame_lua
UI.Button("Ingame hotkey editor", function(newText)
  UI.MultilineEditorWindow(storage.ingame_hotkeys or "", {title="Hotkeys editor", description="You can add your custom hotkeys/singlehotkeys here"}, function(text)
    storage.ingame_hotkeys = text
    reload()
  end)
end)

UI.Separator()

for _, scripts in pairs({storage.ingame_hotkeys}) do
  if type(scripts) == "string" and scripts:len() > 3 then
    local status, result = pcall(function()
      assert(load(scripts, "ingame_editor"))()
    end)
    if not status then 
      error("Ingame edior error:\n" .. result)
    end
  end
end

UI.Separator()
function autoTalk1(parent)
  if not parent then
    parent = panel
  end

  panelName1 = "autoTalkOne"
  local ui = setupUI([[
Panel
  height: 60
  margin-top: 2

  BotSwitch
    id: title
    anchors.left: parent.left
    anchors.right: parent.right
    anchors.top: parent.top
    text-align: center
    text: Auto Talk(mili seconds)

  BotTextEdit
    id: autoTalk1
    anchors.left: parent.left
    anchors.right: parent.right
    anchors.top: prev.bottom
    margin-top: 3

  HorizontalScrollBar
    id: timeout
    anchors.left: parent.left
    anchors.right: parent.right
    anchors.top: prev.bottom
    margin-right: 2
    margin-top: 3
    minimum: 500
    maximum: 5000
    step: 1
  ]], parent)
  ui:setId(panelName1)
  if not storage[panelName1] then
    storage[panelName1] = {
      autoTalk1 = "Chakra Down",
      timeout = 2000
    }
  end

  ui.title.onClick = function(widget)
    storage[panelName1].enabled = not storage[panelName1].enabled
    widget:setOn(storage[panelName1].enabled)
  end
  ui.autoTalk1.onTextChange = function(widget, text)
    storage[panelName1].autoTalk1 = text
  end
  local updateText = function()
    ui.title:setText("Auto Talk " .. storage[panelName1].timeout .. " milli seconds")  
  end
  ui.timeout.onValueChange = function(scroll, value)
    storage[panelName1].timeout = value
    updateText()
  end
  ui.autoTalk1:setText(storage[panelName1].autoTalk1)
  ui.timeout:setValue(storage[panelName1].timeout)


  macro(100, function()
    if storage[panelName1].enabled and storage[panelName1].autoTalk1:len() > 0  then
      saySpell(storage[panelName1].autoTalk1)
      delay(storage[panelName1].timeout)
    end
  end)
end
autoTalk1(toolsTab)
function autoTalk3(parent)
  if not parent then
    parent = panel
  end

  panelName3 = "autoTalkThree"
  local ui = setupUI([[
Panel
  height: 60
  margin-top: 2

  BotSwitch
    id: title
    anchors.left: parent.left
    anchors.right: parent.right
    anchors.top: parent.top
    text-align: center
    text: Auto Talk(seconds)

  BotTextEdit
    id: autoTalk3
    anchors.left: parent.left
    anchors.right: parent.right
    anchors.top: prev.bottom
    margin-top: 3

  HorizontalScrollBar
    id: timeout
    anchors.left: parent.left
    anchors.right: parent.right
    anchors.top: prev.bottom
    margin-right: 2
    margin-top: 3
    minimum: 1
    maximum: 300
    step: 1
  ]], parent)
  ui:setId(panelName3)
  if not storage[panelName3] then
    storage[panelName3] = {
      autoTalk3 = "Spell",
      timeout = 60
    }
  end

  ui.title.onClick = function(widget)
    storage[panelName3].enabled = not storage[panelName3].enabled
    widget:setOn(storage[panelName3].enabled)
  end
  ui.autoTalk3.onTextChange = function(widget, text)
    storage[panelName3].autoTalk3 = text
  end
  local updateText = function()
    ui.title:setText("Auto Talk " .. storage[panelName3].timeout .. " seconds")  
  end
  ui.timeout.onValueChange = function(scroll, value)
    storage[panelName3].timeout = value
    updateText()
  end
  ui.autoTalk3:setText(storage[panelName3].autoTalk3)
  ui.timeout:setValue(storage[panelName3].timeout)


  macro(100, function()
    if storage[panelName3].enabled and storage[panelName3].autoTalk3:len() > 0  then
      saySpell(storage[panelName3].autoTalk3)
      delay(storage[panelName3].timeout * 1000)
    end
  end)
end
autoTalk3(toolsTab)
UI.Separator()
macro(50000, "Treinar On", function() 
    say("!treinar on")
end)    
UI.Separator()
UI.TextEdit(storage.autoBuffText or "Buff primary", function(widget, newText)
  storage.autoBuffText = newText
end)

local lastBuffSpell1 = 0
local buffCooldown1 = 60000
macro(60000, "Buff primary", function()
  if not hasPartyBuff() or now > lastBuffSpell1 + buffCooldown1 then
    if saySpell(storage.autoBuffText, 2000) then
        lastBuffSpell1 = now
    end
  end
end)

--Buff 2
UI.TextEdit(storage.autoBuffText1 or "Buff secondary", function(widget, newText)
  storage.autoBuffText1 = newText
end)

local lastBuffSpel2 = 0
local buffCooldown2 = 60000
macro(100, "Buff secondary", function()
  if not hasPartyBuff() or now > lastBuffSpel2 + buffCooldown2 then
    if saySpell(storage.autoBuffText1, 2000) then
        lastBuffSpel2 = now
    end
  end
end)

--Buff 2
UI.TextEdit(storage.autoBuffText3 or "Kekkei Genkai", function(widget, newText)
  storage.autoBuffText3 = newText
end)

local lastBuffSpel3 = 0
local buffCooldown3 = 60000
macro(100, "Kekkei Genkai", function()
  if not hasPartyBuff() or now > lastBuffSpel3 + buffCooldown3 then
    if saySpell(storage.autoBuffText3, 2000) then
        lastBuffSpel3 = now
    end
  end
end)

UI.Separator()

macro(60000, "Send message on trade", function()
  local trade = getChannelId("advertising")
  if not trade then
    trade = getChannelId("trade")
  end
  if trade and storage.autoTradeMessage:len() > 0 then    
    sayChannel(trade, storage.autoTradeMessage)
  end
end)
UI.TextEdit(storage.autoTradeMessage or "I Love Wonsr!", function(widget, text)    
  storage.autoTradeMessage = text
end)

UI.Separator()
