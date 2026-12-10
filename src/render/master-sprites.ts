/**
 * Poses cómicas del CUERPO MAESTRO de Kung Football.
 *
 * Son dibujos pixel a pixel con una geometría corporal compartida. No sustituir
 * por el personaje parado, girado ni por un efecto de rayos X: electrocutado
 * es un sprite completo, legible aun con los efectos de escena desactivados.
 *
 * La cabeza se extrae de la ficha corregida de CADA futbolista y se compone
 * sin suavizado; ropa, piel y guantes cambian por club y posición.
 */
import type { LaminaSprite } from './lamina-data';
import type { Kit } from './poses';

export type MasterSpecial = 'fall' | 'electro' | 'dizzy' | 'down' | 'roll' | 'onmate' | 'under';
export const MASTER_SPECIALS: readonly MasterSpecial[] = ['fall', 'electro', 'dizzy', 'down', 'roll', 'onmate', 'under'];
type C = string | null;

class PixelArt {
  pixels: C[];
  constructor(public w: number, public h: number) { this.pixels = Array(w * h).fill(null); }
  put(x: number, y: number, color: string): void {
    x=Math.round(x);y=Math.round(y);
    if(x>=0&&y>=0&&x<this.w&&y<this.h)this.pixels[y*this.w+x]=color;
  }
  get(x: number,y: number): C {
    if(x<0||y<0||x>=this.w||y>=this.h)return null;
    return this.pixels[y*this.w+x];
  }
  box(x0:number,y0:number,x1:number,y1:number,c:string):void {
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)this.put(x,y,c);
  }
  line(x0:number,y0:number,x1:number,y1:number,thickness:number,c:string):void {
    const n=Math.max(Math.abs(x1-x0),Math.abs(y1-y0),1);
    for(let i=0;i<=n;i++){const x=Math.round(x0+(x1-x0)*i/n),y=Math.round(y0+(y1-y0)*i/n);
      this.box(x,y,x+thickness-1,y+thickness-1,c);}
  }
  disc(cx:number,cy:number,rx:number,ry:number,c:string):void {
    for(let y=-ry;y<=ry;y++)for(let x=-rx;x<=rx;x++)
      if((x*x)/(rx*rx)+(y*y)/(ry*ry)<=1)this.put(cx+x,cy+y,c);
  }
  silhouette():void {
    const add:number[]=[];
    for(let y=1;y<this.h-1;y++)for(let x=1;x<this.w-1;x++){
      if(this.get(x,y))continue;
      if(this.get(x-1,y)||this.get(x+1,y)||this.get(x,y-1)||this.get(x,y+1))add.push(y*this.w+x);
    }
    for(const i of add)this.pixels[i]='#101014';
  }
  toSprite():LaminaSprite {
    const pal=Array.from(new Set(this.pixels.filter((c):c is string=>!!c)));
    if(pal.length>150)throw new Error('Demasiados colores para un sprite maestro');
    return {w:this.w,h:this.h,pal,px:this.pixels.map(c=>c?String.fromCharCode(49+pal.indexOf(c)):'0').join('')};
  }
}

