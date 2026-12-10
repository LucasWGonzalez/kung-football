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
  // Grito realmente legible en la escala NES: boca desproporcionada,
  // dientes blancos y lengua rosa como en «Golpe (2)» del maestro.
  p.box(x+1,y+4,x+8,y+11,'#151117');
  p.box(x+2,y+5,x+7,y+5,'#fcfcf3');
  p.box(x+3,y+10,x+6,y+11,'#ff8174');
}
function skullEyes(p:PixelArt,x:number,y:number):void {
  p.box(x,y,x+4,y+3,'#0c0b11');p.box(x+8,y,x+12,y+3,'#0c0b11');
  p.put(x+2,y+1,'#ffffff');p.put(x+10,y+1,'#ffffff');
  p.line(x+4,y+6,x+8,y+6,1,'#111016');
  for(let i=0;i<4;i++)p.put(x+4+i,y+7,'#111016');
}
/** Cuerpo de impacto compacto: misma proporción de la lámina (cabeza enorme,
 * tronco corto, puños caricaturescos y piernas pequeñas). */
function torsoBody(p:PixelArt,shirt:string,shorts:string,skin:string,gloves:boolean):void {
  const fist=gloves?'#f6f3e9':skin;
  p.line(13,17,26,21,6,shirt);p.box(13,21,27,27,shirt);
  p.box(16,27,26,30,shorts);
  p.line(17,29,11,33,4,skin);p.line(26,29,31,33,4,skin);
  p.box(8,33,15,35,'#38383f');p.box(29,33,36,35,'#38383f');
  p.line(13,19,7,22,4,shirt);p.line(27,19,34,23,4,shirt);
  p.disc(5,22,3,3,fist);p.disc(35,22,3,3,fist);
}
function reactionBody(p:PixelArt,shirt:string,shorts:string,skin:string,gloves:boolean,variant:'impact2'|'zapLean'|'zapCrouch'|'zapRigid'):void {
  const fist=gloves?'#f6f3e9':skin;
  if(variant==='impact2'){
    // Golpe segundo: ambos brazos arriba, rodilla levantada como en la hoja.
    p.line(13,18,27,23,6,shirt);p.box(14,22,27,28,shirt);
    p.box(17,28,27,30,shorts);
    p.line(18,29,10,34,4,skin);p.line(27,29,33,29,4,skin);
    p.box(8,33,15,36,'#393941');p.box(31,28,37,31,'#393941');
    p.line(13,20,7,15,4,shirt);p.line(27,20,34,14,4,shirt);
    p.disc(6,13,3,4,fist);p.disc(35,13,3,4,fist);
  }else if(variant==='zapLean'){
    // Electro 1: desplomándose de costado, brazo atrasado y piernas abiertas.
    p.line(12,19,25,23,6,shirt);p.box(13,22,27,28,shirt);
    p.box(17,27,27,29,shorts);
    p.line(17,29,9,33,4,skin);p.line(26,28,31,33,4,skin);
    p.box(7,32,14,36,'#393941');p.box(29,32,36,35,'#393941');
    p.line(14,21,7,24,4,shirt);p.disc(5,25,3,3,fist);
    p.line(27,21,32,18,4,shirt);p.disc(34,17,3,3,fist);
  }else if(variant==='zapCrouch'){
    // Electro 2: encogido como un resorte al chocar.
    p.line(13,19,27,23,7,shirt);p.box(13,23,27,30,shirt);
    p.box(16,28,28,31,shorts);
    p.line(17,30,12,34,4,skin);p.line(26,30,32,34,4,skin);
    p.box(8,33,17,36,'#393941');p.box(29,33,37,36,'#393941');
    p.line(13,22,8,25,4,shirt);p.disc(7,26,3,3,fist);
    p.line(28,21,34,23,4,shirt);p.disc(35,22,3,3,fist);
  }else{
    // Electro 3: rígido, piernas a tierra, brazos doblados: silueta de rayos X.
    p.box(13,17,27,29,shirt);p.box(14,28,27,31,shorts);
    p.line(14,20,8,23,4,shirt);p.line(27,20,33,23,4,shirt);
    p.disc(7,24,3,3,fist);p.disc(34,24,3,3,fist);
    p.line(17,30,17,34,4,skin);p.line(25,30,26,34,4,skin);
    p.box(12,33,21,36,'#393941');p.box(23,33,32,36,'#393941');
  }
}
function startled(p:PixelArt,s:LaminaSprite,shirt:string,shorts:string,skin:string,gloves:boolean,electric:boolean,phase:number):void {
  if(electric){
    reactionBody(p,shirt,shorts,skin,gloves,
      phase%3===0?'zapLean':phase%3===1?'zapCrouch':'zapRigid');
  }else if(phase%2===1)reactionBody(p,shirt,shorts,skin,gloves,'impact2');
  else torsoBody(p,shirt,shorts,skin,gloves);
  p.silhouette();
  const headX=electric?(phase%3===1?9:8):phase%2===1?8:7;
  const headY=electric?(phase%3===1?3:1):phase%2===1?2:1;
  drawHead(p,s,headX,headY);
  // Preservar la forma de pelo y mandíbula del personaje, cambiando solo la
  // EXPRESIÓN del golpe: ojos abiertos y grito en píxeles gruesos.
  shockEyes(p,headX+13,headY+7);
  if(electric){
    // El esqueleto está pintado EN EL SPRITE. Los destellos de escena son extra.
    const cx=19,cy=23;
    p.box(cx-3,cy-3,cx+4,cy+5,'#fdfbf5');
    p.line(cx,cy-3,cx,cy+6,2,'#111017');
    p.line(cx-3,cy,cx+5,cy,1,'#111017');
    p.line(12,23,9,24,2,'#fdfbf5');
    p.line(27,22,32,24,2,'#fdfbf5');
    p.line(17,31,15,34,2,'#fdfbf5');
    p.line(25,31,27,34,2,'#fdfbf5');
    skullEyes(p,headX+12,headY+5);
    const sparks=phase%3===0?[[0,4],[35,3],[0,23],[37,24]]:
      phase%3===1?[[2,2],[34,0],[1,27],[35,27]]:
      [[0,1],[35,8],[0,28],[36,19]];
    for(const [x,y] of sparks)bolt(p,x,y);
    if(phase%3===2){
      p.box(11,1,14,1,'#fff52a');p.put(22,0,'#fff52a');
      p.box(30,17,34,18,'#fdfbf5');
    }
  }else{
    // Dos estallidos con forma de estrella, no dos simples puntos naranjas.
    for(const [x,y] of [[3,8],[36,7]]){
      p.disc(x,y,2,2,'#ffb322');
      p.line(x,y-4,x,y+4,1,'#ffb322');
      p.line(x-4,y,x+4,y,1,'#ffb322');
      p.put(x+3,y-3,'#ffb322');p.put(x-3,y+3,'#ffb322');
    }
    p.line(4,15,0,12,1,'#17131a');p.line(33,11,37,9,1,'#17131a');
  }
}
function dizzy(p:PixelArt,s:LaminaSprite,shirt:string,shorts:string,skin:string,gloves:boolean):void {
  torsoBody(p,shirt,shorts,skin,gloves);p.silhouette();drawHead(p,s,8,1);
  for(const [x,y] of [[20,8],[28,8]]){
    p.box(x,y,x+4,y+4,'#f5eee0');
    p.put(x+1,y+1,'#17151a');p.put(x+3,y+2,'#17151a');p.put(x+2,y+3,'#17151a');
  }
  for(const [x,y] of [[3,3],[14,0],[32,2]]){p.line(x,y,x+3,y,1,'#f6d900');p.line(x+3,y,x+3,y+3,1,'#f6d900');p.line(x+3,y+3,x,y+3,1,'#f6d900');}
}
function lying(p:PixelArt,s:LaminaSprite,shirt:string,shorts:string,skin:string,gloves:boolean,rolling:boolean):void {
  // Caído boca arriba / rodando: cuerpo acostado real, no personaje parado rotado.
  p.line(11,21,26,21,7,shirt);p.box(14,25,26,28,shorts);
  p.line(25,24,33,27,4,skin);p.box(31,26,38,29,'#393941');
  p.line(17,25,28,32,4,skin);p.box(27,31,36,34,'#393941');
  p.line(13,18,23,15,4,shirt);p.disc(23,14,3,3,gloves?'#ffffff':skin);
  p.silhouette();drawHead(p,s,0,7,rolling?1:0);
  if(rolling){p.line(3,2,10,1,1,'#17151a');p.line(15,3,20,7,1,'#17151a');}
}
function stacked(p:PixelArt,s:LaminaSprite,shirt:string,shorts:string,skin:string,gloves:boolean,top:boolean):void {
  if(top){
    p.line(12,20,25,22,6,shirt);p.box(15,23,27,27,shorts);
    p.line(18,27,15,34,4,skin);p.line(26,27,33,33,4,skin);
    p.line(13,20,6,25,4,skin);
    p.box(12,33,20,36,'#393941');p.box(30,32,37,35,'#393941');
    p.silhouette();drawHead(p,s,7,1);
  }else lying(p,s,shirt,shorts,skin,gloves,false);
}

