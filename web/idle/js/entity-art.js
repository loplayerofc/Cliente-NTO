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
      else if(/bat|karasu/.test(name))kind="winged";
      else if(/salamander|gerotora/.test(name))kind="amphibian";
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
    var role=npc?(/cadastro/.test(name)?"clerk":/cidada|farmer/.test(name)?"villager":/anbu|captain/.test(name)?"guard":/sensei|iruka|tutor/.test(name)?"teacher":/shizune|healer|medic/.test(name)?"healer":/merchant|shop|vendedor/.test(name)?"merchant":"traveler")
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
      var cx=side?24+lunge:24,top=4+bob, hair=a.hair, cloth=a.color, dark=a.dark, light=a.light;
      var hairHi=shade(hair,1.45), hairLow=shade(hair,.70), skin=a.kind==="mutant"?"#9ba78a":SKIN;
      // Pixel-built silhouette: tapered boots, folded fabric, asymmetric tunic and layered hair.
      function q(dx,dy,w,h,c){r(cx+dx,top+dy,w,h,c);}
      r(14,43,20,3,"#18252a65");r(17,42,14,1,"#18252a65");
      if(a.hairstyle==="longo"){q(-7,7,14,17,INK);q(-6,8,12,15,hairLow);q(-7,12,3,9,hair);q(4,10,3,13,hairHi);}
      var left=walking?stride:0,right=-left;
      function leg(dx,step){
        var footY=36+Math.min(0,step)-bob;
        q(dx,26,7,footY-25,INK);q(dx+1,27,5,footY-26,dark);
        q(dx+1,28,2,6,cloth);q(dx+3,32,2,3,shade(dark,.78));
        q(dx,footY,8,4,INK);q(dx+1,footY+1,6,2,"#49585c");
        q(dx+2,footY+1,3,1,"#8c9a98");q(dx+1,footY+3,6,1,"#263438");
      }
      leg(side?-5:-7,left);leg(side?0:1,right);
      // Shoulder contour and long jacket, with individual folds.
      q(-5,15,10,2,INK);q(-8,17,16,11,INK);q(-7,18,14,12,cloth);
      q(-6,17,12,3,light);q(-6,21,2,7,shade(cloth,1.12));q(5,20,2,10,dark);
      q(-6,29,12,2,INK);q(-6,27,12,2,dark);
      if(back){q(-4,18,8,7,dark);q(-3,19,6,1,light);q(-2,21,4,3,cloth);}
      else if(side){q(1,18,4,7,light);q(3,21,2,5,dark);}
      else {
        q(-5,18,3,3,dark);q(-3,20,3,3,dark);q(-1,22,3,3,dark);
        q(-4,18,2,3,light);q(-2,21,2,2,light);q(1,24,2,3,light);
        q(-2,27,4,2,"#b5a078");q(-1,27,2,1,"#f1d3a0");
      }
      function arm(dx,dy,front){
        q(dx,dy,5,8,INK);q(dx+1,dy+1,3,5,front?cloth:dark);
        q(dx+1,dy+1,2,1,light);q(dx,dy+6,5,2,dark);
        q(dx+1,dy+7,3,3,skin);q(dx+1,dy+7,1,2,SKIN_LIGHT);
        q(dx+1,dy+9,3,1,SHADOW);
      }
      var reach=attack&&frame===1?3:0;
      arm(-10,18+(walking?left:0),false);
      arm(6+(side?reach:0),18+(walking?right:0)-(attack?4:0),true);
      // Distinct occupations without reproducing any existing character designs.
      if(a.role==="villager"||a.role==="clerk"||a.role==="merchant"){
        q(-5,21,10,8,a.role==="clerk"?"#c7b07f":"#aa9976");q(-4,22,8,1,"#e8d3a3");q(-2,24,4,3,dark);
      }
      if(a.role==="healer"){q(-3,20,6,6,"#d5dac5");q(-1,21,2,4,"#8b524c");q(-2,22,4,2,"#8b524c");}
      if(a.role==="teacher"){q(-5,19,10,2,"#d8be8c");q(-3,21,3,5,"#b08a55");}
      if(a.role==="traveler"||a.role==="merchant"){q(-8,25,5,6,INK);q(-7,26,3,4,"#af8457");q(-7,26,3,1,"#e4bc7a");}
      if(a.role==="sword"||attack){
        if(side){q(10+reach,17,6,2,"#e0e5d6");q(9+reach,15,2,6,"#b49355");}
        else {q(11,10,2,13,"#d6ddd2");q(10,10,1,12,"#81918f");q(9,22,5,2,"#d5b477");}
      }
      // Head: native 1-pixel steps rather than a square face, shaded jaw and ears.
      q(-5,1,10,1,INK);q(-7,2,14,10,INK);q(-6,12,12,3,INK);q(-4,15,8,1,INK);
      q(-6,4,12,8,back?hairLow:skin);q(-5,12,10,2,back?hairLow:SHADOW);q(-3,14,6,1,back?hairLow:skin);
      if(!back){
        q(-5,5,10,5,SKIN_LIGHT);q(-5,10,2,2,skin);q(3,10,2,2,skin);
        q(-7,8,2,3,skin);q(5,8,2,3,skin);
        if(side){q(4,8,3,2,SKIN_LIGHT);q(2,8,3,1,INK);q(3,9,2,2,a.eye);q(5,12,2,1,SHADOW);}
        else{
          q(-5,8,4,1,INK);q(1,8,4,1,INK);q(-5,9,4,2,"#f8e7cc");q(1,9,4,2,"#f8e7cc");
          q(-3,9,2,2,a.eye);q(2,9,2,2,a.eye);q(-1,11,2,1,skin);q(-1,13,2,1,"#945d50");
          if(a.eyes==="afiado"){q(-5,8,2,2,INK);q(3,8,2,2,INK);}
        }
      }
      q(-5,0,10,2,hairLow);q(-7,2,14,4,hair);q(-6,2,9,1,hairHi);
      q(-6,5,3,3,hairLow);q(-3,5,3,2,hair);q(3,5,3,3,hair);
      if(back){q(-5,7,10,6,hair);q(-4,8,2,4,hairHi);q(2,9,2,4,hairLow);}
      if(a.hairstyle==="espetado"){q(-6,-1,3,4,hair);q(-1,-2,3,5,hair);q(4,0,3,4,hairLow);q(-1,-2,1,3,hairHi);}
      else if(a.hairstyle==="longo"){q(-7,5,2,11,hair);q(5,5,2,12,hairLow);q(-7,7,1,8,hairHi);}
      else {q(-4,3,4,2,hairHi);q(1,4,5,2,hairLow);}
      if(a.band){q(-7,6,14,2,INK);if(!back){q(side?1:-4,6,7,2,"#b5c7c9");q(side?4:-1,7,2,1,"#4b606a");}}
      if(a.mask&&!back){q(-5,11,10,3,"#34464d");q(-4,11,8,1,"#627782");}
      if(a.kind==="mutant"){q(-5,11,2,2,"#7f915e");q(3,9,2,2,"#cf6a57");}
      if(a.rank&&a.rank!=="aluno")q(-6,20,2,3,"#e7c78a");
    }
    function animal(){
      var k=a.kind,small=k==="mouse",thick=k==="bear",cx=24+(side?lunge:0);
      var bodyW=small?14:thick?25:22,bodyH=small?9:thick?16:12,yy=44-bodyH-7;
      var headW=small?8:thick?14:12,headH=small?8:12;
      r(8,42,32,4,"#18252a65");
      if(k==="winged"){
        var flap=frame%2?5:0;
        for(var wing=-1;wing<=1;wing+=2){
          var edge=wing<0?7:31;
          r(edge,22+flap,10,3,INK);r(edge+(wing<0?1:0),23+flap,9,6,a.dark);
          r(edge+(wing<0?0:3),20+flap,5,3,a.color);
          r(edge+(wing<0?4:0),28+flap,6,3,a.light);
        }
        block(19,24-bob,10,14,a.color,a.light);r(20,20-bob,3,5,INK);r(25,20-bob,3,5,INK);
        if(!back){r(side?25:21,26-bob,2,2,"#e9af7a");if(!side)r(25,26-bob,2,2,"#e9af7a");}
        return;
      }
      if(k==="amphibian"){
        block(12,32,24,9,a.dark,a.light);block(16,26-bob,17,12,a.color,a.light);
        var ax=side?27+lunge:18;
        block(ax,24-bob,12,10,a.color,a.light);
        r(ax+1,22-bob,3,4,a.light);r(ax+8,22-bob,3,4,a.light);
        r(10,38+Math.min(0,stride),9,4,a.color);r(30,38+Math.min(0,-stride),9,4,a.color);
        if(!back){r(ax+2,25-bob,2,2,"#e7cb79");r(ax+8,25-bob,2,2,"#e7cb79");r(ax+3,31-bob,7,1,INK);}
        return;
      }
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
      var bx=cx-Math.floor(bodyW/2);
      r(bx+3,yy,bodyW-6,bodyH,INK);r(bx,yy+3,bodyW,bodyH-6,INK);
      r(bx+2,yy+2,bodyW-4,bodyH-4,a.color);r(bx+1,yy+4,bodyW-2,bodyH-8,a.color);
      // Dorsal highlight and flank texture, varying by species.
      r(cx-Math.floor(bodyW/2)+3,yy+2,bodyW-6,2,a.light);
      r(cx-Math.floor(bodyW/2)+4,yy+bodyH-4,bodyW-8,2,shade(a.color,.80));
      for(var j=0;j<2;j++){
        var foot=cx-Math.floor(bodyW/2)+2+j*(bodyW-8);
        var legH=7-(walking?(j?stride:-stride):0);
        r(foot,yy+bodyH-3,5,legH,INK);r(foot+1,yy+bodyH-3,3,legH-1,a.dark);
        r(foot,yy+bodyH+legH-5,6,2,INK);r(foot+1,yy+bodyH+legH-5,4,1,a.light);
      }
      if(k==="tiger")for(var t=0;t<3;t++)r(cx-7+t*6,yy+2,2,bodyH-3,INK);
      if(k==="dragon"){r(cx-14,yy-11,10,13,a.dark);r(cx-17,yy-8,5,7,a.light);r(cx+4,yy-11,10,13,a.dark);r(cx+12,yy-8,5,7,a.light);}
      var hx=side?cx+5:cx-Math.floor(headW/2),hy=back?yy-7:yy-4-bob;
      r(hx+2,hy,headW-4,headH,INK);r(hx,hy+2,headW,headH-4,INK);
      r(hx+1,hy+2,headW-2,headH-4,a.color);r(hx+2,hy+1,headW-4,2,a.light);
      r(hx+2,hy+headH-4,headW-4,3,a.dark);
      var ear=small||thick?4:3;r(hx,hy-3,ear,4,a.dark);r(hx+headW-ear,hy-3,ear,4,a.dark);r(hx+1,hy-2,1,2,a.light);r(hx+headW-2,hy-2,1,2,a.light);
      if(k==="dragon"){r(hx+1,hy-5,2,4,"#ead3a4");r(hx+headW-3,hy-5,2,4,"#ead3a4");r(hx+2,hy+1,headW-4,2,a.light);}
      if(!back){r(hx+headW-4,hy+4,2,2,"#f6d28c");if(!side)r(hx+2,hy+4,2,2,"#f6d28c");
        var muzzleX=side?hx+headW-3:hx+2,muzzleW=side?5:headW-4;
        r(muzzleX,hy+headH-4,muzzleW,4,INK);r(muzzleX+1,hy+headH-4,muzzleW-2,3,a.light);
        r(side?hx+headW: hx+Math.floor(headW/2)-1,hy+headH-3,2,1,INK);
        if(!small){r(hx+3,hy+headH-2,1,1,"#e6cfb4");r(hx+headW-4,hy+headH-2,1,1,"#e6cfb4");}}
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
