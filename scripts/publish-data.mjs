// Uploads public/data/ and data/manifest.json to the R2 data bucket under
// v/<content-hash>/, then records the release in data/release.json. Commit
// that file to point the site at the new release.
//
//   npm run data:publish               upload and record the release
//   npm run data:publish -- --dry-run  print what would be uploaded
//
// Needs Wrangler credentials: `wrangler login`, or CLOUDFLARE_API_TOKEN (R2
// edit) and CLOUDFLARE_ACCOUNT_ID. The bucket defaults to `ournations-data`.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const BUCKET = process.env.R2_BUCKET ?? 'ournations-data';
const SOURCE = 'public/data';
const MANIFEST = 'data/manifest.json';
const RELEASE = 'data/release.json';
const CACHE_CONTROL = 'public, max-age=31536000, immutable';
// application/json rather than geo+json: Cloudflare compresses it by default.
const TYPES = {
  '.geojson': 'application/json',
  '.json': 'application/json',
  '.pbf': 'application/x-protobuf',
  '.pmtiles': 'application/vnd.pmtiles',
  '.txt': 'text/plain; charset=utf-8',
};

const dryRun = process.argv.includes('--dry-run');
const force = process.argv.includes('--force');

const files = [
  ...readdirSync(SOURCE, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && !entry.name.startsWith('.'))
    .map((entry) => {
      const file = path.join(entry.parentPath, entry.name);
      return { file, key: path.relative(SOURCE, file).split(path.sep).join('/') };
    }),
  { file: MANIFEST, key: 'manifest.json' },
].toSorted((a, b) => a.key.localeCompare(b.key));

const digest = createHash('sha256');
for (const { file, key } of files) {
  digest.update(`${key}\0`).update(readFileSync(file)).update('\0');
}
const hash = digest.digest('hex').slice(0, 12);
const prefix = `v/${hash}`;

const current = existsSync(RELEASE) ? JSON.parse(readFileSync(RELEASE, 'utf8')) : undefined;
/** Upload every file under the release prefix (or list them). */
function upload() {
  for (const { file, key } of files) {
    const type = TYPES[path.extname(key)] ?? 'application/octet-stream';
    const target = `${BUCKET}/${prefix}/${key}`;
    if (dryRun) {
      console.log(`would put ${target} (${type})`);
      continue;
    }
    execFileSync('npx', [
      'wrangler', 'r2', 'object', 'put', target,
      '--file', file,
      '--content-type', type,
      '--cache-control', CACHE_CONTROL,
      '--remote',
    ], { stdio: 'inherit' });
  }
}

if (current?.hash === hash && !force) {
  console.log(`Release ${hash} is already published (use --force to upload again).`);
} else if (dryRun) {
  upload();
  console.log(`\nDry run: ${files.length} files would be published as ${prefix}/`);
} else {
  upload();
  writeFileSync(RELEASE, `${JSON.stringify({ hash, publishedAt: new Date().toISOString() }, undefined, 2)}\n`);
  console.log(`\nPublished ${files.length} files as ${prefix}/ — commit ${RELEASE} to use it.`);
}
