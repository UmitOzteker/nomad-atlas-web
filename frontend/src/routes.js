// Sayfa ↔ adres eşlemesi. Ek kütüphane (React Router) kullanmadan tarayıcı geçmişiyle çalışır:
// her sayfanın kendi adresi olur, yenileyince aynı sayfa açılır, linkler paylaşılabilir.
// Not: /vitrin, /gunluk/{id} ve /api adresleri Spring Boot'a aittir (bkz. frontend/nginx.conf).

const TAB_PATHS = {
  countries: '/',
  journals: '/gunlukler',
  plans: '/planlar',
  auth: '/giris',
  profile: '/profil',
  admin: '/yonetim',
};

const PATH_TABS = Object.fromEntries(Object.entries(TAB_PATHS).map(([tab, path]) => [path, tab]));

const TAB_TITLES = {
  countries: 'Keşfet, Planla, Paylaş',
  journals: 'Gezi Günlükleri',
  plans: 'Seyahat Planlarım',
  auth: 'Giriş Yap',
  profile: 'Profilim',
  admin: 'Yönetim Paneli',
};

// Şehir/ülke rehberi: /kesfet?ulke=TR&sehir=İzmir&...
const DESTINATION_PATH = '/kesfet';

// Rehber nesnesinin alanları ↔ okunabilir Türkçe sorgu parametreleri
const DEST_FIELDS = [
  ['type', 'tur'],
  ['countryCode', 'ulke'],
  ['countryName', 'ulkeAdi'],
  ['countryAltName', 'ulkeEn'],
  ['cityName', 'sehir'],
  ['englishName', 'sehirEn'],
  ['stateCode', 'bolge'],
  ['isDistrict', 'ilce'],
  ['parentCityName', 'anaSehir'],
  ['parentCityEnName', 'anaSehirEn'],
  ['parentCityLat', 'anaLat'],
  ['parentCityLon', 'anaLon'],
  ['lat', 'lat'],
  ['lon', 'lon'],
];
const NUMBER_FIELDS = new Set(['lat', 'lon', 'parentCityLat', 'parentCityLon']);

const countryNameFromCode = (code, lang) => {
  try {
    return new Intl.DisplayNames([lang], { type: 'region' }).of(code) || code;
  } catch {
    return code;
  }
};

const destinationToQuery = (dest) => {
  const params = new URLSearchParams();
  for (const [field, key] of DEST_FIELDS) {
    const value = dest[field];
    if (value === undefined || value === null || value === '' || value === false) continue;
    if (field === 'type') params.set(key, value === 'country' ? 'ulke' : 'sehir');
    else if (field === 'isDistrict') params.set(key, '1');
    else params.set(key, String(value));
  }
  return params.toString();
};

const queryToDestination = (search) => {
  const params = new URLSearchParams(search);
  const countryCode = (params.get('ulke') || '').toUpperCase();
  if (!/^[A-Z]{2}$/.test(countryCode)) return null;

  const dest = {};
  for (const [field, key] of DEST_FIELDS) {
    const raw = params.get(key);
    if (field === 'type') dest.type = raw === 'ulke' ? 'country' : 'city';
    else if (field === 'isDistrict') dest.isDistrict = raw === '1';
    else if (NUMBER_FIELDS.has(field)) {
      const n = raw === null ? NaN : Number(raw);
      dest[field] = Number.isFinite(n) ? n : null;
    } else dest[field] = raw ?? null;
  }
  dest.countryCode = countryCode;

  // Elle yazılmış kısa adresler (ör. /kesfet?ulke=TR&sehir=İzmir) için eksikleri tamamla
  dest.countryName = dest.countryName || countryNameFromCode(countryCode, 'tr');
  dest.countryAltName = dest.countryAltName || countryNameFromCode(countryCode, 'en');
  if (!dest.cityName) {
    dest.type = 'country';
    dest.cityName = '';
  } else if (!params.get('tur')) {
    dest.type = 'city';
  }
  if (dest.type === 'city') dest.englishName = dest.englishName || dest.cityName;
  return dest;
};

/** Sayfa ve (varsa) rehber hedefinden adres üretir. */
export const buildUrl = (tab, destination) => {
  if (tab === 'countries' && destination) {
    return `${DESTINATION_PATH}?${destinationToQuery(destination)}`;
  }
  return TAB_PATHS[tab] || '/';
};

/** Sayfa değişince adres çubuğunu günceller; aynı adrese tekrar geçmiş kaydı eklemez. */
export const pushRoute = (tab, destination) => {
  const url = buildUrl(tab, destination);
  if (url !== window.location.pathname + window.location.search) {
    window.history.pushState(null, '', url);
  }
};

/** Adres çubuğundaki yolu sayfaya çevirir; tanınmayan adresler ana sayfaya düşer. */
export const parseLocation = (loc = window.location) => {
  const path = loc.pathname.replace(/\/+$/, '') || '/';
  if (path === DESTINATION_PATH) {
    const destination = queryToDestination(loc.search);
    return { tab: 'countries', destination, known: Boolean(destination) };
  }
  const tab = PATH_TABS[path];
  return { tab: tab || 'countries', destination: null, known: Boolean(tab) };
};

/** Tarayıcı sekmesindeki başlık. */
export const pageTitle = (tab, destination) => {
  if (tab === 'countries' && destination) {
    const place = destination.cityName || destination.countryName;
    return `${place} Rehberi — NomadAtlas`;
  }
  return `NomadAtlas — ${TAB_TITLES[tab] || TAB_TITLES.countries}`;
};
