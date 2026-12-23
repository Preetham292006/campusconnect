const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const PUBLIC_DIR = path.join(ROOT, 'public');
const DATA_DIR = path.join(ROOT, 'data');
const DIST_DIR = path.join(ROOT, 'dist');
const DIST_DATA_DIR = path.join(DIST_DIR, 'data');

const PUBLIC_DATA_FILES = [
  'colleges.json',
  'placements.json',
  'testimonials.json',
  'comments.json'
];

function rmDir(dir) {
  if (fs.existsSync(dir)) {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

function copyDir(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      copyDir(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

function build() {
  rmDir(DIST_DIR);
  copyDir(PUBLIC_DIR, DIST_DIR);
  fs.mkdirSync(DIST_DATA_DIR, { recursive: true });

  for (const file of PUBLIC_DATA_FILES) {
    const src = path.join(DATA_DIR, file);
    if (!fs.existsSync(src)) {
      console.warn(`Warning: missing data file ${file}`);
      continue;
    }
    const raw = fs.readFileSync(src, 'utf8');
    // Validate JSON during build so malformed data fails loudly
    JSON.parse(raw);
    fs.writeFileSync(path.join(DIST_DATA_DIR, file), raw, 'utf8');
  }

  // Sanity check image casing against dist/images
  const colleges = JSON.parse(fs.readFileSync(path.join(DIST_DATA_DIR, 'colleges.json'), 'utf8'));
  const imgFiles = new Set(fs.readdirSync(path.join(DIST_DIR, 'images')));
  const missing = [];
  for (const c of colleges) {
    const refs = [c.image, ...(Array.isArray(c.gallery) ? c.gallery : [])].filter(Boolean);
    for (const ref of refs) {
      const name = String(ref).replace(/^\/images\//, '');
      if (!imgFiles.has(name)) missing.push(`#${c.rank}: ${ref}`);
    }
  }
  if (missing.length) {
    throw new Error(`Missing or case-mismatched college images:\n  ${missing.join('\n  ')}`);
  }

  console.log(`Build complete -> ${DIST_DIR} (${colleges.length} colleges, ${imgFiles.size} images, ${PUBLIC_DATA_FILES.length} data files)`);
}

build();
