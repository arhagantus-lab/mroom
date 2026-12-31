// tools/shots.js — служебные скриншоты страниц через headless Chrome.
// Нужны только для проверки вёрстки: node tools/shots.js index.html catalog.html
// Файлы кладутся в tools/_shots/.
//
// Страница грузится в iframe заданной ширины, и перед снимком принудительно
// раскрываются блоки с анимацией появления (.reveal) — иначе на полном
// скриншоте содержимое ниже первого экрана выглядит пустым.

const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const dir = path.resolve(__dirname, '..');
const outDir = path.join(__dirname, '_shots');
fs.mkdirSync(outDir, { recursive: true });

const pages = process.argv.slice(2);
const WIDTH = Number(process.env.SHOT_W || 1440);
const HEIGHT = Number(process.env.SHOT_H || 2600);

pages.forEach((p) => {
  const wrap = path.join(outDir, 'wrap-' + p);
  fs.writeFileSync(wrap,
    '<!doctype html><meta charset="utf-8">' +
    '<style>html,body{margin:0;background:#fff}iframe{display:block;width:' + WIDTH +
    'px;height:' + HEIGHT + 'px;border:0}</style>' +
    '<iframe id="f" src="' + pathToFileURL(path.join(dir, p)).href + '"></iframe>' +
    '<script>' +
    'document.getElementById("f").addEventListener("load",function(){' +
    'var d=this.contentDocument;if(!d)return;' +
    'd.documentElement.classList.remove("no-js");d.documentElement.classList.add("js");' +
    'd.querySelectorAll(".reveal").forEach(function(e){e.style.opacity="1";e.style.transform="none";e.classList.add("is-in")});' +
    '});' +
    '</script>');

  const file = path.join(outDir, p.replace(/\.html$/, '') + '.png');
  if (fs.existsSync(file)) fs.unlinkSync(file);
  execFileSync(CHROME, [
    '--headless=new',
    '--disable-gpu',
    '--hide-scrollbars',
    '--no-first-run',
    '--no-default-browser-check',
    '--allow-file-access-from-files',
    '--window-size=' + WIDTH + ',' + HEIGHT,
    '--virtual-time-budget=8000',
    '--screenshot=' + file,
    pathToFileURL(wrap).href,
  ], { stdio: ['ignore', 'ignore', 'pipe'] });
  fs.unlinkSync(wrap);
  console.log(p, '->', fs.existsSync(file) ? (fs.statSync(file).size / 1024).toFixed(0) + ' KB' : 'НЕ СОЗДАН');
});
