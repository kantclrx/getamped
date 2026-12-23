// ถ่ายไอคอนเว็บจากตัวละครจริงในเกม   node tools/icon.cjs   (ต้องหา playwright เจอ และตัวเสิร์ฟต้องหา ws เจอ)
const { chromium } = require('playwright'), path = require('path'), fs = require('fs'), dir = path.join(__dirname, '../icons/');
(async () => {
  const { serve } = await import('../server/node.mjs'), S = await serve(), b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 512, height: 512 } });
  await p.route(/googleapis|gstatic/, r => r.abort()); await p.goto('http://localhost:' + S.port); await p.waitForSelector('body.ready', { timeout: 60000 });
  const pic = await p.evaluate(() => { punchLab.manual(true); const f = punchLab.faces; return new f.constructor(f.gl, f.geo, 640).get('glove', 4); }); fs.mkdirSync(dir, { recursive: true });
  for (const [name, n, k] of [['icon-192', 192, 1], ['icon-512', 512, 1], ['icon-mask-512', 512, .8]]) { await p.setViewportSize({ width: n, height: n }); await p.setContent(`<body style="margin:0;background:radial-gradient(circle at 50% 42%,#ff8f5a 0 18%,#e3243b 48%,#4a1a6a 100%);overflow:hidden"><img src="${pic}" style="position:absolute;width:${k * 128}%;left:${50 - k * 64}%;top:${k === 1 ? -6 : 2}%">`); await p.screenshot({ path: dir + name + '.png' }); }
  await b.close(); await S.stop(); console.log(fs.readdirSync(dir).map(f => f + ' ' + fs.statSync(dir + f).size).join(', '));
})().catch(e => { console.log('FAIL', e.message.slice(0, 300)); process.exit(1); });
