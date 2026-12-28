// Genera una versión de un solo archivo HTML (Nanolu.html) a partir de dist/,
// para poder abrir el juego con doble clic sin servidor local.
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const dist = path.join(root, 'dist');
const htmlPath = path.join(dist, 'index.html');

if (!fs.existsSync(htmlPath)) {
  console.error('No existe dist/index.html. Ejecuta primero "vite build".');
  process.exit(1);
}

let html = fs.readFileSync(htmlPath, 'utf8');
let inlinedCss = 0;
let inlinedJs = 0;

// CSS
html = html.replace(/<link\b[^>]*rel="stylesheet"[^>]*>/g, (tag) => {
  const m = tag.match(/href="\.?\/?(assets\/[^"]+\.css)"/);
  if (!m) return tag;
  const css = fs.readFileSync(path.join(dist, m[1]), 'utf8');
  inlinedCss++;
  return `<style>\n${css}\n</style>`;
});

// JS de módulo
html = html.replace(/<script\b[^>]*src="\.?\/?(assets\/[^"]+\.js)"[^>]*><\/script>/g, (tag, file) => {
  const js = fs.readFileSync(path.join(dist, file), 'utf8').replace(/<\/script>/gi, '<\\/script>');
  inlinedJs++;
  return `<script type="module">\n${js}\n</script>`;
});

// Precargas que ya no hacen falta
html = html.replace(/<link\b[^>]*rel="modulepreload"[^>]*>\s*/g, '');

// Favicon embebido
const faviconPath = path.join(dist, 'favicon.svg');
if (fs.existsSync(faviconPath)) {
  const fav = fs.readFileSync(faviconPath);
  const dataUri = `data:image/svg+xml;base64,${fav.toString('base64')}`;
  html = html.replace(/<link\b[^>]*rel="icon"[^>]*>/g, `<link rel="icon" type="image/svg+xml" href="${dataUri}" />`);
}

if (inlinedCss === 0 || inlinedJs === 0) {
  console.error(`No se pudieron incrustar los recursos (css=${inlinedCss}, js=${inlinedJs}). Revisa el HTML generado por Vite.`);
  process.exit(1);
}

const outDist = path.join(dist, 'Nanolu.html');
const outRoot = path.join(root, 'Nanolu.html');
fs.writeFileSync(outDist, html, 'utf8');
fs.writeFileSync(outRoot, html, 'utf8');
const kb = (Buffer.byteLength(html, 'utf8') / 1024).toFixed(1);
console.log(`Standalone listo: dist/Nanolu.html y Nanolu.html (${kb} KB, ${inlinedCss} CSS + ${inlinedJs} JS incrustados)`);
