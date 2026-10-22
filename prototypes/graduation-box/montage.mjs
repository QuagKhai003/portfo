import { chromium } from 'file:///C:/Users/quang/Code/portfolio-website/node_modules/playwright/index.mjs'
import fs from 'fs'
const [dir, out, ...names] = process.argv.slice(2)
const imgs = names.map(n => `<figure><img src="data:image/png;base64,${fs.readFileSync(dir + '/' + n).toString('base64')}"><figcaption>${n}</figcaption></figure>`).join('')
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1600, height: 1000 } })
await p.setContent(`<style>body{margin:0;background:#222;display:grid;grid-template-columns:repeat(3,1fr);gap:6px;color:#fff;font:12px sans-serif}img{width:100%}figure{margin:0}</style>${imgs}`)
await p.screenshot({ path: out, fullPage: true }); await b.close()
