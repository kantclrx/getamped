# python3 ../tools/photo-sheet.py <ของ หรือ ของ,ร่าง> <ฉาก,ฉาก> <ไฟล์ออก>   ใส่สองชื่อ = วางเทียบกันทีละแถว
import sys
from PIL import Image,ImageDraw
its=sys.argv[1].split(','); rows=[(s,it) for s in sys.argv[2].split(',') for it in its]; W=Image.new('RGB',(4*480,len(rows)*248)); d=ImageDraw.Draw(W)
for r,(s,it) in enumerate(rows):
    for c in range(4): W.paste(Image.open(f'mv_{it}_{s}_{c}.png').convert('RGB').resize((480,248)),(c*480,r*248))
    d.text((6,r*248+6),f'{s} {it}',fill='black')
W.save(sys.argv[3])
