import sys,glob,os
from PIL import Image,ImageDraw
it=sys.argv[1]; slots=sys.argv[2].split(','); W=Image.new('RGB',(4*480,len(slots)*248)); d=ImageDraw.Draw(W)
for r,s in enumerate(slots):
    for c in range(4): W.paste(Image.open(f'mv_{it}_{s}_{c}.png').convert('RGB').resize((480,248)),(c*480,r*248))
    d.text((6,r*248+6),s,fill='black')
W.save(sys.argv[3])
