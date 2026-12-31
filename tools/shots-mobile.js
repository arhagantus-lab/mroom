// tools/shots-mobile.js — скриншоты страниц в узком вьюпорте.
// Chrome при --window-size может вёрстывать шире окна, поэтому страница
// грузится в iframe заданной ширины: медиазапросы внутри iframe работают
// от его ширины, и мы видим ровно мобильную вёрстку.
//
//   node tools/shots-mobile.js index.html catalog.html  (ширина из MOBILE_W, по умолчанию 390)

const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const dir = path.resolve(__dirname, '..');
const outDir = path.join(__dirname, '_shots');
const W = Number(process.env.MOBILE_W || 390);
const H = Number(process.env.SHOT_H || 2400);
fs.mkdirSync(outDir, { recursive: true });

process.argv.slice(2).forEach((p) => {
  const wrap = path.join(outDir, 'wrap-m-' + p);
  fs.writeFileSync(wrap,
    '<!doctype html><meta charset="utf-8">' +
    '<style>html,body{margin:0;background:#fff}iframe{display:block;width:' + W + 'px;height:' + H +
    'px;border:0}</style>' +
    '<iframe id="f" src="' + pathToFileURL(path.join(dir, p)).href + '"></iframe>' +
    '<script>' +
    'document.getElementById("f").addEventListener("load",function(){' +
    'var d=this.contentDocument;if(!d)return;' +
    'd.querySelectorAll(".reveal").forEach(function(e){e.style.opacity="1";e.style.transform="none";e.classList.add("is-in")});' +
    '});' +
    '</script>');

  const file = path.join(outDir, 'm-' + p.replace(/\.html$/, '') + '.png');
  if (fs.existsSync(file)) fs.unlinkSync(file);
  execFileSync(CHROME, [
    '--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run',
    '--allow-file-access-from-files',
    '--window-size=' + (W + 20) + ',' + H,
    '--virtual-time-budget=8000',
    '--screenshot=' + file,
    pathToFileURL(wrap).href,
  ], { stdio: ['ignore', 'ignore', 'pipe'] });
  fs.unlinkSync(wrap);
  console.log(p, '@' + W, '->', fs.existsSync(file) ? (fs.statSync(file).size / 1024).toFixed(0) + ' KB' : 'НЕ СОЗДАН');
});
