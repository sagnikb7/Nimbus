// Generate stills from the bundled Meteocons while keeping the original artwork.
const { mkdirSync, readdirSync, readFileSync, writeFileSync } = require('node:fs');
const { join } = require('node:path');

const source = join(__dirname, '..', 'public', 'wx');
const target = join(source, 'static');
mkdirSync(target, { recursive: true });

for (const file of readdirSync(source).filter((name) => name.endsWith('.svg'))) {
  const svg = readFileSync(join(source, file), 'utf8');
  const still = svg.replace(
    /<(animate(?:Motion|Transform)?|set)\b[^>]*(?:\/>|>[\s\S]*?<\/\1\s*>)/gi,
    '',
  );
  writeFileSync(join(target, file), still);
}
