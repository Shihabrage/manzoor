import { readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const args = new Set(process.argv.slice(2));
const isRemote = args.has('--remote');
const bucketName = process.env.R2_BUCKET_NAME || 'manzoor-media';
const sourceDir = path.resolve(process.cwd(), 'public/images');
const keyPrefix = (process.env.R2_KEY_PREFIX || 'images').replace(/^\/+|\/+$/g, '');

const MIME_BY_EXT = {
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.gif': 'image/gif',
};

function collectFiles(dir, baseDir = dir) {
  const results = [];
  for (const entry of readdirSync(dir)) {
    const fullPath = path.join(dir, entry);
    const stats = statSync(fullPath);
    if (stats.isDirectory()) {
      results.push(...collectFiles(fullPath, baseDir));
    } else {
      const rel = path.relative(baseDir, fullPath).replace(/\\/g, '/');
      results.push({ fullPath, rel, size: stats.size });
    }
  }
  return results;
}

const files = collectFiles(sourceDir);
const wranglerJs = path.resolve(process.cwd(), 'node_modules/wrangler/bin/wrangler.js');

let totalBytes = 0;
console.log(`Uploading ${files.length} asset(s) to R2 bucket "${bucketName}" (${isRemote ? 'remote' : 'local'})...`);

for (const file of files) {
  const ext = path.extname(file.fullPath).toLowerCase();
  const contentType = MIME_BY_EXT[ext] || 'application/octet-stream';
  const objectKey = keyPrefix ? `${keyPrefix}/${file.rel}` : file.rel;
  totalBytes += file.size;

  const cmdArgs = [
    wranglerJs,
    'r2',
    'object',
    'put',
    `${bucketName}/${objectKey}`,
    '--file',
    file.fullPath,
    '--content-type',
    contentType,
    '--cache-control',
    'public, max-age=31536000, immutable',
    isRemote ? '--remote' : '--local',
  ];

  execFileSync(process.execPath, cmdArgs, {
    stdio: 'inherit',
  });
}

const mb = (totalBytes / (1024 * 1024)).toFixed(2);
console.log(`Done. Uploaded ${files.length} file(s) (${mb} MB of 10,240 MB R2 free tier).`);
