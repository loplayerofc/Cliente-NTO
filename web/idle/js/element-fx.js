/* Efeitos originais em Canvas: geometria própria, sem PNGs nem sprites externos. */
(function(root,factory){
  if(typeof module==="object"&&module.exports)module.exports=factory(require("./elemental.js"));
  else root.ElementFX=factory(root.Elemental);
})(typeof self!=="undefined"?self:this,function(EL){
  "use strict";
  var DURATION=900, TAU=2*Math.PI;
  function draw(ctx,id,x,y,T,t){
    if(!EL.known(id)||!(t>=0&&t<=1))return;
    var s=T/32,r=T*(.23+.6*t),d=EL.definitions[id];
    ctx.save();ctx.globalAlpha=Math.min(1,(1-t)*1.5);ctx.strokeStyle=d.color;ctx.fillStyle=d.color;
    ctx.lineWidth=Math.max(1,2*s);
    function line(points){ctx.beginPath();ctx.moveTo(points[0][0],points[0][1]);points.slice(1).forEach(function(p){ctx.lineTo(p[0],p[1]);});ctx.stroke();}
    function arc(cx,cy,rad,a,b){ctx.beginPath();ctx.arc(cx,cy,rad,a,b);ctx.stroke();}
    function pixel(px,py,w,h){ctx.fillRect(Math.round(px),Math.round(py),Math.max(1,Math.round(w)),Math.max(1,Math.round(h)));}
    if(id==="fogo"){
      for(var i=0;i<8;i++){
        var a=i*TAU/8+t;var px=x+Math.cos(a)*r,py=y+Math.sin(a)*r*.7;
        pixel(px,py-t*T*.45,4*s,6*s);ctx.fillStyle="#ffe0a0";pixel(px+s,py-t*T*.45+2*s,2*s,3*s);ctx.fillStyle=d.color;
      }
      arc(x,y,r*.55,0,TAU);
    }else if(id==="agua"){
      arc(x,y,r,0,TAU);arc(x,y,r*.65,0,TAU);
      for(var j=0;j<5;j++){var b=j*TAU/5;pixel(x+Math.cos(b)*r,y+Math.sin(b)*r*.65-t*T*.6,3*s,5*s);}
      ctx.fillStyle="#c8f7fb";pixel(x-2*s,y-10*s-t*T*.25,4*s,12*s);pixel(x-6*s,y-6*s-t*T*.25,12*s,4*s);
    }else if(id==="vento"){
      for(var k=0;k<3;k++){var c=k*TAU/3+t*TAU;arc(x,y,r*(.8+k*.13),c,c+1.65);}
      ctx.fillStyle="#ebfff3";pixel(x-r*.6,y,5*s,2*s);pixel(x+r*.25,y-r*.35,6*s,2*s);
    }else if(id==="terra"){
      var pts=[];for(var n=0;n<6;n++){var e=n*TAU/6;pts.push([x+Math.cos(e)*r,y+Math.sin(e)*r]);}pts.push(pts[0]);line(pts);
      for(var m=0;m<6;m++)pixel(pts[m][0]-2*s,pts[m][1]-3*s,4*s,6*s);
    }else if(id==="raio"){
      line([[x-8*s,y-T*.85],[x+1*s,y-T*.42],[x-4*s,y-5*s],[x+6*s,y+T*.2],[x+1*s,y+T*.55]]);
      line([[x-4*s,y-5*s],[x-r*.7,y+T*.08],[x-r,y-T*.2]]);
      line([[x+6*s,y+T*.2],[x+r,y-T*.1],[x+r*.7,y-T*.32]]);
      ctx.strokeStyle="#f6edff";ctx.lineWidth=Math.max(1,s);arc(x,y,r*.7,0,TAU);
    }
    ctx.restore();
  }
  function shield(ctx,x,y,T,amount){
    if(!(amount>0))return;
    ctx.save();ctx.strokeStyle="#d9b679";ctx.globalAlpha=.75;ctx.lineWidth=Math.max(1,T/32*1.4);
    ctx.beginPath();ctx.ellipse(x,y+T*.20,T*.44,T*.24,0,0,TAU);ctx.stroke();ctx.restore();
  }
  return {DURATION:DURATION,draw:draw,shield:shield};
});
