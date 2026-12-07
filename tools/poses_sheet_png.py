import json, sys
from PIL import Image, ImageDraw, ImageFont
d=json.load(open('/tmp/poses.json'))
S=5
poses=list(d['ARQ'].keys())
font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',14)
cw=42*S; ch=34*S
img=Image.new('RGB',(len(poses)*cw+20,5*ch+40),'#c4e4e9'); dr=ImageDraw.Draw(img)
for j,p in enumerate(poses): dr.text((10+j*cw,8),p,fill='#102040',font=font)
for i,pos in enumerate(['ARQ','DEF','VOL','ENG','DEL']):
  for j,p in enumerate(poses):
    g=d[pos][p]; ox=10+j*cw; oy=30+i*ch+(32-g['h'])*S
    for k,c in enumerate(g['px']):
      if c: x,y=k%g['w'],k//g['w']; dr.rectangle([ox+x*S,oy+y*S,ox+x*S+S-1,oy+y*S+S-1],fill=c)
img.save(sys.argv[1])
