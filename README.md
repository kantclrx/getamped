# getamped

เกมตีกันกับเพื่อนแนว GetAmped เล่นบนเบราว์เซอร์ได้ทั้งมือถือและคอม

## เปิดเล่น
เปิดโฟลเดอร์นี้ด้วยเว็บเซิร์ฟเวอร์อะไรก็ได้ เช่น `python3 -m http.server` แล้วเข้า `http://localhost:8000` ไม่ต้องติดตั้งหรือ build

## โครง
- `index.html` หน้าจอและปุ่ม
- `js/sim.js`, `js/moves.js` กติกาและตารางท่า แยกจากภาพ เดิน 60 ครั้งต่อวินาที
- `js/bot.js` บอต
- `js/main.js`, `js/fx.js`, `js/zones.js`, `js/rig.js`, `js/pose.js`, `js/world.js`, `js/look.js`, `js/sound.js` ภาพและเสียง
- `js/kits/` ของรุ่นใหม่ หนึ่งชิ้นหนึ่งไฟล์ วิธีเพิ่มและด่านคุณภาพอยู่ใน `docs/kits.md`
- `js/net.js`, `js/room.js`, `js/online.js`, `js/dmath.js`, `js/fakeroom.js` สู้กับเพื่อนผ่านเน็ต (กำลังทดสอบ)
- `vendor/` three.js 0.180.0 (MIT)
- `tools/` สคริปต์วัดสมดุลและถ่ายภาพท่า

## ทดสอบ
`node --test test/*.mjs`
วัดสมดุล: `node tools/balance.mjs cam umb hard hard`

## สถานะ
- ด่าน 1 (สู้กับบอต) ผ่านแล้ว: นวม ร่ม ลำโพง
- กล้องและตัวละคร 4 แบบ: ทำแล้ว รอลองบนมือถือจริง
- ด่าน 2 (สู้กับเพื่อน 1 คน): ทดสอบแค่แบบจำลอง ยังไม่ได้ลองผ่านเน็ตมือถือจริง
