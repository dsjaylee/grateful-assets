import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const LIMITS = {
  video: 1.5 * 1024 * 1024,   // 1.5 MB
  sprite: 1.5 * 1024 * 1024,  // 1.5 MB
  poster: 200 * 1024,         // 200 KB
  menu: 150 * 1024,           // 150 KB
  cafe: 500 * 1024,           // 500 KB
};

const errors = [];
const ok = (msg) => console.log(`  ✓ ${msg}`);
const fail = (msg) => {
  errors.push(msg);
  console.error(`  ✗ ${msg}`);
};

function readJson(relPath) {
  const full = path.join(ROOT, relPath);
  if (!fs.existsSync(full)) {
    fail(`Missing JSON file: ${relPath}`);
    return null;
  }
  try {
    return JSON.parse(fs.readFileSync(full, 'utf8'));
  } catch (err) {
    fail(`Invalid JSON in ${relPath}: ${err.message}`);
    return null;
  }
}

function checkFile(relPath, maxBytes, label) {
  const full = path.join(ROOT, relPath);
  if (!fs.existsSync(full)) {
    fail(`Missing ${label}: ${relPath}`);
    return;
  }
  const size = fs.statSync(full).size;
  if (size === 0) {
    fail(`Empty ${label}: ${relPath}`);
  } else if (size > maxBytes) {
    fail(
      `${label} exceeds limit (${(size / 1024).toFixed(1)} KB > ${(maxBytes / 1024).toFixed(0)} KB): ${relPath}`
    );
  }
}

console.log('1) Validating cafe/scene.json');
const scene = readJson('cafe/scene.json');
if (scene) {
  for (const mode of ['mobile', 'desktop']) {
    if (!scene[mode]) {
      fail(`cafe/scene.json missing "${mode}" config`);
      continue;
    }
    checkFile(`cafe/${scene[mode].background}`, LIMITS.cafe, `cafe ${mode} background`);
    if (scene[mode].counterForeground?.src) {
      checkFile(
        `cafe/${scene[mode].counterForeground.src}`,
        LIMITS.cafe,
        `cafe ${mode} counterForeground`
      );
    }
  }
  ok('cafe/scene.json checked');
}

console.log('2) Validating baristas/*/meta.json');
const baristasDir = path.join(ROOT, 'baristas');
if (!fs.existsSync(baristasDir)) {
  fail('Missing baristas/ directory');
} else {
  const dirs = fs
    .readdirSync(baristasDir, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .sort();

  if (dirs.length === 0) fail('No barista directories found under baristas/');

  const seenIds = new Set();
  for (const dir of dirs) {
    if (!/^[a-z0-9-]+$/.test(dir)) {
      fail(`Barista folder name must be lowercase alphanumeric/hyphen: baristas/${dir}`);
    }
    const meta = readJson(`baristas/${dir}/meta.json`);
    if (!meta) continue;

    if (meta.id !== dir) {
      fail(`baristas/${dir}/meta.json "id" (${meta.id}) must match folder name (${dir})`);
    }
    if (seenIds.has(meta.id)) {
      fail(`Duplicate barista id: ${meta.id}`);
    }
    seenIds.add(meta.id);

    for (const field of ['name', 'role', 'tagline']) {
      if (typeof meta[field] !== 'string' || !meta[field].trim()) {
        fail(`baristas/${dir}/meta.json missing non-empty string "${field}"`);
      }
    }

    if (!meta.media?.idle?.webm || !meta.media?.idle?.poster) {
      fail(`baristas/${dir}/meta.json requires media.idle.webm and media.idle.poster`);
    } else {
      checkFile(`baristas/${dir}/${meta.media.idle.webm}`, LIMITS.video, `${dir} idle video`);
      checkFile(`baristas/${dir}/${meta.media.idle.poster}`, LIMITS.poster, `${dir} idle poster`);
    }

    if (meta.media?.portrait) {
      checkFile(`baristas/${dir}/${meta.media.portrait}`, LIMITS.poster, `${dir} portrait`);
    }

    if (meta.media?.idle?.sprite?.src) {
      checkFile(
        `baristas/${dir}/${meta.media.idle.sprite.src}`,
        LIMITS.sprite,
        `${dir} idle sprite`
      );
    }

    if (meta.media?.reactions) {
      for (const [key, val] of Object.entries(meta.media.reactions)) {
        if (val) {
          checkFile(`baristas/${dir}/${val}`, LIMITS.video, `${dir} reaction.${key}`);
        }
      }
    }

    if (!Array.isArray(meta.copy?.greetings) || meta.copy.greetings.length === 0) {
      fail(`baristas/${dir}/meta.json requires at least one copy.greetings entry`);
    }
    if (typeof meta.copy?.orderReplyTemplate !== 'string' || !meta.copy.orderReplyTemplate.includes('{menuName}')) {
      fail(`baristas/${dir}/meta.json copy.orderReplyTemplate must include "{menuName}"`);
    }
    ok(`baristas/${dir} (${meta.name})`);
  }
}

console.log('3) Validating menu/catalog.json');
const menu = readJson('menu/catalog.json');
if (menu) {
  const validCategories = new Set((menu.categories || []).map((c) => c.id));
  if (validCategories.size === 0) fail('menu/catalog.json requires categories');
  const seenMenuIds = new Set();
  for (const item of menu.items || []) {
    if (!validCategories.has(item.category)) {
      fail(`Menu item "${item.id}" has unknown category "${item.category}"`);
    }
    if (seenMenuIds.has(item.id)) {
      fail(`Duplicate menu item id: ${item.id}`);
    }
    seenMenuIds.add(item.id);
    checkFile(`menu/${item.image}`, LIMITS.menu, `menu image ${item.id}`);
  }
  ok(`menu/catalog.json (${(menu.items || []).length} items)`);
}

if (errors.length > 0) {
  console.error(`\nValidation failed with ${errors.length} error(s).`);
  process.exit(1);
}
console.log('\nAll asset checks passed!');
