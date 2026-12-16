import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const rootDir = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
);
const distIndexPath = path.join(rootDir, 'dist', 'index.html');

if (!fs.existsSync(distIndexPath)) {
  console.error('dist/index.html not found. Run `npm run build` first.');
  process.exit(1);
}

const html = fs.readFileSync(distIndexPath, 'utf8');
const inlineScripts = [];
const scriptRe = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;
let match;
while ((match = scriptRe.exec(html)) !== null) {
  const attrs = match[1];
  const isExternal = /\bsrc\s*=/i.test(attrs);
  const isJsonLd = /\btype\s*=\s*["']application\/ld\+json["']/i.test(attrs);
  if (!isExternal && !isJsonLd) {
    inlineScripts.push(match[2]);
  }
}

if (inlineScripts.length !== 1) {
  console.error(
    `Expected exactly 1 executable inline script in dist/index.html, found ${inlineScripts.length}.`,
  );
  process.exit(1);
}

const hash = `sha256-${crypto.createHash('sha256').update(inlineScripts[0], 'utf8').digest('base64')}`;
const hashToken = `'${hash}'`;

function updateCsp(content, filePath) {
  if (!/script-src\s+'self'/.test(content)) {
    throw new Error(`Missing script-src 'self' in ${filePath}`);
  }
  if (/script-src\s+'self'\s+'sha256-[^']+'/.test(content)) {
    return content.replace(
      /script-src\s+'self'\s+'sha256-[^']+'/,
      `script-src 'self' ${hashToken}`,
    );
  }
  return content.replace(
    /script-src\s+'self'/,
    `script-src 'self' ${hashToken}`,
  );
}

for (const relPath of ['public/_headers', 'vercel.json']) {
  const fullPath = path.join(rootDir, relPath);
  const current = fs.readFileSync(fullPath, 'utf8');
  const updated = updateCsp(current, relPath);
  if (updated !== current) {
    fs.writeFileSync(fullPath, updated, 'utf8');
    console.log(`Updated ${relPath} -> ${hashToken}`);
  } else {
    console.log(`Unchanged ${relPath} (${hashToken})`);
  }
}
