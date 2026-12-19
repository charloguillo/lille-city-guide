// Builds public/og.jpg (1200x630), the image shown when the link is shared
// (WhatsApp, iMessage, etc.). Run: node scripts/make-og.mjs
// It draws the real map (OpenFreeMap positron) with the places as pins.
import { createRequire } from "node:module"
import fs from "node:fs"
import http from "node:http"
import path from "node:path"

const require = createRequire(import.meta.url)
const React = require("react")
const { renderToStaticMarkup } = require("react-dom/server")
const L = require("lucide-react")
const { chromium } = require("playwright")

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..")
const places = JSON.parse(fs.readFileSync(path.join(root, "data/places.json"), "utf8"))

const ICON = {
  restaurant: L.UtensilsCrossed, cafe: L.Coffee, bar: L.Wine, shop: L.ShoppingBag,
  thrift: L.Shirt, gallery: L.Frame, museum: L.Landmark, walk: L.Footprints,
  viewpoint: L.Eye, local: L.Star, hotel: L.BedDouble,
}
const svg = (C, size = 16) =>
  renderToStaticMarkup(React.createElement(C, { size, strokeWidth: 1.75 }))
const icons = Object.fromEntries(Object.entries(ICON).map(([k, C]) => [k, svg(C)]))

// A few highlights in black (like "À faire" pins in the app).
const HIGHLIGHT = new Set(["restaurant", "museum", "thrift"])
const pts = places
  .filter((p) => p.category !== "hotel")
  .map((p, i) => ({ lat: p.lat, lng: p.lng, c: p.category, dark: HIGHLIGHT.has(p.category) && i % 3 === 0 }))

const count = pts.length
const html = `<!doctype html><html><head><meta charset="utf-8">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Inter:opsz,wght@14..32,400..600&family=Plus+Jakarta+Sans:wght@500;700;800&display=block" rel="stylesheet">
<link rel="stylesheet" href="/maplibre-gl.css">
<style>
  html,body{margin:0;width:1200px;height:630px;overflow:hidden;background:#fafaf9}
  #map{position:absolute;inset:0}
  .pin{width:30px;height:30px;border-radius:50%;display:grid;place-items:center;background:#fff;color:#57534e;
    box-shadow:0 1px 4px rgb(0 0 0/.14),0 0 0 1px #d6d3d1}
  .pin.dark{background:#0c0a09;color:#fff;box-shadow:0 2px 8px rgb(0 0 0/.3)}
  .fade{position:absolute;inset:0;pointer-events:none;
    background:linear-gradient(90deg,#fafaf9 0%,#fafaf9 34%,rgb(250 250 249/.92) 44%,rgb(250 250 249/0) 64%)}
  .card{position:absolute;left:72px;top:0;bottom:0;width:520px;display:flex;flex-direction:column;justify-content:center;
    font-family:Inter,sans-serif;color:#0c0a09}
  .kicker{font-size:22px;font-weight:500;letter-spacing:.14em;text-transform:uppercase;color:#78716c}
  h1{font-family:"Plus Jakarta Sans",sans-serif;font-weight:800;font-size:184px;line-height:.9;letter-spacing:-.045em;margin:18px 0 22px -6px}
  p{font-size:30px;line-height:1.3;margin:0;color:#44403c;max-width:500px}
  p b{color:#0c0a09;font-weight:600}
  .chips{display:flex;gap:10px;margin-top:34px}
  .chip{width:52px;height:52px;border-radius:50%;display:grid;place-items:center;background:#fff;color:#44403c;box-shadow:0 0 0 1px #d6d3d1}
  .chip svg{width:24px;height:24px}
  .chip.dark{background:#0c0a09;color:#fff;box-shadow:none}
</style></head><body>
<div id="map"></div><div class="fade"></div>
<div class="card">
  <div class="kicker">City guide · Week-end</div>
  <h1>Lille</h1>
  <p><b>${count} adresses</b> qu'on aime&nbsp;: cafés, estaminets, fripes, musées, balades.</p>
  <div class="chips">
    ${["restaurant", "cafe", "thrift", "museum", "bar", "walk"].map((k, i) =>
      `<div class="chip${i === 0 ? " dark" : ""}">${icons[k]}</div>`).join("")}
  </div>
</div>
<script type="module">
  import * as maplibregl from "/maplibre-gl.mjs";
  const pts = ${JSON.stringify(pts)}, icons = ${JSON.stringify(icons)};
  maplibregl.setWorkerUrl("/maplibre-gl-worker.mjs");
  const map = new maplibregl.Map({ container: "map", style: "https://tiles.openfreemap.org/styles/positron",
    center: [3.0475, 50.6355], zoom: 13.6, attributionControl: false, interactive: false, fadeDuration: 0 });
  map.on("load", () => {
    for (const p of pts) {
      const el = document.createElement("div");
      el.className = "pin" + (p.dark ? " dark" : "");
      el.innerHTML = icons[p.c];
      new maplibregl.Marker({ element: el }).setLngLat([p.lng, p.lat]).addTo(map);
    }
    map.once("idle", () => document.fonts.ready.then(() => (window.READY = true)));
  });
</script></body></html>`

const dist = path.join(root, "node_modules/maplibre-gl/dist")
const server = http.createServer((req, res) => {
  if (req.url === "/") return res.writeHead(200, { "content-type": "text/html" }).end(html)
  const file = path.join(dist, path.basename(req.url))
  if (!fs.existsSync(file)) return res.writeHead(404).end()
  const type = file.endsWith(".css") ? "text/css" : "text/javascript"
  res.writeHead(200, { "content-type": type }).end(fs.readFileSync(file))
}).listen(0)
const port = server.address().port

const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] })
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 })
page.on("console", (m) => console.log("page:", m.text()))
await page.goto(`http://localhost:${port}/`)
await page.waitForFunction(() => window.READY, null, { timeout: 60000 })
await page.waitForTimeout(500)
await page.screenshot({ path: path.join(root, "public/og.jpg"), type: "jpeg", quality: 88 })
await browser.close()
server.close()
console.log("wrote public/og.jpg")
