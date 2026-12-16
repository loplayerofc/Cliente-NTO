/* Original pixel art for the web client. No atlas or source game artwork.
 * 48x48 logical frame, feet anchored at (24,44). Appearance IDs remain unchanged.
 */
(function(root,factory){
  if(typeof module==="object"&&module.exports)module.exports=factory();
  else root.EntityArt=factory();
})(typeof self!=="undefined"?self:this,function(){
  "use strict";
  var DIRECTIONS=["south","north","east","west"];
  var INK="#17232a", SKIN="#d6a47e", SKIN_LIGHT="#f2c69d", SHADOW="#9a6656";
  var RANKS={
    aluno:["#456474","#7f9ba2","#293e4b"],
    genin:["#52765c","#9cb879","#344f45"],
    chunin:["#4b748d","#8ac0ca","#263f59"],
    jounin:["#85515c","#d69585","#523743"]
  };
  function shade(hex,m){
    if(!/^#[0-9a-f]{6}$/i.test(hex||""))hex="#606779";
    return "#"+[1,3,5].map(function(i){return Math.round(Math.max(0,Math.min(255,parseInt(hex.slice(i,i+2),16)*m))).toString(16).padStart(2,"0");}).join("");
  }
  function hash(s){var n=0;for(var i=0;i<s.length;i++)n=(Math.imul(n,31)+s.charCodeAt(i))>>>0;return n;}
  function direction(dx,dy,fallback){
    if(!dx&&!dy)return fallback||"south";
    return Math.abs(dx)>Math.abs(dy)?(dx>0?"east":"west"):(dy>0?"south":"north");
  }
  function poseAt(state,now){
    if(state.attackAt!==undefined&&now-state.attackAt>=0&&now-state.attackAt<300)
      return {direction:state.direction,action:"attack",frame:Math.min(2,Math.floor((now-state.attackAt)/100))};
    if(state.moveAt!==undefined&&now-state.moveAt>=0&&now-state.moveAt<240)
      return {direction:state.direction,action:"walk",frame:(state.step||0)%2};
    return {direction:state.direction,action:"idle",frame:Math.floor(now/700)%2};
  }
  // Rendering state only; no writes to game entities, saves or timers.
  function createMotion(){
    var floor=null,states=new WeakMap();
    function reset(f){if(f!==floor){states=new WeakMap();floor=f;}}
    function track(entity,now){
      var s=states.get(entity);
      if(!s){s={x:entity.x,y:entity.y,direction:"south",step:0};states.set(entity,s);}
      var dx=entity.x-s.x,dy=entity.y-s.y;
      if(dx||dy){
        if(Math.max(Math.abs(dx),Math.abs(dy))===1){s.direction=direction(dx,dy,s.direction);s.moveAt=now;s.step++;}
        else {delete s.moveAt;delete s.attackAt;s.direction="south";}
        s.x=entity.x;s.y=entity.y;
      }
      return s;
    }
    return {reset:reset,pose:function(e,t){return poseAt(track(e,t),t);},attack:function(e,x,y,t){
      if(!e)return;var s=track(e,t);s.direction=direction(x-e.x,y-e.y,s.direction);s.attackAt=t;
    }};
  }
  function playerAppearance(c,catalog){
    c=c||{};catalog=catalog||{};
    var rank=RANKS[c.rank]||RANKS.aluno;
    return {kind:"human",color:rank[0],light:rank[1],dark:rank[2],hair:(catalog.coresCabelo||[])[c.hairColor]||"#2b1d12",
      hairstyle:c.hairStyle||"curto",eye:(catalog.coresOlhos||[])[c.eyeColor]||"#2b1d12",
      eyes:c.eyeStyle||"normal",band:(c.addons||[]).includes(1),mask:(c.addons||[]).includes(2),role:"ninja",rank:c.rank||"aluno"};
  }
  function creatureAppearance(id,npc){
    var name=String(id||"").replace(/^wonsr:/,"").toLowerCase(),n=hash(name),kind="human";
    if(!npc&&name==="boss:granito")return {kind:"golem",color:"#927d68",light:"#e2cfa5",dark:"#544d46",glow:"#e8bc69"};
    if(!npc&&name==="boss:brasa")return {kind:"ember",color:"#a45736",light:"#ffc66e",dark:"#632831",glow:"#ffb758"};
    if(!npc&&name==="boss:tempestade")return {kind:"storm",color:"#596492",light:"#afcbeb",dark:"#303954",glow:"#ceeeff"};
    if(!npc){
      if(/mouse/.test(name))kind="mouse";
      else if(/wolf/.test(name))kind="wolf";
      else if(/bear/.test(name))kind="bear";
      else if(/tiger/.test(name))kind="tiger";
      else if(/snake|hebi|kyodaijya|worm/.test(name))kind="snake";
      else if(/spider|insect|kuroari|kabutomushi|beezer/.test(name))kind="insect";
      else if(/fish/.test(name))kind="fish";
      else if(/dragon|sanshuuo/.test(name))kind="dragon";
      else if(/zombie|mutated|mutation|vampire|demon/.test(name))kind="mutant";
    }
    var palette=["#ac7051","#647a89","#78916b","#817399","#aa8b52","#a05f64","#517f83","#a48b76"];
    var color=palette[n%palette.length];
    if(kind==="wolf")color=/ice|frost/.test(name)?"#86bdcf":/black/.test(name)?"#495565":"#76818b";
    if(kind==="mouse")color="#938675";
    if(kind==="bear")color="#88634e";
    if(kind==="tiger")color="#c7924a";
    if(kind==="snake")color=/water|ice/.test(name)?"#71a8bf":"#80a061";
    var role=npc?(/cadastro/.test(name)?"clerk":/cidada|farmer/.test(name)?"villager":/anbu|captain/.test(name)?"guard":"traveler")
      :/sword|samurai|assassin/.test(name)?"sword":/boxer|trainer/.test(name)?"fighter":/farmer/.test(name)?"villager":"guard";
    return {kind:kind,color:color,light:shade(color,1.28),dark:shade(color,.62),role:role,
      hair:["#302b2b","#6e4c39","#bba783","#364052"][n%4],hairstyle:["curto","longo","espetado"][Math.floor(n/4)%3],
      eye:"#3d443e",eyes:"normal",band:role==="guard",mask:false,variant:n%5,npc:!!npc};
  }
  // Renderer uses integer rectangles; West is a reflected East frame.
  function draw(ctx,a,p,x,y,size){
    var scale=size/48,dir=DIRECTIONS.includes(p.direction)?p.direction:"south";
    var side=dir==="east"||dir==="west",back=dir==="north";
    var walking=p.action==="walk",attack=p.action==="attack",frame=p.frame||0;
    var stride=walking?(frame%2?2:-2):0, bob=walking?1:(!attack&&frame%2?1:0);
    var lunge=attack&&frame===1?2:0;
    function r(px,py,w,h,c){
      if(dir==="west")px=48-px-w;
      ctx.fillStyle=c;ctx.fillRect(x+px*scale,y+py*scale,w*scale,h*scale);
    }
    // outline rectangle with one highlighted edge; silhouettes deliberately compact.
    function block(px,py,w,h,c,hi){
      r(px,py,w,h,INK);r(px+1,py+1,w-2,h-2,c);
      if(hi&&w>4)r(px+2,py+1,w-4,1,hi);
    }
    function human(){
      var cx=side?25+lunge:24,top=7+bob-(attack&&back?1:0);
      r(13,43,22,3,"#18252a65");r(16,42,16,1,"#18252a65");
      // Long hair behind coat and satchel.
      if(a.hairstyle==="longo")block(cx-8,top+6,16,19,shade(a.hair,.75),a.hair);
      // Two boots, leg stride changes silhouette without changing tile.
      block(cx-7,31+(side?stride:0),7,12-(side?stride:0),a.dark);
      block(cx+1,31-(side?stride:0),7,12+(side?stride:0),a.dark);
      block(cx-8,40+(walking?Math.min(0,stride):0),8,4,INK,"#62737a");
      block(cx+1,40+(walking?Math.min(0,-stride):0),8,4,INK,"#62737a");
      // Coat with split hem, contrasting collar and belt.
      block(cx-8,top+16,16,14,a.color,a.light);
      r(cx-6,top+25,12,3,a.dark);r(cx-1,top+25,3,3,"#d8b77c");
      if(back){r(cx-5,top+18,10,7,a.dark);r(cx-3,top+19,6,1,a.light);}
      else if(!side){r(cx-5,top+17,4,2,a.light);r(cx+1,top+19,4,2,a.light);r(cx-1,top+19,2,7,a.dark);}
      else {r(cx+3,top+17,3,8,a.light);}
      var reach=attack?4+lunge:0;
      block(cx-11,top+18+(walking?stride:0),5,11,a.dark,a.light);
      block(cx+6+(side?reach:0),top+18+(walking?-stride:0)-(attack?3:0),5,11-(attack?3:0),a.color,a.light);
      r(cx-10,top+26+(walking?stride:0),3,3,SKIN);
      r(cx+7+(side?reach:0),top+26+(walking?-stride:0)-(attack?6:0),3,3,SKIN_LIGHT);
      if(a.role==="sword"||attack){
        if(side){r(cx+10+reach,top+20,5,2,"#d9e5df");r(cx+9+reach,top+18,2,6,"#d5b477");}
        else {r(cx+11,top+12,2,13,"#d9e5df");r(cx+9,top+24,6,2,"#d5b477");}
      }
      block(cx-7,top+3,14,14,back?a.hair:SKIN,back?shade(a.hair,1.3):SKIN_LIGHT);
      if(!back){
        r(cx-6,top+13,12,2,SHADOW);
        if(side){r(cx+6,top+10,2,4,SKIN_LIGHT);r(cx+3,top+9,2,2,a.eye);}
        else {
          r(cx-5,top+9,4,2,"#f9e1bf");r(cx+1,top+9,4,2,"#f9e1bf");
          r(cx-3,top+9,2,2,a.eye);r(cx+2,top+9,2,2,a.eye);
          if(a.eyes==="afiado"){r(cx-5,top+8,3,1,INK);r(cx+2,top+8,3,1,INK);}
          r(cx-1,top+14,3,1,"#89534b");
        }
      }
      block(cx-8,top+1,16,7,a.hair,shade(a.hair,1.4));
      if(a.hairstyle==="espetado"){r(cx-7,top-2,4,5,a.hair);r(cx-1,top-3,4,5,a.hair);r(cx+5,top-1,3,5,a.hair);}
      else if(a.hairstyle==="longo"){r(cx-8,top+5,3,16,a.hair);r(cx+5,top+5,3,15,a.hair);}
      else r(cx-6,top+2,9,1,shade(a.hair,1.48));
      if(a.band){r(cx-7,top+6,14,3,INK);if(!back){r(cx+(side?1:-4),top+6,7,3,"#b5c7c9");r(cx+(side?3:-2),top+7,2,1,"#4b606a");}}
      if(a.mask&&!back){r(cx-6,top+12,12,4,"#34464d");r(cx-5,top+12,10,1,"#627782");}
      if(a.npc&&a.role==="traveler"){r(cx-8,top+24,4,7,"#b68f61");r(cx-7,top+25,2,3,"#e5bc86");}
      if(a.npc&&a.role==="villager"){r(cx-5,top+20,10,5,a.light);r(cx-4,top+22,8,2,a.dark);}
      if(a.role==="clerk"){r(cx-6,top+21,12,8,"#c7b07f");r(cx-2,top+23,4,3,"#75684f");}
      if(a.kind==="mutant"){r(cx-7,top+11,3,5,"#7f915e");r(cx+4,top+9,2,2,"#cf6a57");}
      if(a.rank&&a.rank!=="aluno")r(cx-6,top+19,2,3,"#e7c78a");
    }
    function animal(){
      var k=a.kind,small=k==="mouse",thick=k==="bear",cx=24+(side?lunge:0);
      var bodyW=small?14:thick?25:22,bodyH=small?9:thick?16:12,yy=44-bodyH-7;
      var headW=small?8:thick?14:12,headH=small?8:12;
      r(8,42,32,4,"#18252a65");
      if(k==="snake"){
        block(12,35,24,8,a.dark,a.light);block(17,30+(walking?stride:0),19,9,a.color,a.light);
        block(side?29+lunge:18,24-bob,13,12,a.color,a.light);
        if(!back)r(side?38:20,28-bob,2,2,"#f4d66b");
        if(attack)r(side?41:23,34-bob,3,2,"#d2837c");return;
      }
      if(k==="fish"){
        var shift=attack?lunge:0, fin=walking?stride:0;
        if(side){
          r(8+shift,28+fin,6,5,a.dark);r(8+shift,37-fin,6,5,a.dark);
          r(12+shift,32,6,6,a.dark);
          block(17+shift,28,19,13,a.color,a.light);r(19+shift,26,12,3,a.light);
          r(25+shift,39,7,3,a.dark);r(30+shift,31,2,2,INK);r(35+shift,35,3,2,a.light);
        }else{
          block(17,27-bob,14,15,a.color,a.light);r(11,31+fin,6,6,a.dark);r(31,31-fin,6,6,a.dark);
          if(back)r(22,24,4,5,a.dark);else{r(19,31-bob,2,2,INK);r(27,31-bob,2,2,INK);r(22,36-bob,4,2,a.light);}
        }
        return;
      }
      if(k==="insect"){
        for(var i=0;i<3;i++){r(7,29+i*4+(walking?stride:0),12,2,a.dark);r(29,29+i*4-(walking?stride:0),12,2,a.dark);}
        block(15,24,18,17,a.color,a.light);block(side?27+lunge:19,20-(attack?lunge:0),10,10,a.dark,a.light);
        if(!back){r(side?34:20,24,2,2,"#eb886b");r(side?34:26,27,2,2,"#eb886b");}
        r(23,27,2,12,INK);return;
      }
      // Quadruped tails, bodies, paws, and directional heads.
      if(side){r(cx-Math.floor(bodyW/2)-6,yy+4,8,3,a.dark);r(cx-Math.floor(bodyW/2)-6,yy+1,3,4,a.dark);}
      else if(back)r(cx-2,yy+bodyH-2,4,8,a.dark);
      block(cx-Math.floor(bodyW/2),yy,bodyW,bodyH,a.color,a.light);
      for(var j=0;j<2;j++){
        var foot=cx-Math.floor(bodyW/2)+2+j*(bodyW-8);
        block(foot,yy+bodyH-2,5,8-(walking?(j?stride:-stride):0),a.dark);
      }
      if(k==="tiger")for(var t=0;t<3;t++)r(cx-7+t*6,yy+2,2,bodyH-3,INK);
      if(k==="dragon"){r(cx-14,yy-11,10,13,a.dark);r(cx-17,yy-8,5,7,a.light);r(cx+4,yy-11,10,13,a.dark);r(cx+12,yy-8,5,7,a.light);}
      var hx=side?cx+5:cx-Math.floor(headW/2),hy=back?yy-7:yy-4-bob;
      block(hx,hy,headW,headH,a.color,a.light);
      var ear=small||thick?4:3;r(hx,hy-3,ear,4,a.dark);r(hx+headW-ear,hy-3,ear,4,a.dark);
      if(k==="dragon"){r(hx+1,hy-5,2,4,"#ead3a4");r(hx+headW-3,hy-5,2,4,"#ead3a4");r(hx+2,hy+1,headW-4,2,a.light);}
      if(!back){r(hx+headW-4,hy+4,2,2,"#f6d28c");if(!side)r(hx+2,hy+4,2,2,"#f6d28c");
        block(side?hx+headW-3:hx+2,hy+headH-4,side?5:headW-4,4,a.light);r(side?hx+headW: hx+Math.floor(headW/2)-1,hy+headH-3,2,2,INK);}
    }
    function bossArt(){
      var cx=24+(side?lunge:0),t=4+bob;
      r(5,42,38,4,"#18252a85");
      if(a.kind==="golem"){
        block(cx-12,31+Math.min(0,stride),11,13,a.dark,a.light);
        block(cx+2,31+Math.min(0,-stride),11,13,a.dark,a.light);
        block(cx-16,t+12,32,20,a.color,a.light);
        block(cx-20,t+15,9,14,a.dark,a.light);
        block(cx+11,t+14-(attack?4:0),10,16,a.color,a.light);
        block(cx-9,t+2,18,14,a.dark,a.light);
        r(cx-6,t+6,12,2,a.light);
        if(!back){r(cx+(side?2:-5),t+10,3,2,a.glow);if(!side)r(cx+3,t+10,3,2,a.glow);}
        block(cx-5,t+18,10,9,a.dark,a.light);r(cx-2,t+20,4,4,a.glow);
        r(cx-13,t+21,5,1,a.dark);r(cx+9,t+26,5,1,a.dark);
      }else if(a.kind==="ember"){
        block(cx-14,25,27,13,a.color,a.light);
        block(cx-12,35+Math.min(0,stride),8,9,a.dark,a.light);
        block(cx+5,35+Math.min(0,-stride),8,9,a.dark,a.light);
        r(cx-18,22,6,14,a.dark);r(cx-19,18,4,7,a.glow);
        var hx=side?cx+1:cx-9,hy=15-bob;
        block(hx-3,hy-3,23,19,a.dark,a.light);
        for(var i=0;i<5;i++)r(hx-2+i*4,hy-5-(i%2)*3,3,8,a.glow);
        block(hx,hy,17,14,a.color,a.light);
        if(!back){r(hx+3,hy+4,3,2,a.glow);if(!side)r(hx+11,hy+4,3,2,a.glow);block(hx+5,hy+8,10,6,a.dark,a.light);}
      }else{
        block(cx-9,t+4,18,14,a.dark,a.light);
        block(cx-15,t+17,30,14,a.color,a.light);
        block(cx-8,t+27,16,9,a.dark,a.light);
        r(cx-6,t+35,12,3,a.glow);r(cx-3,t+38,6,3,a.light);
        block(cx-20,t+20,8,13,a.dark,a.light);
        block(cx+12,t+18-(attack?4:0),8,13,a.dark,a.light);
        r(cx-2,t+19,4,8,a.glow);r(cx-5,t+22,10,2,a.glow);
        if(!back){r(cx-6+(side?6:0),t+10,side?5:12,2,a.glow);}
        r(cx-10,t+1,4,8,a.light);r(cx+6,t+1,4,8,a.light);
      }
    }
    if(a.glow)bossArt();else if(a.kind==="human"||a.kind==="mutant")human();else animal();
  }
  return {directions:DIRECTIONS,direction:direction,poseAt:poseAt,createMotion:createMotion,
    playerAppearance:playerAppearance,creatureAppearance:creatureAppearance,draw:draw};
});
