-- Films the original Rem Psycho with a simple bot. Work on a copy of the game, never the repo itself.
-- 1. Paste this at the end of the copy's main.lua.
-- 2. In the copy's conf.lua, last in love.conf: t.identity=os.getenv("IDN") t.window.fullscreen=false t.window.width=1024 t.window.height=600 t.window.vsync=0
-- 3. Run with LOVE 11.2 and these set: IDN (any new save name), SHOTS (an existing folder), SECS (20), BOSS (hook, yolo, mecha, moonman or fishsticks).
-- It writes five frames per game second from second 8 on, and log.txt. Sound is off. The bot is healed when low, so it says nothing about difficulty.
do
  local OUT=os.getenv("SHOTS"); local LV=tonumber(os.getenv("LV") or "1"); local SECS=tonumber(os.getenv("SECS") or "60"); local BOSS=os.getenv("BOSS")
  local f=io.open(OUT.."/log.txt","w"); local function say(...) local s={} for _,v in ipairs({...}) do s[#s+1]=tostring(v) end f:write(table.concat(s," ").."\n") f:flush() end
  local u,d=love.update,love.draw; local t,n,started,bt,sh=0,0,false,0,0
  love.focus=function() end; love.visible=function() end; love.window.hasFocus=function() return true end; love.window.hasMouseFocus=function() return true end
  love.audio.setVolume(0); love.window.setFullscreen=function() return true end
  local function press(b) if b and b.events and b.events.r then b.events.r(b) end end
  local function bot(r)
    if gooi.showingDialog then gooi.closeDialog(); return end
    local p=r.player; if not p or not p.tile then return end
    if r.showingAttacks then r:removeAttacksDisplay() return end
    if r.showingUpgrades then press(r.upgrades[1]); press(r.upgrades[1]); if r.toCancelUpgrades then press(r.upgradeInfo) end return end
    if not p.moving then local c={} for _,o in ipairs({{1,0},{-1,0},{0,1},{0,-1}}) do local q=r:getTile(p.tile._x+o[1],p.tile._y+o[2]); if q and not q.blocked and q.danger==0 then c[#c+1]=q end end
      if #c>0 and (p.tile.danger>0 or math.random()<.35) then p:moveToTile(c[math.random(#c)]) end end
    if r.boss and math.random()<.5 then local row=math.random(1,2); if r.moves[row].bar.progression>=99 then local b=r.moves[row]["m"..math.random(3)]; press(b); if r.set==b then press(b) end end end
    if p.stats.health<9 then p.stats.health=15 end
  end
  love.update=function() local dt=1/30; t=t+dt; n=n+1
    love.audio.setVolume(0)
    if t>1 and not started then started=true; local gd=game:getData(); gd.unusedCards={}; gd.cheatethAttempt=true; gd.noTutorial=true; game.player="dreamer"; game.level=levels[LV]; if BOSS and bosses[BOSS] then game.level.bosses.first={BOSS} end game.levelData=game:loadLevelData(game.level._name); game:startNewGame(); say("started") end
    u(dt); local r=toybox.room
    if started and r and r.player then bt=bt-dt; if bt<=0 then bt=.2; local ok,e=pcall(bot,r); if not ok then say("bot",e) end end
      if false and bosses[BOSS] then r.__jump=true; r:loadBoss(BOSS) end
      if n%30==0 then say(string.format("%.0f",t), r.name, "hp",r.player.stats.health,"lvl",r.player.level,"boss",r.boss and r.boss.data.name, r.boss and r.boss.stats.health,"score",r.score) end end
    if t>SECS then love.event.quit() end end
  love.draw=function() d(); if started and n%6==0 and t>3 then if t<8 then return end sh=sh+1; local k=sh; love.graphics.captureScreenshot(function(im) local fd=im:encode("jpg" and "png"); local o=io.open(string.format("%s/%04d.png",OUT,k),"wb"); o:write(fd:getString()); o:close() end) end end
end
