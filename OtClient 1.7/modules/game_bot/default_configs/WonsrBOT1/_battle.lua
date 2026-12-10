setDefaultTab("Battle")
--COMBOS

UI.Separator()
macro(100, "Combo1", "F8", function()
    if not g_game.isAttacking() then
        return
    end
    if g_game.isAttacking() then
        say(storage.Spell1, 1)
        say(storage.Spell2, 1)
        say(storage.Spell3, 1)
        say(storage.Spell4, 1)
        say(storage.Spell5, 1)
    end
end)
addTextEdit("Spell1", storage.Spell1 or "", function(widget, text) 
storage.Spell1 = text
end)
addTextEdit("Spell2", storage.Spell2 or "", function(widget, text) 
storage.Spell2 = text
end)
addTextEdit("Spell3", storage.Spell3 or "", function(widget, text) 
storage.Spell3 = text
end)
addTextEdit("Spell4", storage.Spell4 or "", function(widget, text) 
storage.Spell4 = text
end)
addTextEdit("Spell5", storage.Spell5 or "", function(widget, text) 
storage.Spell5 = text
end, warTab)

macro(100, "Combo2", "F9",  function()
    if not g_game.isAttacking() then
        return
    end
    if g_game.isAttacking() then
        say(storage.Spell6, 1)
        say(storage.Spell7, 1)
        say(storage.Spell8, 1)
        say(storage.Spell9, 1)
        say(storage.Spell10, 1)
    end
end)
addTextEdit("Spell6", storage.Spell6 or "", function(widget, text) 
storage.Spell6 = text
end)
addTextEdit("Spell7", storage.Spell7 or "", function(widget, text) 
storage.Spell7 = text
end)
addTextEdit("Spell8", storage.Spell8 or "", function(widget, text) 
storage.Spell8 = text
end)
addTextEdit("Spell9", storage.Spell9 or "", function(widget, text) 
storage.Spell9 = text
end)
addTextEdit("Spell10", storage.Spell10 or "", function(widget, text) 
storage.Spell10 = text
end, warTab)

----------------------------------------------------------------------------------------------------------------
local usingWASD = modules.game_walking.wsadWalking

-- script
local walkDir
onKeyDown(function(keys)
  usingWASD = modules.game_walking.wsadWalking
  if usingWASD then
    if keys == "D" or keys == "A" or keys == "S" or keys == "W" then
      walkDir = keys
    end
  else
    if keys == "Up" or keys == "Right" or keys == "Down" or keys == "Left" then
      walkDir = keys
    end
  end
end)

UI.Separator()
macro(100, "Auto Jump", function()
  local playerPos = pos()
  local levitateTile
  if walkDir == "W" or walkDir == "Up" then -- north
    playerPos.y = playerPos.y - 1
    turn(0)
    levitateTile = g_map.getTile(playerPos)
  elseif walkDir == "D" or walkDir == "Right" then -- east
    playerPos.x = playerPos.x + 1
    turn(1)
    levitateTile = g_map.getTile(playerPos)
  elseif walkDir == "S" or walkDir == "Down" then -- south
    playerPos.y = playerPos.y + 1
    turn(2)
    levitateTile = g_map.getTile(playerPos)
  elseif walkDir == "A" or walkDir == "Left" then -- west
    playerPos.x = playerPos.x - 1
    turn(3)
    levitateTile = g_map.getTile(playerPos)
  end

  if levitateTile and not levitateTile:isWalkable() then
    if levitateTile:getGround() then
      say('jump up')
      walkDir = nil
    else
      say('jump down')
      walkDir = nil
    end
  end
  walkDir = nil
end, warTab)
----------------------------------------------------------------------------

UI.Separator()
--Imortal
macro(500, "Trap's", "CTRL+E", function() 

    if not g_game.isAttacking() then
        return
    end

  if TargetBot then 
    TargetBot.saySpell(storage.trapSpell) -- sync spell with targetbot if available
  else
    say(storage.trapSpell, 1)
  end
end)
UI.TextEdit(storage.trapSpell or "Trap", function(widget, newText)
  storage.trapSpell = newText
end, warTab)


UI.Separator()
--Summon
macro(3000, "Summon's", "Ctrl+S", function() 
  if TargetBot then 
    TargetBot.saySpell(storage.summonSpell) -- sync spell with targetbot if available
  else
    say(storage.summonSpell, 1)
  end
end)
UI.TextEdit(storage.summonSpell or "Summons", function(widget, newText)
  storage.summonSpell = newText
end, warTab)
UI.Separator()
function autoExiva(parent)
  if not parent then
    parent = panel
  end

  panelName = "autoSense"
  local ui = setupUI([[
Panel
  height: 80
  margin-top: 2

  BotSwitch
    id: title
    anchors.left: parent.left
    anchors.right: parent.right
    anchors.top: parent.top
    text-align: center
    text: Auto sense every 500

  BotTextEdit
    id: spellWords
    anchors.left: parent.left
    anchors.right: parent.right
    anchors.top: prev.bottom
    margin-top: 3

  BotTextEdit
    id: playerName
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
    maximum: 200
    step: 1
  ]], parent)
  ui:setId(panelName)
  if not storage[panelName] then
    storage[panelName] = {
      spellWords = "sense",
      playerName = "",
      timeout = 5
    }
  end

  ui.title.onClick = function(widget)
    storage[panelName].enabled = not storage[panelName].enabled
    widget:setOn(storage[panelName].enabled)
  end
  ui.spellWords.onTextChange = function(widget, text)
    storage[panelName].spellWords = text
  end
  ui.playerName.onTextChange = function(widget, text)
    storage[panelName].playerName = text
  end
  local updateText = function()
    ui.title:setText("Sense " .. storage[panelName].timeout .. " seconds")  
  end
  ui.timeout.onValueChange = function(scroll, value)
    storage[panelName].timeout = value
    updateText()
  end
  ui.spellWords:setText(storage[panelName].spellWords)
  ui.playerName:setText(storage[panelName].playerName)
  ui.timeout:setValue(storage[panelName].timeout)

  onTalk(function(pname, level, mode, text, channelId, pos)
    if pname == name() and string.match(text, "sense") then
      playerName = string.match(text, '"(.+)"')
      if playerName:len() > 0 then
        storage[panelName].playerName = playerName
        ui.playerName:setText(storage[panelName].playerName)
      end
    end
  end)

  macro(100, function()
    if storage[panelName].enabled and storage[panelName].spellWords:len() > 0 and storage[panelName].playerName:len() > 0 then
      saySpell(storage[panelName].spellWords .. ' "' .. storage[panelName].playerName)
      delay(storage[panelName].timeout * 1000)
    end
  end)
end
autoExiva(toolsTab)

UI.Separator()