function pixel(s:LaminaSprite,x:number,y:number):C {
  const index=s.px.charCodeAt(y*s.w+x)-48;
  return index>0?s.pal[index-1]??null:null;
}
function skinColor(s:LaminaSprite):string {
  // Muestra del centro de la cara, donde no hay camiseta.
  for(const [x,y] of [[17,10],[16,10],[13,10],[18,8],[13,8],[17,11]]){
    const v=pixel(s,x,y);
    if(v&&/^#[a-f\d]{6}$/i.test(v)){
      const r=parseInt(v.slice(1,3),16),g=parseInt(v.slice(3,5),16),b=parseInt(v.slice(5,7),16);
      if(r>g&&g>b&&r>90)return v;
    }
  }
  return '#f8bb81';
}
function drawHead(p:PixelArt,s:LaminaSprite,ox:number,oy:number,rotation=0):void {
  const rows=Math.min(15,s.h);
  for(let y=0;y<rows;y++)for(let x=0;x<s.w;x++){
    const c=pixel(s,x,y);if(!c)continue;
    let X=x,Y=y;
    if(rotation===1){X=rows-1-y;Y=x;}
    else if(rotation===2){X=s.w-1-x;Y=rows-1-y;}
    else if(rotation===3){X=y;Y=s.w-1-x;}
    p.put(ox+X,oy+Y,c);
  }
}
function bolt(p:PixelArt,x:number,y:number,col='#fff52a'):void {
  p.line(x,y,x+3,y+3,2,col);
  p.line(x+3,y+3,x-1,y+7,2,col);
  p.line(x-1,y+7,x+2,y+11,2,col);
  p.put(x+2,y+3,'#17151a');
}
function shockEyes(p:PixelArt,x:number,y:number):void {
  // Shock caricaturesco: cejas arqueadas, mirada de espanto y boca enorme.
  p.box(x,y,x+2,y+2,'#fcfcf3');p.put(x+1,y+1,'#151117');
  p.box(x+7,y,x+9,y+2,'#fcfcf3');p.put(x+8,y+1,'#151117');
  p.line(x-1,y-3,x+2,y-4,1,'#151117');p.line(x+7,y-4,x+10,y-3,1,'#151117');
  p.box(x+3,y+5,x+7,y+9,'#151117');
  p.box(x+4,y+9,x+6,y+9,'#ff8174');
}
function skullEyes(p:PixelArt,x:number,y:number):void {
  p.box(x,y,x+4,y+3,'#0c0b11');p.box(x+8,y,x+12,y+3,'#0c0b11');
  p.put(x+2,y+1,'#ffffff');p.put(x+10,y+1,'#ffffff');
  p.line(x+4,y+6,x+8,y+6,1,'#111016');
  for(let i=0;i<4;i++)p.put(x+4+i,y+7,'#111016');
}
function torsoBody(p:PixelArt,shirt:string,shorts:string,skin:string,gloves:boolean):void {
  // Silueta compartida de IMPACTO: brazos abiertos, rodillas dobladas, puños grandes.
  p.line(15,21,13,28,7,shirt);
  p.line(18,20,28,27,7,shirt);
  p.box(16,22,26,30,shirt);
  p.box(17,29,26,33,shorts);
  p.line(18,32,11,38,5,skin);p.line(26,32,33,39,5,skin);
  p.box(7,38,14,41,'#3b3a41');p.box(31,39,39,42,'#3b3a41');
  p.box(8,38,13,39,'#9695a0');p.box(33,39,38,40,'#9695a0');
  p.line(15,21,7,25,5,shirt);p.line(29,22,36,20,5,shirt);
  p.disc(6,26,5,4,gloves?'#f6f3e9':skin);p.disc(38,19,5,4,gloves?'#f6f3e9':skin);
}
/** Variantes expresivas de las dos caídas y tres electrocuciones del maestro. */
function reactionBody(p:PixelArt,shirt:string,shorts:string,skin:string,gloves:boolean,variant:'impact2'|'zapLean'|'zapCrouch'|'zapRigid'):void {
  const fist=gloves?'#f6f3e9':skin;
  if(variant==='impact2'){
    // Golpe (2): puños contraídos, una rodilla levantada y espalda arqueada.
    p.line(15,23,28,28,8,shirt);
    p.box(17,23,28,30,shirt);p.box(19,30,28,33,shorts);
    p.line(21,32,13,39,5,skin);p.line(28,32,37,34,5,skin);
    p.box(8,39,16,42,'#34333b');p.box(35,33,43,37,'#34333b');
    p.line(14,23,7,18,5,shirt);p.line(28,24,38,20,5,shirt);
    p.disc(7,17,5,4,fist);p.disc(39,20,5,4,fist);
  }else if(variant==='zapLean'){
    // Electro (1): cuerpo retrasado y piernas disparadas al frente.
    p.line(12,23,23,28,9,shirt);p.box(15,27,27,31,shorts);
    p.line(19,29,10,36,5,skin);p.line(26,31,35,36,5,skin);
    p.box(6,36,14,39,'#34333b');p.box(34,35,42,39,'#34333b');
    p.line(13,24,5,20,4,shirt);p.disc(4,18,4,3,fist);
    p.line(26,25,35,23,4,shirt);p.disc(36,23,4,3,fist);
  }else if(variant==='zapCrouch'){
    // Electro (2): se encoge y contrae como un resorte.
    p.line(16,22,26,26,10,shirt);p.box(17,27,29,31,shorts);
    p.line(22,31,17,36,5,skin);p.line(27,30,35,35,5,skin);
    p.box(13,35,21,39,'#34333b');p.box(32,34,41,39,'#34333b');
    p.line(17,24,10,27,5,shirt);p.disc(9,27,4,4,fist);
    p.line(28,23,36,18,5,shirt);p.disc(37,18,4,4,fist);
  }else{
    // Electro (3): rigidez de cuerpo completo y esqueleto, brazos cuadrados.
    p.box(16,20,31,32,shirt);p.box(16,31,31,34,shorts);
    p.line(17,23,8,27,5,shirt);p.line(30,23,40,26,5,shirt);
    p.disc(7,28,4,4,fist);p.disc(41,27,4,4,fist);
    p.line(20,33,17,40,6,skin);p.line(27,33,31,40,6,skin);
    p.box(12,39,22,42,'#34333b');p.box(28,39,38,42,'#34333b');
  }
}
function startled(p:PixelArt,s:LaminaSprite,shirt:string,shorts:string,skin:string,gloves:boolean,electric:boolean,phase:number):void {
  if(electric){
    reactionBody(p,shirt,shorts,skin,gloves,
      phase%3===0?'zapLean':phase%3===1?'zapCrouch':'zapRigid');
  }else if(phase%2===1){
    reactionBody(p,shirt,shorts,skin,gloves,'impact2');
  }else{
    torsoBody(p,shirt,shorts,skin,gloves);
  }
  p.silhouette();
  // Cada cuadro conserva pelo/rasgos propios; el cuerpo varía como en el dibujo.
  const headX=electric?(phase%3===1?12:10):phase%2===1?11:10;
  const headY=electric?(phase%3===1?4:phase%3===0?5:1):phase%2===1?3:2;
  drawHead(p,s,headX,headY);
  shockEyes(p,headX+16,headY+9);
  if(electric){
    // Esta versión ES un sprite de electrocutado, incluso sin efecto externo.
    // El contorno corporal rígido se conserva; los huesos aparecen directamente
    // dentro de las mangas y el torso. Los rayos y ojos X forman parte del atlas.
    p.box(19,25,24,30,'#fdfbf5');
    p.box(20,24,22,32,'#111017');
    p.put(20,27,'#fdfbf5');p.put(22,29,'#fdfbf5');
    p.line(12,26,18,28,2,'#fdfbf5');
    p.line(26,27,34,23,2,'#fdfbf5');
    p.line(19,33,13,37,2,'#fdfbf5');
    p.line(27,33,33,37,2,'#fdfbf5');
    skullEyes(p,headX+14,headY+7);
    // Tres CUADROS de electrocutado, como en la lámina maestra: cada uno
    // cambia la forma del fulgor sin convertir la reacción en simple overlay.
    const sparks=phase%3===0?[[7,7],[42,6],[1,29],[43,30]]:
      phase%3===1?[[4,2],[39,1],[0,23],[44,34]]:
      [[8,1],[43,13],[2,34],[39,31]];
    for(const [x,y] of sparks)bolt(p,x,y);
    p.box(13,1,16,1,'#fff52a');p.put(17,0,'#fff52a');
    p.box(25,1,29,1,'#fff52a');
    if(phase%3===1){
      p.line(3,16,8,10,2,'#ffffff');
      p.line(37,7,43,11,2,'#ffffff');
      p.box(26,11,29,13,'#ffffff');
    }
    if(phase%3===2){
      p.box(9,0,12,1,'#fff52a');
      p.line(40,21,44,18,2,'#fff52a');
      p.line(9,23,5,21,2,'#fff52a');
      p.box(26,12,29,13,'#ffffff');
    }
  }else{
    for(const [x,y] of [[3,8],[42,8]]){p.put(x,y,'#ffbc24');p.put(x+2,y+2,'#ffbc24');p.put(x-1,y+2,'#ffbc24');}
    p.line(5,15,1,13,1,'#101014');
    p.line(38,12,43,9,1,'#101014');
  }
}
function dizzy(p:PixelArt,s:LaminaSprite,shirt:string,shorts:string,skin:string,gloves:boolean):void {
  torsoBody(p,shirt,shorts,skin,gloves);p.silhouette();drawHead(p,s,10,3);
  for(const [x,y] of [[25,13],[34,13]]){
    p.box(x,y,x+5,y+4,'#f5eee0');
    p.put(x+1,y+1,'#17151a');p.put(x+3,y+2,'#17151a');p.put(x+2,y+3,'#17151a');
  }
  for(const [x,y] of [[3,3],[15,0],[38,2]]){p.line(x,y,x+3,y,1,'#f6d900');p.line(x+3,y,x+3,y+3,1,'#f6d900');p.line(x+3,y+3,x,y+3,1,'#f6d900');}
}
function lying(p:PixelArt,s:LaminaSprite,shirt:string,shorts:string,skin:string,gloves:boolean,rolling:boolean):void {
  // Figura tumbada / rodando: el torso tiene su propia perspectiva, no es un
  // jugador parado rotado 90 grados.
  p.line(12,22,30,22,9,shirt);
  p.box(15,26,31,29,shorts);
  p.line(28,25,40,26,5,skin);
  p.box(40,24,45,29,'#3f3d42');
  p.line(17,26,32,33,4,skin);
  p.box(31,32,39,35,'#3f3d42');
  p.line(17,18,26,15,4,shirt);
  p.disc(28,14,4,3,gloves?'#ffffff':skin);
  p.silhouette();drawHead(p,s,0,12,rolling?1:0);
  if(rolling){
    p.line(3,4,12,2,1,'#131017');p.line(16,3,22,8,1,'#131017');
    p.line(3,39,10,43,1,'#131017');
  }
}
function stacked(p:PixelArt,s:LaminaSprite,shirt:string,shorts:string,skin:string,gloves:boolean,top:boolean):void {
  if(top){
    p.line(10,20,22,22,7,shirt);
    p.line(20,26,16,33,4,skin);p.line(24,26,34,32,4,skin);
    p.line(15,20,8,27,4,skin);
    p.box(15,26,24,30,shorts);
    p.box(13,33,21,35,'#36363e');
    p.box(31,32,38,35,'#36363e');
    p.silhouette();drawHead(p,s,7,4);
  }else{lying(p,s,shirt,shorts,skin,gloves,false);}
}

