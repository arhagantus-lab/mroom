// tools/fetch-fonts.js — скачивает шрифты Google Fonts в assets/fonts
// и собирает assets/css/fonts.css с локальными @font-face.
//
// Нужно один раз (или при смене набора шрифтов): node tools/fetch-fonts.js
// После этого сайт работает без интернета и не грузит внешние ресурсы.

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const FONT_DIR = path.join(ROOT, 'assets', 'fonts');
const CSS_OUT = path.join(ROOT, 'assets', 'css', 'fonts.css');

const API = 'https://fonts.googleapis.com/css2?family=Playfair+Display:wght@500;600;700&family=Inter:wght@400;500;600&display=swap';
const KEEP = ['latin', 'latin-ext', 'cyrillic', 'cyrillic-ext'];
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36';

const slug = (s) => s.toLowerCase().replace(/\s+/g, '-');

async function main() {
  fs.mkdirSync(FONT_DIR, { recursive: true });
  fs.mkdirSync(path.dirname(CSS_OUT), { recursive: true });

  const css = await (await fetch(API, { headers: { 'User-Agent': UA } })).text();

  const blocks = css.split('@font-face').slice(1);
  const out = [
    '/* Сгенерировано tools/fetch-fonts.js — локальные копии Google Fonts.',
    '   Пересобрать: node tools/fetch-fonts.js */',
    ''
  ];
  let saved = 0;

  for (const raw of blocks) {
    const comment = (raw.match(/\/\*\s*([a-z-]+)\s*\*\//) || [])[1] || '';
    const family = (raw.match(/font-family:\s*'([^']+)'/) || [])[1];
    const weight = (raw.match(/font-weight:\s*(\d+)/) || [])[1] || '400';
    const style = (raw.match(/font-style:\s*(\w+)/) || [])[1] || 'normal';
    const url = (raw.match(/url\((https:[^)]+\.woff2)\)/) || [])[1];
    const range = (raw.match(/unicode-range:\s*([^;]+);/) || [])[1];
    if (!family || !url) continue;
    if (!KEEP.includes(comment)) continue;

    const file = `${slug(family)}-${weight}-${comment}.woff2`;
    const target = path.join(FONT_DIR, file);
    if (!fs.existsSync(target)) {
      const buf = Buffer.from(await (await fetch(url, { headers: { 'User-Agent': UA } })).arrayBuffer());
      fs.writeFileSync(target, buf);
      saved++;
      console.log('  + asset/img/../fonts/' + file, (buf.length / 1024).toFixed(0) + ' KB');
    }

    out.push('@font-face {');
    out.push(`  font-family: '${family}';`);
    out.push(`  font-style: ${style};`);
    out.push(`  font-weight: ${weight};`);
    out.push('  font-display: swap;');
    out.push(`  src: url('../fonts/${file}') format('woff2');`);
    if (range) out.push(`  unicode-range: ${range.trim()};`);
    out.push('}');
    out.push('');
  }

  fs.writeFileSync(CSS_OUT, out.join('\r\n'), 'utf8');
  console.log(`Скачано новых файлов: ${saved}. Правил в fonts.css: ${out.filter((l) => l === '}').length}`);
}

main().catch((e) => { console.error('ERR', e && e.message); process.exit(1); });
