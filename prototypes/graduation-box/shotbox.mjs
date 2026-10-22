import { chromium } from 'file:///C:/Users/quang/Code/portfolio-website/node_modules/playwright/index.mjs'
const [file, outDir, ...times] = process.argv.slice(2)
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const p = await b.newPage({ viewport: { width: 1000, height: 640 } })
const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0, 300)) })
await p.goto('file:///' + file)
await p.evaluate(() => { gsap.ticker.lagSmoothing(0); gsap.globalTimeline.timeScale(8) })
await p.mouse.move(560, 300)
await p.waitForFunction(() => window.__box?.state === 'armed', null, { timeout: 300000 })
await p.evaluate(() => { const m = window.__box.master; m.pause(); m.time(0.2) })
await p.waitForTimeout(1500); await p.screenshot({ path: `${outDir}/box-armed.png`, timeout: 120000 }); console.log('armed', JSON.stringify(errs))
if (times.length) {
  await p.keyboard.press('Tab')   // not used; open via exposed hook below
  await p.evaluate(() => document.getElementById('kbOpen').click())
  await p.waitForFunction(() => window.__box.state === 'opening', null, { timeout: 60000 })
  for (const t of times) {
    await p.evaluate((t) => { const m = window.__box.master; m.pause(); m.time(+t, false) }, t)
    await p.waitForTimeout(2000); await p.screenshot({ path: `${outDir}/box-t${t}.png`, timeout: 120000 }); console.log('t', t)
  }
}
console.log(JSON.stringify(errs))
await b.close()