const spriteCache=new Map<string,LaminaSprite>();
export function masterSpecialSprite(s:LaminaSprite,key:string,pose:MasterSpecial,kit:Kit,goalkeeper:boolean,phase=0):LaminaSprite {
  const cacheKey=key+':'+pose+':'+(pose==='electro'?phase%3:pose==='fall'?phase%2:0);
  const cached=spriteCache.get(cacheKey);if(cached)return cached;
  const p=new PixelArt(48,46);
  const skin=skinColor(s), shirt=goalkeeper?'#f87502':kit.shirt,shorts=goalkeeper?'#171718':kit.shorts;
  switch(pose){
    case 'electro':startled(p,s,shirt,shorts,skin,goalkeeper,true,phase);break;
    case 'fall':startled(p,s,shirt,shorts,skin,goalkeeper,false,phase);break;
    case 'dizzy':dizzy(p,s,shirt,shorts,skin,goalkeeper);break;
    case 'down':lying(p,s,shirt,shorts,skin,goalkeeper,false);break;
    case 'roll':lying(p,s,shirt,shorts,skin,goalkeeper,true);break;
    case 'onmate':stacked(p,s,shirt,shorts,skin,goalkeeper,true);break;
    case 'under':stacked(p,s,shirt,shorts,skin,goalkeeper,false);break;
  }
  // Solo se comparte la geometría, no la identidad. El centro de la cabeza
  // sigue viniendo del retrato de cada una de las 90 figuras.
  const result=p.toSprite();
  spriteCache.set(cacheKey,result);
  return result;
}
