/**
 * QA visual de TODO EL PLANTEL. Genera un atlas de 90 personajes × dos
 * reacciones maestras, sin transformar la cara de un compañero.
 *
 * Requiere: npm ci; npm install --no-save playwright@1.58.2;
 * npx playwright install chromium; node tools/visual-master-90.mjs
 */
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

const out=path.resolve('artifacts/master-90');
await mkdir(out,{recursive:true});
const server=spawn('npm',['run','dev','--','--host','127.0.0.1','--port','4174','--strictPort'],{
  stdio:'pipe',env:process.env,detached:true
});
let logs='';
server.stdout.on('data',d=>logs+=d.toString());
server.stderr.on('data',d=>logs+=d.toString());
let browser;
try{
  let ready=false;
  for(let i=0;i<100;i++){
    if(server.exitCode!==null)throw new Error(logs);
    try{const r=await fetch('http://127.0.0.1:4174/?lab');if(r.ok){ready=true;break}}catch{/* starting */}
    await new Promise(r=>setTimeout(r,200));
  }
  if(!ready)throw new Error('Vite no responde: '+logs);
  browser=await chromium.launch({headless:true});
  const page=await browser.newPage({viewport:{width:1920,height:900},deviceScaleFactor:1});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:4174/?lab',{waitUntil:'networkidle'});
  const result=await page.evaluate(async()=>{
    const [{masterSpecialSprite,MASTER_SPECIALS},{laminaFor},{FACE_IDENTITIES},{KITS_V09}]=await Promise.all([
      import('/src/render/master-sprites.ts'),
      import('/src/render/lamina.ts'),
      import('/src/render/rostros.ts'),
      import('/src/render/poses.ts')
    ]);
    const positions=['ARQ','DEF','VOL','ENG','DEL'];
    const teams=[...new Set(Object.keys(FACE_IDENTITIES).map(key=>key.split(':')[0]))];
    if(teams.length!==18)throw new Error('Se esperaban 18 equipos');
    const W=1690,H=teams.length*168+56;
    const sheet=document.createElement('canvas');
    sheet.id='master-90-sheet';sheet.width=W;sheet.height=H;
    sheet.style.cssText='display:block;width:1690px;height:'+H+'px;margin:0;background:#101a2b';
    const ctx=sheet.getContext('2d');
    if(!ctx)throw new Error('Canvas 2D no disponible');
    ctx.fillStyle='#101a2b';ctx.fillRect(0,0,W,H);
    ctx.fillStyle='#fff';ctx.font='bold 22px sans-serif';
    ctx.fillText('KUNG FOOTBALL — LOS 90 FUTBOLISTAS · GOLPE / ELECTROCUTADO',16,29);
    ctx.fillStyle='#a8c5de';ctx.font='14px sans-serif';
    ctx.fillText('Cada par usa el cuerpo maestro y el rostro individual. Electro: cuadro 1 de 3.',16,48);
    let tested=0,distinct=0,full=0;const records=[];
    const colors={};
    for(let ti=0;ti<teams.length;ti++){
      const team=teams[ti],y0=56+ti*168;
      ctx.fillStyle=ti%2===0?'#22354b':'#192b3f';ctx.fillRect(0,y0,W,168);
      ctx.fillStyle='#e0e8ed';ctx.font='bold 17px sans-serif';
      ctx.fillText(team.toUpperCase(),10,y0+25);
      for(let pi=0;pi<positions.length;pi++){
        const pos=positions[pi],key=team+':'+pos,face=laminaFor(team,pos),ref=FACE_IDENTITIES[key];
        if(!face||!ref)throw new Error('Falta personaje '+key);
        const kit=KITS_V09[team],sprites=[];
        for(const pose of MASTER_SPECIALS){
          const s=masterSpecialSprite(face,key,pose,kit,pos==='ARQ');
          if(s.px.length!==s.w*s.h)throw new Error('Dimensión incorrecta '+key+':'+pose);
          if(s.w!==40||s.h!==38)throw new Error('Dimensión inesperada '+key+':'+pose);
          sprites.push({pose,s});full++;
        }
        const impact=sprites[0].s,electro=sprites[1].s;
        if(impact.px===electro.px)throw new Error('Golpe y electro iguales: '+key);
        distinct++;
        if(!electro.pal.includes('#fff52a')||!electro.pal.includes('#fdfbf5'))
          throw new Error('Faltan rayos o esqueleto: '+key);
        const electro1=masterSpecialSprite(face,key,'electro',kit,pos==='ARQ',1);
        const electro2=masterSpecialSprite(face,key,'electro',kit,pos==='ARQ',2);
        if(electro1.px===electro.px||electro2.px===electro.px||electro2.px===electro1.px)
          throw new Error('Faltan tres cuadros distintos: '+key);
        for(let mode=0;mode<2;mode++){
          const sprite=mode===0?impact:electro,x0=158+pi*303+mode*146;
          ctx.fillStyle=mode===0?'#bbdce0':'#fff0b5';ctx.fillRect(x0,y0+3,141,139);
          const sCanvas=document.createElement('canvas');sCanvas.width=sprite.w;sCanvas.height=sprite.h;
          const sc=sCanvas.getContext('2d');if(!sc)throw new Error('Sin ctx');
          for(let y=0;y<sprite.h;y++)for(let x=0;x<sprite.w;x++){
            const n=sprite.px.charCodeAt(y*sprite.w+x)-48;
            if(n>0){sc.fillStyle=sprite.pal[n-1];sc.fillRect(x,y,1,1);}
          }
          ctx.imageSmoothingEnabled=false;
          ctx.drawImage(sCanvas,x0+12,y0+7,sprite.w*2.8,sprite.h*2.8);
          ctx.fillStyle='#121a25';ctx.font='11px sans-serif';
          ctx.fillText((mode===0?'GOLPE':'ELECTRO')+' · '+pos,x0+5,y0+132);
        }
        ctx.fillStyle='#fff';ctx.font='12px sans-serif';
        ctx.fillText(ref.reference,158+pi*303,y0+155);
        records.push({key,reference:ref.reference,headUnique:face.px.length,poses:MASTER_SPECIALS.length,electroFrames:3});
        tested++;
      }
    }
    const canvas=document.querySelector('main');
    if(!canvas)throw new Error('Laboratorio sin main');
    document.body.replaceChildren(sheet);
    return {tested,full,distinct,teams:teams.length,records,width:W,height:H};
  });
  if(result.tested!==90||result.full!==630||result.distinct!==90)throw new Error('Cobertura incompleta '+JSON.stringify(result));
  if(errors.length)throw new Error('Errores JS '+errors.join('\n'));
  // El runner puede capturar 900 píxeles y dejar el resto negro si el canvas
  // excede la ventana. Extender viewport para renderizar TODAS las 18 filas.
  await page.setViewportSize({width:1800,height:result.height+20});
  await page.locator('#master-90-sheet').screenshot({path:path.join(out,'golpe-electro-90.png'),timeout:60000});
  await writeFile(path.join(out,'reporte-maestro-90.json'),JSON.stringify({...result,javascriptErrors:errors},null,2));
  console.log('OK: '+result.tested+' futbolistas, '+result.full+' sprites especiales, tres cuadros eléctricos cada uno, sin errores JS.');
}finally{
  if(browser)await browser.close();
  try{if(server.pid)process.kill(-server.pid,'SIGTERM');}catch{/* ya finalizó */}
  server.stdout.destroy();server.stderr.destroy();
}
