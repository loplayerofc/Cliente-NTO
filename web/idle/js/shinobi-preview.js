/* Original high-resolution illustration for character creation.
 * Appearance fields are the same as the directional in-game sprite.
 * No external/copy-derived character art. */
(function(root){
  "use strict";
  function draw(ctx,a,x,y,w,h,faceOnly){
    ctx.save();
    const scale=Math.min(w/(faceOnly?180:320),h/(faceOnly?180:520));
    ctx.translate(x+w/2,y+h/2);
    ctx.scale(scale,scale);
    ctx.translate(-160,faceOnly?-105:-260);
    ctx.lineJoin="round";ctx.lineCap="round";
    const ink="#18232b",skin="#e4b58d",lit="#ffe1b1",dark="#875948",hair=a.hair||"#292019";
    function shape(d,fill,stroke=ink,width=2){
      const p=new Path2D(d);ctx.fillStyle=fill;ctx.fill(p);
      if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke(p);}
    }
    function line(d,c,width=2){ctx.strokeStyle=c;ctx.lineWidth=width;ctx.stroke(new Path2D(d));}
    function grad(x1,y1,x2,y2,stops){const g=ctx.createLinearGradient(x1,y1,x2,y2);stops.forEach(s=>g.addColorStop(...s));return g;}
    function ellipse(cx,cy,rx,ry,fill){ctx.beginPath();ctx.ellipse(cx,cy,rx,ry,0,0,Math.PI*2);ctx.fillStyle=fill;ctx.fill();}
    const cloth=grad(85,190,240,340,[[0,a.light],[.32,a.color],[1,a.dark]]);
    const trousers=grad(95,330,245,475,[[0,"#42525d"],[.6,"#253542"],[1,"#19272e"]]);
    const face=grad(100,65,215,160,[[0,lit],[.55,skin],[1,"#b2795c"]]);
    const hairFill=grad(98,20,216,155,[[0,"#746a60"],[.17,hair],[.7,hair],[1,"#17212b"]]);
    if(!faceOnly)ellipse(160,503,99,10,"#10191588");
    if(a.hairstyle==="longo")shape("M 106 53 Q 76 93 86 157 L 72 255 Q 94 248 119 213 L 160 164 L 202 214 L 237 236 Q 216 173 232 110 Q 241 48 174 26 Z",hairFill);
    // Legs, wraps and boots, slightly asymmetrical natural stance.
    shape("M 110 302 L 157 303 L 160 361 L 146 420 L 139 475 L 95 475 L 101 414 L 98 362 Z",trousers);
    shape("M 162 306 L 212 306 L 221 361 L 220 417 L 229 475 L 184 475 L 174 419 L 157 363 Z",trousers);
    line("M 119 335 L 118 395 L 110 437 M 197 333 L 200 388 L 205 430","#84939970",3);
    shape("M 98 433 L 145 437 L 140 466 L 95 466 Z","#b5b8ad");
    shape("M 178 437 L 222 431 L 229 466 L 183 467 Z","#a8afa9");
    for(let i=0;i<4;i++){line("M 99 "+(440+i*6)+" L 142 "+(445+i*6),"#59686a",1.6);line("M 181 "+(445+i*6)+" L 224 "+(439+i*6),"#59686a",1.6);}
    shape("M 95 463 L 139 463 L 139 489 Q 136 499 92 499 L 77 492 Q 75 483 94 474 Z","#26323b");
    shape("M 184 463 L 228 462 L 227 474 Q 249 484 247 493 L 229 499 L 186 498 Z","#26323b");
    line("M 84 488 L 132 490 M 192 490 L 239 489","#91a6a6",2);
    // Coat silhouette with sleeves and hands.
    shape("M 112 166 Q 91 169 78 193 L 58 258 L 66 296 L 93 290 L 111 244 L 115 307 Q 133 323 160 321 Q 191 324 209 306 L 208 245 L 230 294 L 255 286 L 262 258 L 239 190 Q 224 168 207 166 Z",cloth,ink,3);
    shape("M 67 283 L 91 279 L 93 307 Q 83 323 72 315 L 61 305 Z",face);
    shape("M 230 280 L 255 279 L 261 300 Q 253 319 243 314 L 232 307 Z",face);
    shape("M 66 270 L 98 263 L 92 291 L 63 294 Z",a.dark);
    shape("M 224 263 L 256 268 L 260 293 L 231 291 Z",a.dark);
    line("M 69 278 L 95 272 M 230 272 L 254 279","#b8c5be",2);
    shape("M 133 148 L 133 178 L 160 194 L 188 177 L 188 148 Z",face);
    shape("M 113 168 L 131 160 L 160 190 L 188 160 L 209 168 L 183 223 L 160 210 L 128 197 Z",a.dark);
    shape("M 131 173 L 162 209 L 179 193 L 158 230 L 120 199 Z",a.light,ink,1.6);
    line("M 165 211 L 164 287 M 112 216 L 105 258 M 209 219 L 216 258","#152a35",2);
    shape("M 111 277 L 211 277 L 213 298 L 109 298 Z","#26343a");
    shape("M 149 275 L 172 275 L 174 299 L 148 299 Z","#c5aa74");
    shape("M 154 281 L 167 281 L 168 292 L 154 292 Z","#394349");
    shape("M 181 296 L 213 293 L 215 330 L 185 333 Z","#453c30");
    line("M 185 301 L 210 300 L 210 310 L 185 312","#c4a575",2);
    // Face, ears, jaw and layered hair.
    ellipse(103,111,11,18,skin);ellipse(217,111,11,18,"#be8969");
    shape("M 106 78 Q 107 49 160 47 Q 211 48 216 80 L 213 130 Q 204 154 181 169 Q 160 181 139 168 Q 116 156 108 132 Z",face,ink,2.5);
    shape("M 183 137 Q 197 119 211 96 L 208 132 Q 200 154 176 169 Q 190 154 183 137 Z","#b57b61",null);
    const eyebrow=a.eyes==="afiado"?"M 117 98 L 145 106 M 176 106 L 204 98":"M 117 101 Q 132 95 146 100 M 174 100 Q 190 95 204 101";
    line(eyebrow,hair,4);
    for(const side of [-1,1]){
      const cx=160+side*26, slant=a.eyes==="afiado"?side*-4:0;
      shape("M "+(cx-15)+" "+(112+slant)+" Q "+cx+" 105 "+(cx+15)+" "+(112-slant)+" Q "+cx+" 124 "+(cx-15)+" "+(112+slant)+" Z","#fff1d9",ink,1.8);
      ellipse(cx,113,6.3,6.4,a.eye||"#332621");ellipse(cx,113,2.8,4,"#18232a");ellipse(cx-2,110,1.7,1.7,"#fff9e6");
    }
    line("M 160 116 L 156 134 L 163 135",dark,1.6);
    line("M 150 149 Q 160 151 170 147","#86544e",2);
    if(a.hairstyle==="espetado"){
      shape("M 101 88 L 88 63 L 108 65 L 99 32 L 127 47 L 142 14 L 160 42 L 184 14 L 189 42 L 216 27 L 211 57 L 234 50 L 220 92 L 205 77 L 192 96 L 181 70 L 162 91 L 153 67 L 128 93 L 122 74 L 106 101 Z",hairFill);
    }else if(a.hairstyle==="longo"){
      shape("M 101 111 Q 79 59 119 35 Q 160 11 202 35 Q 245 58 219 116 L 207 84 L 194 106 L 177 64 Q 157 92 124 107 L 122 84 Z",hairFill);
    }else{
      shape("M 100 101 Q 82 74 107 43 Q 132 16 164 24 Q 207 23 224 56 Q 233 75 216 102 L 204 78 L 189 91 L 181 68 L 155 89 L 161 65 L 130 88 L 122 76 Z",hairFill);
    }
    line("M 111 68 Q 130 41 160 38 M 178 39 Q 203 48 214 68","#ffffff40",2.5);
    if(a.band){shape("M 101 76 Q 157 65 219 76 L 219 92 Q 161 82 102 92 Z","#314754");shape("M 139 73 L 181 73 L 181 92 L 139 92 Z","#c5c6bd");line("M 147 82 L 173 82","#6a7778");}
    if(a.mask)shape("M 108 130 Q 158 141 211 130 L 205 153 L 179 169 Q 159 177 140 168 L 116 151 Z","#283a43");
    ctx.restore();
  }
  root.ShinobiPreview={draw:draw};
})(typeof self!=="undefined"?self:this);
