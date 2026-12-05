// country-state-city'nin 8 MB'lık tek şehir dosyasını ülke ülke küçük JSON'lara böler.
// Böylece tarayıcı sadece açılan ülkenin şehirlerini indirir (Türkiye ~50 KB).
// "npm run dev" ve "npm run build" öncesi otomatik çalışır; çıktı git'e eklenmez.
import { readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const here = dirname(fileURLToPath(import.meta.url));
const pkgDir = dirname(require.resolve('country-state-city/package.json'));
const outDir = join(here, '..', 'public', 'geo', 'cities');

// Her satır: [ad, ülkeKodu, eyaletKodu, enlem, boylam]
const rows = JSON.parse(readFileSync(join(pkgDir, 'lib', 'assets', 'city.json'), 'utf8'));
const byCountry = new Map();
for (const [name, cc, state, lat, lon] of rows) {
  if (!byCountry.has(cc)) byCountry.set(cc, []);
  byCountry.get(cc).push([name, state, Number(lat), Number(lon)]);
}

rmSync(outDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });
for (const [cc, list] of byCountry) {
  list.sort((a, b) => a[0].localeCompare(b[0]));
  writeFileSync(join(outDir, `${cc}.json`), JSON.stringify(list));
}
console.log(`split-cities: ${rows.length} şehir, ${byCountry.size} ülke dosyası yazıldı.`);
