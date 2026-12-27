// Junta el prototipo en un solo HTML para abrirlo en el teléfono: node empaquetar.mjs salida.html
import { readFileSync, writeFileSync } from "node:fs";
const aca = new URL("./", import.meta.url), leer = (f) => readFileSync(new URL(f, aca));
const b64 = (tipo, f) => `data:${tipo};base64,${leer(f).toString("base64")}`;
let css = leer("estilo.css").toString();
css = css.replace(/url\(\/demo-app\/(\w+\.woff2)\)/g, (_, f) => `url(${b64("font/woff2", "../../../public/demo-app/" + f)})`).replace(/url\(img\/tela\.webp\)/g, "var(--tela)");
css = `:root{--tela:url(${b64("image/webp", "img/tela.webp")})}` + css;
let js = leer("tienda.js").toString();
const ids = [...js.matchAll(/^ {2}\["(\w+)"/gm)].map((m) => m[1]);
js = `const IMG=${JSON.stringify(Object.fromEntries(ids.map((i) => [i, b64("image/webp", `img/${i}.webp`)])))};\n` + js.replace("img/${p.id}.webp", "${IMG[p.id]}");
const html = leer("index.html").toString().replace('<link rel="stylesheet" href="estilo.css">', () => `<style>${css}</style>`).replace('<script src="tienda.js"></script>', () => `<script>${js}</script>`);
writeFileSync(process.argv[2], html);
console.log(ids.length, "productos,", Math.round(html.length / 1024), "KB");