/** Aplica franjas, banda, V, mitades y diagonal del club SOLO a la ropa.
 * No altera piel, pelo, mandíbula ni los huesos del electrocutado. */
function paintUniform(p:PixelArt,kit:Kit,goalkeeper:boolean):void {
  if(goalkeeper||kit.pattern==='plain'||kit.shirt===kit.trim)return;
  for(let y=20;y<=28;y++)for(let x=11;x<=29;x++){
    if(p.get(x,y)!==kit.shirt)continue;
    let accent=false;
    switch(kit.pattern){
      case 'band':accent=y>=23&&y<=25;break;
      case 'stripes':accent=x%5===0||x%5===1;break;
      case 'halves':accent=x>=21;break;
      case 'sash':accent=Math.abs((x-13)-(y-20)*1.5)<2;break;
      case 'vee':accent=Math.abs(Math.abs(x-20)-(29-y)*0.8)<1.5;break;
    }
    if(accent)p.put(x,y,kit.trim);
  }
}

const spriteCache=new Map<string,LaminaSprite>();
export function masterSpecialSprite(s:LaminaSprite,key:string,pose:MasterSpecial,kit:Kit,goalkeeper:boolean,phase=0):LaminaSprite {
  const cacheKey=key+':'+pose+':'+(pose==='electro'?phase%3:pose==='fall'?phase%2:0);
  const cached=spriteCache.get(cacheKey);if(cached)return cached;
  const p=new PixelArt(40,38);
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
  paintUniform(p,kit,goalkeeper);
  // Solo se comparte la geometría, no la identidad. El centro de la cabeza
  // sigue viniendo del retrato de cada una de las 90 figuras.
  const result=p.toSprite();
  spriteCache.set(cacheKey,result);
  return result;
}
