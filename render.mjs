import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const ROOT = '/home/vhhg/workspace/www/promotion';
const TEMPLATES_DIR = path.join(ROOT, 'templates');
const OUTPUT_DIR = path.join(ROOT, 'output');

fs.mkdirSync(OUTPUT_DIR, { recursive: true });

const files = process.argv.slice(2).length
  ? process.argv.slice(2)
  : fs.readdirSync(TEMPLATES_DIR).filter((f) => f.endsWith('.html')).sort();

for (const file of files) {
  const htmlPath = path.isAbsolute(file) ? file : path.join(TEMPLATES_DIR, file);
  const name = path.basename(htmlPath, '.html');
  const outPath = path.join(OUTPUT_DIR, `${name}.png`);
  const url = pathToFileURL(htmlPath).href;

  execFileSync(
    'google-chrome',
    [
      '--headless=new',
      '--disable-gpu',
      '--no-sandbox',
      '--hide-scrollbars',
      '--force-device-scale-factor=1',
      '--window-size=1200,1600',
      '--virtual-time-budget=2000',
      `--screenshot=${outPath}`,
      url,
    ],
    { stdio: 'inherit' }
  );

  const stat = fs.statSync(outPath);
  console.log(`Rendered ${outPath} (${Math.round(stat.size / 1024)} KB)`);
}
