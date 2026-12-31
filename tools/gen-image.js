// tools/gen-image.js — генерация и апскейл изображений через ProxyAPI.
//
// Ключ берётся НЕ из файла с секретом, а из конфига opencode (providers.proxyapi.settings.apiKey).
//
// Примеры:
//   node tools/gen-image.js --in image.jpg --out assets/table-2x.png --aspect 3:2 --size 2K \
//     --prompt "Faithful high-resolution enhancement of this product photo..."
//
//   node tools/gen-image.js --out assets/scene.png --aspect 1:1 --size 2K --prompt "Interior scene ..."
//
// Модель по умолчанию: gemini-nano-banana-3 (Gemini image через /v1beta/models/<model>:generateContent).
// Переопределить: --model gemini-2.5-flash-image

const fs = require('fs');
const path = require('path');

const CONFIG_PATH = process.env.OPENCODE_CONFIG || 'C:/Users/Archibald/.config/opencode/opencode.json';

function arg(name, def) {
  const i = process.argv.indexOf('--' + name);
  return i > -1 && process.argv[i + 1] ? process.argv[i + 1] : def;
}

function loadKey() {
  if (process.env.PROXYAPI_KEY) return process.env.PROXYAPI_KEY.trim();
  const cfg = JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8'));
  return cfg.providers.proxyapi.settings.apiKey.trim();
}

function mimeOf(file) {
  const e = path.extname(file).toLowerCase();
  return e === '.png' ? 'image/png' : e === '.webp' ? 'image/webp' : 'image/jpeg';
}

async function main() {
  const prompt = arg('prompt');
  if (!prompt) throw new Error('нужен --prompt "..."');

  const input = arg('in');
  const out = path.resolve(arg('out', 'assets/out.png'));
  const aspect = arg('aspect', '1:1');
  const size = arg('size', '2K');
  const model = arg('model', 'gemini-nano-banana-3');
  const background = arg('background'); // напр. TRANSPARENT
  const key = loadKey();

  if (input && !fs.existsSync(input)) throw new Error('нет входного файла ' + input);
  fs.mkdirSync(path.dirname(out), { recursive: true });

  const parts = [{ text: prompt }];
  if (input) {
    parts.push({
      inlineData: {
        mimeType: mimeOf(input),
        data: fs.readFileSync(input).toString('base64'),
      },
    });
  }

  const generationConfig = {
    responseModalities: ['IMAGE'],
    thinkingConfig: { thinkingLevel: 'MINIMAL' },
    imageConfig: { aspectRatio: aspect, imageSize: size },
  };
  if (background) generationConfig.imageConfig.background = background;

  const url = 'https://api.proxyapi.ru/v1beta/models/' + model + ':generateContent';
  const t0 = Date.now();
  const r = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
    body: JSON.stringify({ contents: [{ parts }], generationConfig }),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) {
    console.error('HTTP', r.status, JSON.stringify(j).slice(0, 1200));
    process.exit(1);
  }

  const cand = (j.candidates && j.candidates[0]) || {};
  const cparts = (cand.content && cand.content.parts) || [];
  const img = cparts.find((p) => p.inlineData);
  const u = j.usageMetadata || {};
  const secs = ((Date.now() - t0) / 1000).toFixed(0);
  console.log(`ok за ${secs}s | модель ${model} | tokens ${u.totalTokenCount}`);
  for (const p of cparts) if (p.text) console.log('text:', p.text.slice(0, 400));
  if (cand.finishReason && cand.finishReason !== 'STOP') console.log('finishReason:', cand.finishReason);
  if (!img) {
    console.error('NO IMAGE:', JSON.stringify(j).slice(0, 1200));
    process.exit(1);
  }

  fs.writeFileSync(out, Buffer.from(img.inlineData.data, 'base64'));
  console.log('saved', out, fs.statSync(out).size, 'bytes');
}

main().catch((e) => {
  console.error('ERR', e && e.message);
  process.exit(1);
});
