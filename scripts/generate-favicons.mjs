// Genera los PNG de favicon requeridos por Google Search / Apple a partir de
// public/favicon.svg (marca CJC sobre fondo blanco).
//   - favicon-96x96.png   -> 96x96 px (múltiplo de 48px exigido por Google)
//   - apple-touch-icon.png -> 180x180 px
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { Resvg } from '@resvg/resvg-js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, '..');
const svg = readFileSync(resolve(root, 'public/favicon.svg'));

function render(size) {
  const resvg = new Resvg(svg, {
    fitTo: { mode: 'width', value: size },
    background: undefined,
  });
  return resvg.render().asPng();
}

writeFileSync(resolve(root, 'public/favicon-96x96.png'), render(96));
writeFileSync(resolve(root, 'public/apple-touch-icon.png'), render(180));

console.log('favicons generados: favicon-96x96.png (96x96), apple-touch-icon.png (180x180)');
