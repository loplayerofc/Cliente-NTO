/* Narutibia Idle — materiais e objetos originais, desenhados em pixel art.
 * As categorias vêm do catálogo gerado de metadados WONSR, não de sprites.
 * Não altera o mundo lógico: a orientação e a cor são apenas apresentação.
 * Coordenadas lógicas em pixels de um tile de 32×32.
 */
(function(root,factory){
  if(typeof module==="object"&&module.exports) module.exports=factory();
  else root.WorldArt=factory();
})(typeof self!=="undefined"?self:this,function(){
  "use strict";
  const UNKNOWN=["unknown","base","unknown"];
  const BASE={
    earth:"#ac8259", grass:"#526f3d", wood:"#936e4c", brick:"#a16f53",
    paving:"#b7ad96", stone:"#777b79", sand:"#cbb083", water:"#367e91",
    ice:"#b0cfd2", lava:"#bf5734", roof:"#695663", unknown:"#727d64", void:"#151a1c"
  };
  const WALLS=new Set(["barrier","wall","woodwall","fence","door"]);
  const OVERLAYS=new Set(["carpet","grass","flower","rubble","water","ice","stairs","fitting"]);
  const VARIANTS=8;
  function ground(catalog,t){
    if(!t||!t.cid)return ["void","base","empty"];
    return catalog?.ground?.[String(t.cid)] || ((t.flags&2)?["water","base","flags"]:UNKNOWN);
  }
  function object(catalog,o){
    return catalog?.objects?.[String(o.serverId)]||UNKNOWN;
  }
  function isWall(spec){return WALLS.has(spec[0]);}
  function isOverlay(spec,o){return OVERLAYS.has(spec[0])&&!(o.flags&1);}
  function tone(base,variant){
    const f={light:1.19,dark:.77,warm:1.02,cool:.94,green:1,base:1}[variant]||1;
    if(variant==="warm")return shift(base,f,[12,-3,-7]);
    if(variant==="cool")return shift(base,f,[-8,3,11]);
    return shift(base,f);
  }
  function shift(hex,f,offset=[0,0,0]){
    const rgb=[1,3,5].map((i,k)=>Math.max(0,Math.min(255,Math.round(parseInt(hex.slice(i,i+2),16)*f+offset[k]))));
    return "#"+rgb.map(n=>n.toString(16).padStart(2,"0")).join("");
  }
  function color(spec){return tone(BASE[spec[0]]||BASE.unknown,spec[1]);}
  function variantAt(x,y){return ((Math.imul(x,73856093)^Math.imul(y,19349663))>>>0)%VARIANTS;}
  function rng(seed){
    let s=(seed+1)>>>0;
    return ()=>{s=(Math.imul(1664525,s)+1013904223)>>>0;return s/4294967296;};
  }
  function rect(ctx,x,y,w,h,c){
    if(w<=0||h<=0)return;
    ctx.fillStyle=c;ctx.fillRect(x,y,w,h);
  }
  function groundKey(spec,v){return spec[0]+":"+spec[1]+":"+v;}
  function drawTerrain(ctx,spec,v){
    const type=spec[0],base=color(spec),r=rng(v+type.charCodeAt(0)*37);
    const light=shift(base,1.13),shade=shift(base,.83),dark=shift(base,.61);
    const p=(x,y,w,h,c)=>rect(ctx,x,y,w,h,c);
    p(0,0,32,32,base);
    if(type==="void")return;
    if(type==="wood"){
      // Four uneven planks, joints alternate between adjacent strips.
      for(let x=0;x<32;x+=8){
        p(x,0,8,32,shift(base,.93+r()*.14));p(x,0,1,32,dark);p(x+1,0,1,32,light);
        const joint=((x/8+v)%3)*8+6;
        p(x+1,joint,7,1,shade);p(x+2,joint+1,5,1,light);
        for(let i=0;i<4;i++){
          const gx=x+2+Math.floor(r()*5), gy=Math.floor(r()*26);
          p(gx,gy,1,3+Math.floor(r()*4),r()<.5?light:shade);
        }
      }
    }else if(type==="brick"||type==="paving"||type==="roof"){
      const sw=type==="paving"?16:16,sh=type==="paving"?16:8;
      p(0,0,32,32,dark);
      for(let y=0;y<32;y+=sh){
        const off=(type==="brick"&&(y/sh)%2)?8:0;
        for(let x=-off;x<32;x+=sw){
          const lx=Math.max(x,0),rx=Math.min(x+sw-1,32);
          if(rx<=lx)continue;
          const fill=shift(base,.89+r()*.21);
          p(lx,y+1,rx-lx,sh-1,fill);p(lx,y+1,rx-lx,1,light);
          if(x>=0)p(x,y+2,1,sh-3,shade);
          if(type==="roof")p(lx,y+sh-2,rx-lx,1,shade);
        }
      }
    }else if(type==="water"||type==="ice"){
      for(let i=0;i<9;i++){
        const x=Math.floor(r()*24),y=Math.floor(r()*30);
        p(x,y,Math.min(32-x,3+Math.floor(r()*8)),1,i%3===0?light:shade);
        if(type==="ice"&&i%3===0)p(x+1,y+1,2,2,light);
      }
      for(let i=0;i<14;i++)p(Math.floor(r()*32),Math.floor(r()*32),1,1,shift(base,1.25));
    }else if(type==="stone"){
      for(let y=0;y<32;y+=8){
        for(let x=0;x<32;x+=8){
          p(x+1,y+1,7,7,shift(base,.9+r()*.2));
          p(x+1,y+1,5,1,light);p(x+6,y+3,1,4,shade);
        }
      }
    }else{
      // Fine clusters instead of repetitive high-contrast noise.
      for(let i=0;i<44;i++){
        const x=Math.floor(r()*31),y=Math.floor(r()*31);
        p(x,y,1+Math.floor(r()*2),1,r()<.5?light:shade);
      }
      if(type==="grass"){
        for(let i=0;i<7;i++){
          const x=2+Math.floor(r()*27),y=2+Math.floor(r()*27);
          p(x,y,1,3,shade);p(x-1,y-1,1,2,light);p(x+1,y-2,1,2,light);
        }
        if(v===2||v===5){p(10,12,2,2,"#c0b477");p(11,11,1,1,"#f1deb1");}
      }else if(type==="sand"){
        for(let i=0;i<3;i++)p(4+Math.floor(r()*13),5+i*10,10,1,shade);
      }else if(type==="earth"){
        for(let i=0;i<4;i++){
          const x=2+Math.floor(r()*27),y=2+Math.floor(r()*26);
          p(x,y,2,1,shade);p(x,y-1,2,1,light);
        }
      }else if(type==="lava"){
        for(let i=0;i<4;i++)p(Math.floor(r()*27),Math.floor(r()*29),4,2,"#f4b257");
      }
    }
  }
  // Only grassy/path edges blend. Buildings and water keep crisp boundaries.
  // Mask bits N E S W, fixed to world neighbors, not screen position.
  function edgeMask(spec,neighborAt){
    if(spec[0]!=="earth"&&spec[0]!=="sand")return 0;
    let mask=0;
    [[0,-1],[1,0],[0,1],[-1,0]].forEach(([dx,dy],i)=>{
      if(neighborAt(dx,dy)[0]==="grass")mask|=1<<i;
    });
    return mask;
  }
  function drawEdges(ctx,mask,v){
    if(!mask)return;
    const r=rng(v+824),c="#526f3d",shadow="#435d35",light="#687f48";
    for(let side=0;side<4;side++)if(mask&(1<<side)){
      for(let i=0;i<32;i+=4){
        const n=1+Math.floor(r()*3);
        const points=[[i,0,4,n],[32-n,i,n,4],[i,32-n,4,n],[0,i,n,4]][side];
        rect(ctx,...points,c);
        if(n>1){
          const x=side===1?31-n:side===3?n-1:i+1;
          const y=side===0?n-1:side===2?31-n:i+1;
          rect(ctx,x,y,1,1,r()<.5?shadow:light);
        }
      }
    }
  }
  // Orient continuous walls using their actual adjacent solid structures.
  function wallMask(neighborAt){
    let m=0;
    [[0,-1],[1,0],[0,1],[-1,0]].forEach(([dx,dy],i)=>{if(neighborAt(dx,dy))m|=1<<i;});
    return m;
  }
  function drawWall(ctx,kind,mask,blocked){
    const wood=kind==="woodwall"||kind==="fence"||kind==="door";
    const base=wood?"#a17a4f":kind==="barrier"?"#927e66":"#85837a";
    const dark=shift(base,.44),side=shift(base,.7),light=shift(base,1.23);
    const p=(x,y,w,h,c)=>rect(ctx,x,y,w,h,c);
    const horiz=!!(mask&10),vert=!!(mask&5);
    if(kind==="door"){
      // An open passage has jambs; the same collision flag controls the solid panel.
      const vertical=vert&&!horiz;
      if(vertical){
        p(7,0,5,32,dark);p(8,0,2,32,light);p(20,0,5,32,dark);p(20,0,2,32,light);
        if(blocked){p(12,2,8,28,base);p(12,10,8,2,side);p(17,16,2,2,"#e0be73");}
      }else{
        p(0,7,4,24,dark);p(1,7,2,22,light);p(28,7,4,24,dark);p(29,7,2,22,light);
        if(blocked){p(4,8,24,21,base);p(5,10,22,1,light);for(let x=10;x<28;x+=7)p(x,9,1,19,side);p(23,19,2,2,"#e0be73");}
      }
      return;
    }
    if(kind==="fence"){
      p(12,10,8,20,dark);p(13,9,6,19,base);p(14,9,4,2,light);
      if(horiz){p(mask&8?0:16,15,(mask&10)===10?32:16,4,base);p(mask&8?0:16,22,(mask&10)===10?32:16,3,side);}
      if(vert){p(14,mask&1?0:18,4,(mask&5)===5?32:14,side);}
      return;
    }
    // Neutral columns/beam panels. Extend to neighbor edge only where a
    // solid wall-like object is actually present; never bridge open ground.
    if(horiz||!vert){
      const x=mask&8?0:7,r=mask&2?32:25,w=r-x;
      p(x,10,w,22,dark);p(x,11,w,17,side);p(x,8,w,9,base);
      p(x,8,w,2,light);p(x,17,w,2,dark);p(x,26,w,2,base);
      for(let i=4;i<32;i+=8){if(i>=x&&i<r)p(i,19,1,7,dark);}
    }
    if(vert){
      const y=mask&1?0:7,b=mask&4?32:25;
      p(9,y,15,b-y,dark);p(10,y,10,b-y,base);
      p(10,y,2,b-y,light);p(20,y,3,b-y,side);
      for(let i=4;i<32;i+=8){if(i>=y&&i<b)p(12,i,8,1,side);}
    }
    if(horiz&&vert){p(9,8,15,11,dark);p(10,8,12,8,base);p(10,8,12,2,light);}
  }
  function drawObject(ctx,spec,mask,blocked,v){
    const kind=spec[0],r=rng(v+kind.charCodeAt(0)*142);
    if(kind==="unknown")return false;
    const p=(x,y,w,h,c)=>rect(ctx,x,y,w,h,c);
    if(isWall(spec)){drawWall(ctx,kind,mask,blocked);return true;}
    if(kind==="tree"||kind==="bush"){
      const tall=kind==="tree"&&blocked;
      const y=tall?-22:4, h=tall?40:22;
      const leaves=spec[1]==="warm"?"#875d3c":"#466f45",sh="#294a38",hi="#72935a";
      p(9,24,16,5,"#1d332b88");
      if(tall){p(13,3,7,25,"#614b37");p(14,7,2,19,"#a07d55");p(9,24,15,4,"#5a4937");}
      // Loosely stepped canopy, original silhouette. Giant trees use only
      // their verified anchor, not a guessed multi-tile collision footprint.
      p(5,y+7,22,h-9,sh);p(0,y+14,32,h-16,sh);
      p(9,y,14,8,leaves);p(4,y+5,24,h-11,leaves);p(0,y+12,32,12,leaves);
      if(tall){p(-5,y+13,8,12,sh);p(29,y+11,7,13,leaves);}
      p(7,y+7,10,6,hi);p(18,y+7,6,5,"#63884e");p(4,y+19,12,5,"#365e40");
      for(let i=0;i<16;i++){
        const x=6+Math.floor(r()*21),yy=y+7+Math.floor(r()*16);
        p(x,yy,2,2,i%3===0?hi:sh);
      }
    }else if(kind==="rock"||kind==="pillar"){
      p(2,19,28,13,"#3e4948");p(5,6,22,22,"#666f6b");p(7,3,17,18,"#969e8f");
      p(4,12,6,15,"#7a837b");p(11,6,12,4,"#b1b5a2");p(22,13,4,13,"#505c59");
      if(kind==="pillar"){p(6,1,20,4,"#b5ad95");p(3,26,26,4,"#aba18a");}
    }else if(kind==="carpet"){
      const c=spec[1]==="green"?"#385d47":spec[1]==="warm"?"#8e5a40":"#80536a";
      p(0,0,32,32,c);
      // Rasteiro e contínuo: uma moldura só onde termina o tapete.
      if(!(mask&1))p(0,1,32,2,"#c29c62");
      if(!(mask&4))p(0,29,32,2,"#c29c62");
      if(!(mask&8))p(1,0,2,32,"#c29c62");
      if(!(mask&2))p(29,0,2,32,"#c29c62");
      for(let y=7;y<28;y+=16)for(let x=7;x<28;x+=16){
        p(x+1,y,2,4,"#b7ac77");p(x,y+1,4,2,"#a69662");
        p(x+1,y+1,2,2,"#ded3a2");
      }
    }else if(kind==="table"||kind==="shelf"||kind==="crate"||kind==="chair"){
      p(3,22,26,7,"#27302b88");
      const h=kind==="chair"?14:22,x=kind==="chair"?9:4,w=kind==="chair"?14:24;
      p(x,30-h,w,h,"#493b2f");p(x+1,30-h,w-2,Math.min(15,h-3),"#b78a57");
      p(x+2,30-h+1,w-4,2,"#d6b07a");
      for(let i=x+5;i<x+w-2;i+=6)p(i,30-h+3,1,Math.min(12,h-5),"#8a6342");
      if(kind==="crate"){p(x+2,21,w-4,3,"#d5ab6f");p(x+4,14,3,13,"#67472e");}
      if(kind==="shelf"){p(6,20,20,3,"#694e39");for(let i=8;i<24;i+=4)p(i,13,3,7,["#7c4341","#648276","#bfa35f"][i%3]);}
      if(kind==="table"||kind==="chair"){p(x+1,26,3,5,"#352e24");p(x+w-4,26,3,5,"#352e24");}
    }else if(kind==="bed"){
      p(4,4,24,27,"#513b32");p(6,5,20,23,"#d6c7aa");p(8,7,16,6,"#f1e3bf");
      p(6,14,20,14,"#426c83");p(7,15,18,2,"#7f9fa4");p(6,25,20,2,"#38586d");
      p(4,28,24,3,"#99714e");
    }else if(kind==="barrel"||kind==="plantpot"){
      p(7,16,18,14,"#533f31");p(5,11,22,15,"#976b46");p(8,9,16,4,"#d0a77b");
      p(5,15,22,2,"#4d5551");p(7,24,18,2,"#4d5551");
      if(kind==="plantpot"){p(14,3,3,12,"#476642");p(7,4,9,6,"#739356");p(17,1,9,7,"#5e824a");p(13,0,4,4,"#dfb970");}
    }else if(kind==="lamp"){
      p(9,27,14,4,"#4d493c");p(14,11,4,18,"#69513a");
      p(10,3,12,12,"#514333");p(12,5,8,8,"#f2c477");p(14,6,4,5,"#ffebae");
      p(8,2,16,3,"#76614c");
    }else if(kind==="roof"){
      // A named roof gets a small eave/roof panel at its verified anchor.
      // Passable anchors remain visibly open, never painted like solid walls.
      const h=blocked?28:8,y=blocked?2:0;
      p(1,y,30,h,"#503d3b");
      for(let yy=y;yy<y+h-1;yy+=7){
        p(2,yy,28,5,"#946c56");p(2,yy,28,1,"#bd9978");
        for(let x=4+(yy%2)*5;x<28;x+=9)p(x,yy+1,1,4,"#684b44");
      }
      p(1,y+h-2,30,2,"#463b35");
    }else if(kind==="hanging"){
      p(6,1,20,3,"#634f36");p(8,4,16,15,"#503e39");
      p(9,5,14,13,"#ad9369");p(11,7,10,9,"#4d7060");
      p(13,10,6,5,"#c5ad78");p(7,19,18,2,"#7d6549");
    }else if(kind==="awning"){
      const h=blocked?22:10;
      p(0,0,32,h,"#564c42");
      for(let x=1;x<31;x+=6){p(x,1,5,h-3,x%12===1?"#a55243":"#d6ba86");p(x,1,5,2,"#dfc596");}
      p(0,h-2,32,2,"#74604d");
      if(blocked){p(3,h,3,30-h,"#604a39");p(26,h,3,30-h,"#604a39");}
    }else if(kind==="fitting"){
      p(9,11,14,10,"#3b4446");p(10,12,12,7,"#a8aca0");
      p(11,13,2,2,"#dbdad0");p(19,16,2,2,"#59625f");
    }else if(kind==="stairs"){
      for(let i=0;i<4;i++){p(3,3+i*7,26,6,"#9c8973");p(3,3+i*7,26,1,"#c6b698");p(3,8+i*7,26,1,"#514c42");}
    }else if(kind==="flower"||kind==="grass"){
      for(let i=0;i<7;i++){let x=4+Math.floor(r()*24),y=7+Math.floor(r()*20);p(x,y,1,4,"#315e3c");p(x-1,y+1,3,1,"#799a59");if(kind==="flower"){p(x-1,y-2,3,3,i%2?"#d6c27b":"#eeeece");p(x,y-1,1,1,"#b37b52");}}
    }else if(kind==="rubble"){
      for(let i=0;i<7;i++){let x=3+Math.floor(r()*25),y=3+Math.floor(r()*25);p(x,y,4,3,"#5d655b");p(x,y-1,3,1,"#b4ad95");}
    }else if(kind==="water"||kind==="ice"){
      p(0,0,32,32,kind==="water"?"#367e91":"#b0cfd2");
      for(let i=0;i<5;i++){let x=Math.floor(r()*24),y=Math.floor(r()*30);p(x,y,5,1,kind==="water"?"#6da4ac":"#e3e8dd");}
    }else return false;
    return true;
  }

  return {ground,object,isWall,isOverlay,color,variantAt,groundKey,drawTerrain,edgeMask,drawEdges,wallMask,drawObject,VARIANTS};
});
