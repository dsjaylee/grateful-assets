import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const DIST = path.join(ROOT, 'dist');

const readJson = (rel) => JSON.parse(fs.readFileSync(path.join(ROOT, rel), 'utf8'));

const cafe = readJson('cafe/scene.json');
const menu = readJson('menu/catalog.json');

const baristasDir = path.join(ROOT, 'baristas');
const baristas = fs
  .readdirSync(baristasDir, { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .map((d) => {
    const meta = readJson(`baristas/${d.name}/meta.json`);
    const prefix = `baristas/${meta.id}`;
    return {
      ...meta,
      media: {
        portrait: meta.media.portrait ? `${prefix}/${meta.media.portrait}` : `${prefix}/${meta.media.idle.poster}`,
        idle: {
          webm: `${prefix}/${meta.media.idle.webm}`,
          poster: `${prefix}/${meta.media.idle.poster}`,
          sprite: meta.media.idle.sprite
            ? { ...meta.media.idle.sprite, src: `${prefix}/${meta.media.idle.sprite.src}` }
            : null,
        },
        reactions: Object.fromEntries(
          Object.entries(meta.media.reactions || {}).map(([k, v]) => [k, v ? `${prefix}/${v}` : null])
        ),
      },
    };
  })
  .filter((b) => b.enabled !== false)
  .sort((a, b) => (a.order ?? 999) - (b.order ?? 999));

const manifest = {
  schemaVersion: '1.0.0',
  generatedAt: new Date().toISOString(),
  cafe: {
    desktop: {
      ...cafe.desktop,
      background: `cafe/${cafe.desktop.background}`,
      counterForeground: {
        ...cafe.desktop.counterForeground,
        src: `cafe/${cafe.desktop.counterForeground.src}`,
      },
    },
    mobile: {
      ...cafe.mobile,
      background: `cafe/${cafe.mobile.background}`,
      counterForeground: {
        ...cafe.mobile.counterForeground,
        src: `cafe/${cafe.mobile.counterForeground.src}`,
      },
    },
  },
  baristas,
  menu: {
    categories: menu.categories,
    items: menu.items.map((item) => ({
      ...item,
      image: `menu/${item.image}`,
    })),
  },
};

fs.mkdirSync(DIST, { recursive: true });
fs.writeFileSync(path.join(DIST, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
console.log(`Built dist/manifest.json (${baristas.length} baristas, ${menu.items.length} menu items)`);
