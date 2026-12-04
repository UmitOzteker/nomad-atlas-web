import { HOME_CITIES } from '../data/homeCities';

const CACHE_PREFIX = 'na_cache_v12_';
const WIKI_TTL_MS = 24 * 60 * 60 * 1000; // 24 saat
const WEATHER_TTL_MS = 30 * 60 * 1000;   // 30 dakika

const memCache = new Map();
const inFlight = new Map();
let locationLibPromise = null;

export const loadLocationLib = () => {
  if (!locationLibPromise) {
    locationLibPromise = import('country-state-city');
  }
  return locationLibPromise;
};

const readCache = (key, ttlMs) => {
  const now = Date.now();
  const mem = memCache.get(key);
  if (mem && now - mem.ts < ttlMs) return mem.data;

  try {
    const raw = localStorage.getItem(CACHE_PREFIX + key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (now - parsed.ts < ttlMs) {
      memCache.set(key, parsed);
      return parsed.data;
    }
    localStorage.removeItem(CACHE_PREFIX + key);
  } catch {
    // localStorage kapalıysa sessizce devam et
  }
  return null;
};

const writeCache = (key, data) => {
  const entry = { ts: Date.now(), data };
  memCache.set(key, entry);
  try {
    localStorage.setItem(CACHE_PREFIX + key, JSON.stringify(entry));
  } catch {
    // Kota doluysa yalnızca RAM önbelleğinde tut
  }
};

const cachedFetch = async (key, ttlMs, fetcher) => {
  const hit = readCache(key, ttlMs);
  if (hit !== null) return hit;

  if (inFlight.has(key)) return inFlight.get(key);

  const promise = (async () => {
    try {
      const result = await fetcher();
      const isEmptyArray = Array.isArray(result) && result.length === 0;
      if (result !== null && result !== undefined && !isEmptyArray) {
        writeCache(key, result);
      }
      return result;
    } finally {
      inFlight.delete(key);
    }
  })();

  inFlight.set(key, promise);
  return promise;
};

export const WEATHER_INFO = {
  0: { label: 'Açık Gökyüzü', icon: '☀️' },
  1: { label: 'Çoğunlukla Açık', icon: '🌤️' },
  2: { label: 'Parçalı Bulutlu', icon: '⛅' },
  3: { label: 'Bulutlu', icon: '☁️' },
  45: { label: 'Sisli', icon: '🌫️' },
  48: { label: 'Kırağılı Sis', icon: '🌫️' },
  51: { label: 'Hafif Çiseleme', icon: '🌦️' },
  53: { label: 'Çiseleme', icon: '🌦️' },
  55: { label: 'Yoğun Çiseleme', icon: '🌦️' },
  61: { label: 'Hafif Yağmur', icon: '🌧️' },
  63: { label: 'Yağmurlu', icon: '🌧️' },
  65: { label: 'Şiddetli Yağmur', icon: '⛈️' },
  71: { label: 'Kar Yağışlı', icon: '❄️' },
  73: { label: 'Orta Şiddetli Kar', icon: '❄️' },
  80: { label: 'Sağanak Geçişi', icon: '🌦️' },
  81: { label: 'Sağanak Yağış', icon: '🌧️' },
  95: { label: 'Gök Gürültülü Fırtına', icon: '⛈️' },
};

export const getWeatherMeta = (code) =>
  WEATHER_INFO[code] || { label: 'Parçalı Bulutlu', icon: '🌤️' };

const COUNTRY_TO_MEALDB_AREA = {
  TR: 'Turkish',
  IT: 'Italian',
  FR: 'French',
  JP: 'Japanese',
  ES: 'Spanish',
  GR: 'Greek',
  MX: 'Mexican',
  IN: 'Indian',
  TH: 'Thai',
  CN: 'Chinese',
  US: 'American',
  GB: 'British',
  MA: 'Moroccan',
  PT: 'Portuguese',
  PL: 'Polish',
  RU: 'Russian',
  VN: 'Vietnamese',
  CA: 'Canadian',
  NL: 'Dutch',
  EG: 'Egyptian',
  IE: 'Irish',
  MY: 'Malaysian',
  TN: 'Tunisian',
  HR: 'Croatian',
  PH: 'Filipino',
  JM: 'Jamaican',
  KE: 'Kenyan',
  UA: 'Ukrainian',
};

// Türkçe Wikipedia kategori sıfatları ("Fransa" -> "Fransız", "İtalya" -> "İtalyan" vb.)
const TR_COUNTRY_CUISINE_PREFIX = {
  TR: 'Türk',
  FR: 'Fransız',
  IT: 'İtalyan',
  JP: 'Japon',
  ES: 'İspanyol',
  DE: 'Alman',
  GR: 'Yunan',
  GB: 'İngiliz',
  US: 'Amerikan',
  CH: 'İsviçre',
  MX: 'Meksika',
  IN: 'Hint',
  CN: 'Çin',
  KR: 'Kore',
  RU: 'Rus',
  PT: 'Portekiz',
  AT: 'Avusturya',
  BE: 'Belçika',
  NL: 'Hollanda',
  MA: 'Fas',
  EG: 'Mısır',
  TH: 'Tayland',
  VN: 'Vietnam',
  SE: 'İsveç',
  NO: 'Norveç',
  PL: 'Polonya',
  HU: 'Macar',
  CZ: 'Çek',
  AR: 'Arjantin',
  BR: 'Brezilya',
  GE: 'Gürcü',
  AZ: 'Azerbaycan',
  LB: 'Lübnan',
  IR: 'İran',
  UA: 'Ukrayna',
};

const LANDMARK_POSITIVE =
  /(müze|saray|cami|camii|kilise|katedral|bazilika|kule|kulesi|kale|kalesi|hisar|hisarı|meydan|meydanı|anıt|anıtı|anıtmezar|mozole|külliye|tapınak|park|parkı|bahçe|bahçesi|köprü|köprüsü|çeşme|çeşmesi|çarşı|çarşısı|tiyatro|opera|amfitiyatro|antik|harabe|manastır|sinagog|gökdelen|kapı|kapısı|medrese|medresesi|kümbet|kümbetler|türbe|türbesi|bedesten|bedesteni|hanı|hamam|hamamı|şelale|şelalesi|konak|konağı|köşk|köşkü|kongre|tabya|tabyası|kanyon|kanyonu|mağara|mağarası|forum|panteon|kolezyum|şato|şatosu|sarnıç|sarnıcı|akropol|agora|ada|adası|kıyı|sahil|bulvar|cadde|caddesi)/i;

const LANDMARK_NEGATIVE =
  /(futbol|takım|kulübü|stadyum|siyasetçi|oyuncu|şarkıcı|albüm|film|dizi|roman|kitap|istasyon|garı|havalimanı|üniversitesi$|bir üniversite|belediyesi$|belediye başkanı|bir ilçesi|ilçesi$|bir mahallesi|mahallesi$|şirket|banka|gazete|savaşı$|muharebesi$|antlaşma|seçim|listesi|mezarlığı|hastane|lisesi$|okul|otogar|metro|hattı$|köprübaşı)/i;

const FOOD_NEGATIVE =
  /(mutfağı$|cuisine$|listesi|list of|tarihi|history|stadyum|stade|arena|kort|tenis|futbol|spor|anıt|anıtı|takı$|parkı$|kule|kulesi|kale|kalesi|köprü|tablo|tablosu|ressam|heykel|film|filmi|dizi|dizisi|roman|kitap|şarkı|albüm|tiyatro|opera|müze|müzesi|saray|kilise|cami|restoran|lokanta|bistro|kafe|rehber|rehberi|şef|aşçı|meslek|unvan|şirket|marka|festival|kültür|gelenek|bölgesi|ilçesi|ili$|şehri|köyü|imparatorluğu|kurumu|derneği|üniversitesi|bakanlığı|sofrası|kültürü|mutfak eşyası|tencere|bıçak|çatal|kaşık|fırın$|ocak$|tarım|hayvancılık|ekonomi|^(su|tuz|un|şeker|yağ|et|süt|yumurta|soğan|sarımsak|domates|biber|patates|pirinç|buğday|tereyağı|zeytinyağı|yoğurt|bal|ekmek|şarap|bira|baharat|peynir|kahve|çay)$)/i;

const FOOD_CATEGORY_NEGATIVE =
  /(tablolar|resimler|filmler|romanlar|kitaplar|müzeler|yapılar|anıtlar|stadyumlar|spor|tenis|futbol|parklar|binalar|kişiler|ressamlar|şarkılar|albümler|diziler|oyunlar|futbolcular|yazarlar|şirketler|restoranlar|lokantalar|aşçılar|şefler|yerleşim|ilçeler|köyler|mahalleler)/i;

const ENGLISH_BADGE_HINT =
  /\b(the|and|with|from|in|of|dish|food|cheese|bread|dessert|pastry|cake|soup|meat|museum|palace|church|temple|shrine|monument|tower|castle|square|park|bridge|historic|located|traditional|type of|made with|italian|japanese|turkish|french|spanish|american|swiss|roman|building|landmark)\b/i;

export const cleanPlaceName = (name) =>
  (name || '')
    .replace(
      /\s+(Province|Prefecture|Governorate|Region|Municipality|District|State|Oblast|County|İli|Vilayeti)$/i,
      ''
    )
    .trim();

const normalizeDedupeKey = (text) =>
  (text || '')
    .toLocaleLowerCase('tr-TR')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ı/g, 'i')
    .replace(/[^a-z0-9]/g, '');

const sanitizeTurkishBadge = (text, fallback) => {
  if (!text) return fallback;
  return ENGLISH_BADGE_HINT.test(text) ? fallback : text;
};

export const calcDistanceKm = (lat1, lon1, lat2, lon2) => {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

// =========================================================================
// ÜLKE -> SADECE ŞEHİRLER (İL/EYALET) -> İLÇELER YARDIMCILARI
// =========================================================================
export const getCountryCitiesOnly = async (countryCode) => {
  if (!countryCode) return [];
  const { State, City } = await loadLocationLib();
  const states = State.getStatesOfCountry(countryCode) || [];
  const map = new Map();

  if (states.length > 0) {
    states.forEach((s) => {
      const label = cleanPlaceName(s.name);
      const dedupe = normalizeDedupeKey(label);
      if (!label || map.has(dedupe)) return;
      map.set(dedupe, {
        id: `${countryCode}-st-${s.isoCode}`,
        label,
        rawName: s.name,
        stateCode: s.isoCode,
        lat: s.latitude ? Number(s.latitude) : null,
        lon: s.longitude ? Number(s.longitude) : null,
      });
    });
  } else {
    (City.getCitiesOfCountry(countryCode) || []).forEach((c) => {
      const label = cleanPlaceName(c.name);
      const dedupe = normalizeDedupeKey(label);
      if (!label || map.has(dedupe)) return;
      map.set(dedupe, {
        id: `${countryCode}-ct-${c.name}`,
        label,
        rawName: c.name,
        stateCode: null,
        lat: c.latitude ? Number(c.latitude) : null,
        lon: c.longitude ? Number(c.longitude) : null,
      });
    });
  }

  // Kütüphane çoğu ülkede şehir yerine eyalet/bölge listeliyor (İspanya'da "Katalonya" var,
  // "Barselona" yok). Havuzdaki popüler şehirleri de ekle.
  HOME_CITIES.filter((c) => c.countryCode === countryCode).forEach((c) => {
    const dedupe = normalizeDedupeKey(c.cityName);
    if (map.has(dedupe) || map.has(normalizeDedupeKey(c.englishName))) return;
    map.set(dedupe, {
      id: `${countryCode}-pop-${c.englishName}`,
      label: c.cityName,
      altLabel: 'Popüler şehir',
      rawName: c.englishName,
      stateCode: c.stateCode || null,
      lat: c.lat,
      lon: c.lon,
    });
  });

  return Array.from(map.values()).sort((a, b) => a.label.localeCompare(b.label, 'tr-TR'));
};

/**
 * Listede olmayan şehirler için çevrimiçi arama (Open-Meteo, ücretsiz, anahtar gerektirmez).
 * Yalnızca yerleşim yerlerini döndürür, nüfusa göre sıralar.
 */
export const searchCitiesOnline = (countryCode, query) => {
  const q = (query || '').trim();
  if (!countryCode || q.length < 2) return Promise.resolve([]);
  const key = `citysearch_${countryCode}_${normalizeDedupeKey(q)}`;
  return cachedFetch(key, WIKI_TTL_MS, async () => {
    const data = await fetchJson(
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}` +
        `&count=15&language=tr&countryCode=${countryCode}&format=json`,
      4000
    );
    return (data?.results || [])
      .filter((r) => (r.feature_code || '').startsWith('PPL') && r.feature_code !== 'PPLX')
      .sort((a, b) => (b.population || 0) - (a.population || 0))
      .slice(0, 8)
      .map((r) => ({
        id: `${countryCode}-om-${r.id}`,
        label: r.name,
        altLabel: [
          r.admin1,
          r.population >= 1e6
            ? `${(r.population / 1e6).toLocaleString('tr-TR', { maximumFractionDigits: 1 })} milyon kişi`
            : r.population
              ? `${Math.round(r.population / 1000)} bin kişi`
              : '',
        ]
          .filter(Boolean)
          .join(' · '),
        rawName: r.name,
        stateCode: null,
        lat: r.latitude,
        lon: r.longitude,
      }));
  });
};

// country-state-city kütüphanesi birçok büyük yabancı şehrin ilçelerini içermiyor
// (Paris, Roma, Barselona...). Bu şehirlerde Wikidata'daki resmi alt bölgeler
// ("contains the administrative territorial entity", P150) kullanılır.
const WIKIDATA_API = 'https://www.wikidata.org/w/api.php';
const MAX_DISTRICTS = 150;

const fetchWikidataDistricts = async (qid) => {
  const cityData = await fetchJson(
    `${WIKIDATA_API}?action=wbgetentities&ids=${qid}&props=claims&format=json&origin=*`,
    5000
  );
  const ids = (cityData?.entities?.[qid]?.claims?.P150 || [])
    .filter((c) => c.rank !== 'deprecated' && !c.qualifiers?.P582) // sona ermiş birimleri atla
    .map((c) => c.mainsnak?.datavalue?.value?.id)
    .filter(Boolean)
    .slice(0, MAX_DISTRICTS);
  if (ids.length < 2) return [];

  const chunks = [];
  for (let i = 0; i < ids.length; i += 50) chunks.push(ids.slice(i, i + 50));
  const responses = await Promise.all(
    chunks.map((chunk) =>
      fetchJson(
        `${WIKIDATA_API}?action=wbgetentities&ids=${chunk.join('|')}` +
          `&props=labels|claims&languages=tr|en&format=json&origin=*`,
        6000
      )
    )
  );

  const districts = [];
  responses.forEach((res) => {
    Object.entries(res?.entities || {}).forEach(([id, ent]) => {
      const label = ent.labels?.tr?.value || ent.labels?.en?.value;
      const coord = ent.claims?.P625?.[0]?.mainsnak?.datavalue?.value;
      if (!label) return;
      districts.push({
        id: `wd-${id}`,
        label,
        altLabel: ent.labels?.en?.value || '',
        rawName: ent.labels?.en?.value || label,
        stateCode: null,
        lat: typeof coord?.latitude === 'number' ? coord.latitude : null,
        lon: typeof coord?.longitude === 'number' ? coord.longitude : null,
      });
    });
  });
  // Numaralı bölgeler (Paris'in 20 bölgesi, Roma'nın municipio'ları...) adları farklı yazılsa da
  // sırayla dizilsin: önce İngilizce addaki numara, sonra alfabetik.
  const romanToInt = (r) =>
    [...r.toUpperCase()].reduce((acc, ch, i, arr) => {
      const v = { I: 1, V: 5, X: 10, L: 50, C: 100 }[ch] || 0;
      const next = { I: 1, V: 5, X: 10, L: 50, C: 100 }[arr[i + 1]] || 0;
      return acc + (v < next ? -v : v);
    }, 0);
  const orderOf = (d) => {
    const text = `${d.altLabel} ${d.label}`;
    const arabic = text.match(/\b(\d{1,3})(?:\.|st|nd|rd|th|ᵗʰ)?\b/);
    if (arabic) return Number(arabic[1]);
    const roman = text.match(/\b([IVXLC]{1,6})\.?\s+Municipio\b/i);
    return roman ? romanToInt(roman[1]) : Infinity;
  };
  return districts.sort(
    (a, b) => orderOf(a) - orderOf(b) || a.label.localeCompare(b.label, 'tr-TR')
  );
};

// Kütüphanedeki idari adları sade şehir adına indirger:
// "Metropolitan City of Rome" -> "Rome", "Praha, Hlavní město" -> "Praha"
const simplifyAdminName = (name) =>
  (name || '')
    .split(',')[0]
    .replace(/^(Metropolitan City of|City of|Province of|Città metropolitana di|Provincia di)\s+/i, '')
    .replace(/\s+(Province|Region|Prefecture|County|Capital)$/i, '')
    .trim();

const fetchWikidataDistrictsCached = (countryCode, cityName, englishName) => {
  const key = `wd_districts_${countryCode}_${cleanPlaceName(englishName || cityName)}`;
  return cachedFetch(key, WIKI_TTL_MS, async () => {
    const attempts = [[cityName, englishName]];
    const simpleTr = simplifyAdminName(cityName);
    const simpleEn = simplifyAdminName(englishName);
    if (simpleTr !== cityName || simpleEn !== englishName) attempts.push([simpleTr, simpleEn]);

    for (const [trTitle, enTitle] of attempts) {
      const summary = await fetchTurkishSummaryCached({ trTitle, enTitle });
      if (!summary?.qid) continue;
      const districts = await fetchWikidataDistricts(summary.qid);
      if (districts.length >= 2) return districts;
    }
    return [];
  });
};

export const getDistrictsOfCity = async (countryCode, stateCode, cityName, englishName = '') => {
  if (!countryCode) return { stateCode: null, districts: [] };

  // Türkiye dışı şehirlerde önce Wikidata; sonuç yoksa kütüphaneye düşülür.
  if (countryCode !== 'TR' && (cityName || englishName)) {
    const wd = await fetchWikidataDistrictsCached(countryCode, cityName, englishName).catch(() => []);
    if (wd?.length >= 2) return { stateCode: stateCode || null, districts: wd };
  }

  const { State, City } = await loadLocationLib();

  let resolvedStateCode = stateCode || null;
  if (!resolvedStateCode && (cityName || englishName)) {
    const targets = [cityName, englishName]
      .filter(Boolean)
      .map((t) => normalizeDedupeKey(cleanPlaceName(t)));

    const states = State.getStatesOfCountry(countryCode) || [];
    const matched = states.find((s) => {
      const k = normalizeDedupeKey(cleanPlaceName(s.name));
      return targets.includes(k);
    });
    if (matched) resolvedStateCode = matched.isoCode;
  }

  if (!resolvedStateCode) return { stateCode: null, districts: [] };

  const parentKey = normalizeDedupeKey(cleanPlaceName(cityName || englishName));
  const rawList = City.getCitiesOfState(countryCode, resolvedStateCode) || [];
  const map = new Map();

  rawList.forEach((d) => {
    const label = cleanPlaceName(d.name);
    const dedupe = normalizeDedupeKey(label);
    if (!label || !dedupe || dedupe === parentKey || map.has(dedupe)) return;
    map.set(dedupe, {
      id: `${countryCode}-${resolvedStateCode}-${d.name}`,
      label,
      rawName: d.name,
      stateCode: resolvedStateCode,
      lat: d.latitude ? Number(d.latitude) : null,
      lon: d.longitude ? Number(d.longitude) : null,
    });
  });

  // Çok uzun listeler ilçe değil, bütün bölgenin köy/kasabalarıdır (ör. Zürih kantonu: 373).
  if (map.size > MAX_DISTRICTS) return { stateCode: resolvedStateCode, districts: [] };

  return {
    stateCode: resolvedStateCode,
    districts: Array.from(map.values()).sort((a, b) => a.label.localeCompare(b.label, 'tr-TR')),
  };
};

const getPageViews = (p) =>
  Object.values(p?.pageviews || {}).reduce((sum, v) => sum + (Number(v) || 0), 0);

const isInvalidImage = (url) => {
  if (!url) return true;
  const lower = url.toLowerCase();
  return (
    lower.includes('flag_of_') ||
    lower.includes('coat_of_arms') ||
    lower.includes('locator') ||
    lower.includes('location_map') ||
    lower.includes('_map') ||
    lower.includes('emblem') ||
    lower.includes('logo') ||
    lower.endsWith('.svg') ||
    lower.includes('.svg.png')
  );
};

const toCommonsThumb = (rawUrl) => {
  if (!rawUrl || isInvalidImage(rawUrl)) return null;
  const httpsUrl = rawUrl.replace(/^http:\/\//i, 'https://');
  return httpsUrl.includes('?') ? httpsUrl : `${httpsUrl}?width=640`;
};

const fetchJson = async (url, timeoutMs = 4500) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
};

const mapWwoToWmo = (wwoCode) => {
  const c = Number(wwoCode);
  if (c === 113) return 0;
  if (c === 116) return 2;
  if (c === 119 || c === 122) return 3;
  if ([143, 248, 260].includes(c)) return 45;
  if ([176, 263, 266, 293, 296, 353].includes(c)) return 61;
  if ([299, 302, 305, 308, 356, 359].includes(c)) return 63;
  if ([179, 227, 230, 323, 326, 329, 332, 335, 338].includes(c)) return 71;
  if ([200, 386, 389, 392, 395].includes(c)) return 95;
  return 1;
};

const fetchTrDetailsByIds = async (pageIds) => {
  const uniqueIds = Array.from(new Set(pageIds)).slice(0, 18);
  if (!uniqueIds.length) return { extracts: {}, qids: {} };
  const url =
    `https://tr.wikipedia.org/w/api.php?action=query&pageids=${uniqueIds.join('|')}` +
    `&prop=extracts|pageprops&ppprop=wikibase_item&exintro=1&explaintext=1&exsentences=2&exlimit=${uniqueIds.length}&format=json&origin=*`;
  const data = await fetchJson(url, 3800);
  const extracts = {};
  const qids = {};
  Object.values(data?.query?.pages || {}).forEach((p) => {
    if (p.extract) extracts[p.pageid] = p.extract;
    if (p.pageprops?.wikibase_item) qids[p.pageid] = p.pageprops.wikibase_item;
  });
  return { extracts, qids };
};

const fetchWikidataCoordsByQids = async (qids) => {
  const unique = Array.from(new Set(qids.filter(Boolean))).slice(0, 12);
  if (!unique.length) return {};
  const url =
    `https://www.wikidata.org/w/api.php?action=wbgetentities&ids=${unique.join('|')}` +
    `&props=claims&format=json&origin=*`;
  const data = await fetchJson(url, 4000);
  const map = {};
  Object.entries(data?.entities || {}).forEach(([qid, entity]) => {
    const val = entity?.claims?.P625?.[0]?.mainsnak?.datavalue?.value;
    if (val && typeof val.latitude === 'number' && typeof val.longitude === 'number') {
      map[qid] = { lat: val.latitude, lon: val.longitude };
    }
  });
  return map;
};

const fetchTrExtractsByTitles = async (titles) => {
  const unique = Array.from(new Set(titles.filter(Boolean))).slice(0, 8);
  if (!unique.length) return {};
  const url =
    `https://tr.wikipedia.org/w/api.php?action=query&titles=${encodeURIComponent(unique.join('|'))}` +
    `&redirects=1&prop=extracts&exintro=1&explaintext=1&exsentences=2&format=json&origin=*`;
  const data = await fetchJson(url, 3200);
  const map = {};
  Object.values(data?.query?.pages || {}).forEach((p) => {
    if (p.title && p.extract) {
      map[normalizeDedupeKey(p.title)] = p.extract;
    }
  });
  return map;
};

export const fetchCountryMetaCached = (countryCode) => {
  if (!countryCode) return Promise.resolve(null);
  // restcountries.com v3.1 kapatıldı; ülke bilgisi artık country-state-city +
  // Wikidata'dan (ücretsiz, anahtarsız) derleniyor. Çıktı eski şekliyle aynı.
  return cachedFetch(`meta_v2_${countryCode}`, WIKI_TTL_MS, async () => {
    const cc = String(countryCode).toUpperCase();
    const [lib, wiki] = await Promise.all([
      loadLocationLib()
        .then(({ Country }) => Country.getCountryByCode(cc))
        .catch(() => null),
      fetchWikidataCountryMeta(cc).catch(() => null),
    ]);
    if (!lib && !wiki) return null;

    const meta = {};
    if (lib) {
      const lat = Number(lib.latitude);
      const lon = Number(lib.longitude);
      if (Number.isFinite(lat) && Number.isFinite(lon)) meta.latlng = [lat, lon];
      const zone = lib.timezones?.[0]?.zoneName;
      if (zone) meta.timezones = [zone];
      if (lib.currency) {
        meta.currencies = {
          [lib.currency]: { name: lib.currency, symbol: currencySymbol(lib.currency) },
        };
      }
    }
    if (wiki?.capital) {
      meta.capital = [wiki.capital];
      if (wiki.capitalLatLng) meta.capitalInfo = { latlng: wiki.capitalLatLng };
    }
    if (wiki?.population) meta.population = wiki.population;
    if (wiki?.languages && Object.keys(wiki.languages).length) meta.languages = wiki.languages;
    return meta;
  });
};

const currencySymbol = (code) => {
  try {
    const part = new Intl.NumberFormat('tr-TR', { style: 'currency', currency: code })
      .formatToParts(0)
      .find((p) => p.type === 'currency');
    return part?.value || code;
  } catch {
    return code;
  }
};

// Tarihsel (bitiş tarihli) ve kullanımdan kalkmış iddiaları ayıklar, "preferred" olanları öne alır
const currentClaims = (claims) => {
  const valid = (claims || []).filter(
    (c) => c.rank !== 'deprecated' && !c.qualifiers?.P582 && c.mainsnak?.datavalue
  );
  const preferred = valid.filter((c) => c.rank === 'preferred');
  return preferred.length ? preferred : valid;
};

const claimTime = (c) => {
  const t = c.qualifiers?.P585?.[0]?.datavalue?.value?.time;
  return t ? Date.parse(t.replace(/^\+/, '').replace(/-00/g, '-01')) || 0 : 0;
};

const fetchWikidataCountryMeta = async (cc) => {
  const search = await fetchJson(
    `https://www.wikidata.org/w/api.php?action=query&list=search&srsearch=haswbstatement:P297=${cc}` +
      `&srlimit=1&format=json&origin=*`,
    4500
  );
  const qid = search?.query?.search?.[0]?.title;
  if (!qid || !/^Q\d+$/.test(qid)) return null;

  const data = await fetchJson(
    `https://www.wikidata.org/w/api.php?action=wbgetentities&ids=${qid}&props=claims&format=json&origin=*`,
    5000
  );
  const claims = data?.entities?.[qid]?.claims;
  if (!claims) return null;

  const popClaims = currentClaims(claims.P1082).sort((a, b) => claimTime(b) - claimTime(a));
  const population = Number(popClaims[0]?.mainsnak?.datavalue?.value?.amount) || null;

  const capitalId = currentClaims(claims.P36)[0]?.mainsnak?.datavalue?.value?.id || null;
  const langIds = currentClaims(claims.P37)
    .map((c) => c.mainsnak.datavalue.value?.id)
    .filter(Boolean)
    .slice(0, 4);

  const ids = [capitalId, ...langIds].filter(Boolean);
  const result = { population, capital: null, capitalLatLng: null, languages: {} };
  if (!ids.length) return result;

  const details = await fetchJson(
    `https://www.wikidata.org/w/api.php?action=wbgetentities&ids=${ids.join('|')}` +
      `&props=labels|claims&languages=tr|en&format=json&origin=*`,
    5000
  );
  const entities = details?.entities || {};
  const labelOf = (e) => e?.labels?.tr?.value || e?.labels?.en?.value || null;

  if (capitalId && entities[capitalId]) {
    const cap = entities[capitalId];
    result.capital = labelOf(cap);
    const coord = cap.claims?.P625?.[0]?.mainsnak?.datavalue?.value;
    if (coord && typeof coord.latitude === 'number') {
      result.capitalLatLng = [coord.latitude, coord.longitude];
    }
  }
  langIds.forEach((id) => {
    const e = entities[id];
    const label = labelOf(e);
    if (!label) return;
    const iso = e.claims?.P218?.[0]?.mainsnak?.datavalue?.value || id;
    result.languages[iso] = label;
  });
  return result;
};

export const fetchTurkishSummaryCached = ({ trTitle, enTitle }) => {
  const cleanTr = cleanPlaceName(trTitle);
  const cleanEn = cleanPlaceName(enTitle || trTitle);
  const key = `sum_${cleanTr}_${cleanEn}`;

  return cachedFetch(key, WIKI_TTL_MS, async () => {
    const [trData, enData] = await Promise.all([
      cleanTr
        ? fetchJson(
            `https://tr.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(cleanTr)}`,
            3800
          )
        : Promise.resolve(null),
      cleanEn
        ? fetchJson(
            `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(cleanEn)}`,
            3800
          )
        : Promise.resolve(null),
    ]);

    const validTr = trData?.extract && trData.type !== 'disambiguation' ? trData : null;
    const validEn = enData?.type !== 'disambiguation' ? enData : null;

    const coverImage =
      validTr?.originalimage?.source ||
      validTr?.thumbnail?.source ||
      validEn?.originalimage?.source ||
      validEn?.thumbnail?.source ||
      null;

    return {
      extract: validTr?.extract || null,
      coverImage,
      coordinates: validTr?.coordinates || validEn?.coordinates || null,
      pageUrl: validTr?.content_urls?.desktop?.page || null,
      qid: validTr?.wikibase_item || validEn?.wikibase_item || null,
    };
  });
};

export const resolveExactCoordinatesCached = ({
  cityName,
  englishName,
  countryCode,
  initialLat,
  initialLon,
}) => {
  const cleanCity = cleanPlaceName(cityName);
  const cleanEn = cleanPlaceName(englishName);
  const key = `geo_${countryCode || ''}_${cleanCity}_${cleanEn}`;

  return cachedFetch(key, WIKI_TTL_MS, async () => {
    let lat = initialLat ?? null;
    let lon = initialLon ?? null;
    let population = null;
    let timezone = null;

    const queries = [];
    if (cleanEn) queries.push({ q: cleanEn, lang: 'en' });
    if (cleanCity && cleanCity !== cleanEn) queries.push({ q: cleanCity, lang: 'tr' });
    if (queries.length === 0 && cleanCity) queries.push({ q: cleanCity, lang: 'en' });

    const responses = await Promise.all(
      queries.map((item) =>
        fetchJson(
          `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(item.q)}&count=12&language=${item.lang}&format=json`,
          3600
        )
      )
    );

    for (const data of responses) {
      const results = data?.results || [];
      const matched = countryCode
        ? results.find((r) => r.country_code?.toUpperCase() === countryCode.toUpperCase())
        : results[0];

      if (matched) {
        lat = lat ?? matched.latitude;
        lon = lon ?? matched.longitude;
        population = matched.population || population;
        timezone = matched.timezone || timezone;
        break;
      }
    }

    if ((lat == null || lon == null) && countryCode && cityName) {
      const { City, State } = await loadLocationLib();
      const target = normalizeDedupeKey(cleanCity);
      const enTarget = normalizeDedupeKey(cleanEn);
      const matchFn = (item) => {
        const n = normalizeDedupeKey(cleanPlaceName(item.name));
        return n === target || (enTarget && n === enTarget);
      };
      const found =
        State.getStatesOfCountry(countryCode).find(matchFn) ||
        City.getCitiesOfCountry(countryCode).find(matchFn);
      if (found?.latitude && found?.longitude) {
        lat = Number(found.latitude);
        lon = Number(found.longitude);
      }
    }

    return { lat, lon, population, timezone };
  });
};

export const fetchWeatherCached = (lat, lon) => {
  if (lat == null || lon == null) return Promise.resolve(null);
  const key = `wx_${Number(lat).toFixed(2)}_${Number(lon).toFixed(2)}`;
  return cachedFetch(key, WEATHER_TTL_MS, async () => {
    const openMeteo = await fetchJson(
      `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
        `¤t=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m` +
        `&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=5`,
      4200
    );
    if (openMeteo?.current) return openMeteo;

    const wttr = await fetchJson(`https://wttr.in/${lat},${lon}?format=j1`, 4200);
    const curr = wttr?.current_condition?.[0];
    if (!curr) return null;

    const days = wttr.weather || [];
    return {
      timezone: null,
      current: {
        temperature_2m: Number(curr.temp_C),
        apparent_temperature: Number(curr.FeelsLikeC),
        relative_humidity_2m: Number(curr.humidity),
        wind_speed_10m: Number(curr.windspeedKmph),
        weather_code: mapWwoToWmo(curr.weatherCode),
      },
      daily: {
        time: days.map((d) => d.date),
        weather_code: days.map((d) => mapWwoToWmo(d.hourly?.[4]?.weatherCode || 116)),
        temperature_2m_max: days.map((d) => Number(d.maxtempC)),
        temperature_2m_min: days.map((d) => Number(d.mintempC)),
      },
    };
  });
};

// =========================================================================
// GEZİLECEK YERLER (SİMGE YAPI ARAMASI + COĞRAFİ DOĞRULAMA + TAM KOORDİNAT)
// =========================================================================
export const fetchAttractionsCached = ({
  type,
  lat,
  lon,
  cityName,
  englishName,
  countryName,
  countryAltName,
  countryCode,
}) => {
  const cleanCity = cleanPlaceName(cityName);
  const cleanEn = cleanPlaceName(englishName || cityName);
  const key = `att_${type}_${countryCode || ''}_${cleanCity || countryName}`;

  return cachedFetch(key, WIKI_TTL_MS, async () => {
    const excludeSet = new Set(
      [cityName, cleanCity, englishName, cleanEn, countryName, countryAltName]
        .filter(Boolean)
        .map((s) => s.toLocaleLowerCase('tr-TR'))
    );

    const isCity = type === 'city';
    const hasCenter = lat != null && lon != null;
    const targetTr = isCity ? cleanCity || cityName : countryName;
    const targetEn = isCity ? cleanEn || targetTr : countryAltName || countryName;

    const [trGeoRes, enGeoRes, trSearchRes, enSearchRes, catSearchRes] = await Promise.all([
      hasCenter
        ? fetchJson(
            `https://tr.wikipedia.org/w/api.php?action=query&generator=geosearch` +
              `&ggscoord=${lat}|${lon}&ggsradius=10000&ggslimit=50` +
              `&prop=coordinates|description|pageimages|info|pageviews&pvipdays=7` +
              `&inprop=url&piprop=thumbnail&pithumbsize=600&pilimit=50&colimit=50&format=json&origin=*`,
            4200
          )
        : Promise.resolve(null),
      hasCenter
        ? fetchJson(
            `https://en.wikipedia.org/w/api.php?action=query&generator=geosearch` +
              `&ggscoord=${lat}|${lon}&ggsradius=10000&ggslimit=50` +
              `&prop=coordinates|langlinks|pageviews&lllang=tr&lllimit=50&colimit=50&pvipdays=7&format=json&origin=*`,
            4200
          )
        : Promise.resolve(null),
      fetchJson(
        `https://tr.wikipedia.org/w/api.php?action=query&generator=search` +
          `&gsrsearch=${encodeURIComponent(
            `"${targetTr}" (anıt OR anıtmezar OR kule OR müze OR saray OR kale OR cami OR katedral OR bazilika OR meydan OR medrese OR köprü OR şelale)`
          )}&gsrlimit=28&prop=coordinates|description|pageimages|info|pageviews&pvipdays=7` +
          `&inprop=url&piprop=thumbnail&pithumbsize=600&pilimit=28&colimit=28&format=json&origin=*`,
        4200
      ),
      fetchJson(
        `https://en.wikipedia.org/w/api.php?action=query&generator=search` +
          `&gsrsearch=${encodeURIComponent(
            `"${targetEn}" (tower OR museum OR monument OR mausoleum OR cathedral OR basilica OR palace OR castle OR landmark OR square)`
          )}&gsrlimit=25&prop=coordinates|langlinks|pageviews&lllang=tr&lllimit=25&colimit=25&pvipdays=7&format=json&origin=*`,
        4200
      ),
      fetchJson(
        `https://tr.wikipedia.org/w/api.php?action=query&list=search&srnamespace=14` +
          `&srsearch=${encodeURIComponent(
            `"${targetTr}" (anıtlar OR kuleler OR müzeler OR yapılar OR camiler OR medreseler OR kiliseler OR kaleler OR saraylar)`
          )}&srlimit=6&format=json&origin=*`,
        3800
      ),
    ]);

    const enCoordsByTrTitle = new Map();
    const mappedTrCandidates = [];

    const collectEnMapped = (res, requireRadiusCheck) => {
      Object.values(res?.query?.pages || {}).forEach((p) => {
        const trName = p.langlinks?.[0]?.['*'];
        if (!trName) return;
        const coord = p.coordinates?.[0] || null;
        if (requireRadiusCheck && isCity && hasCenter) {
          if (!coord || calcDistanceKm(lat, lon, coord.lat, coord.lon) > 35) return;
        }
        if (coord) {
          enCoordsByTrTitle.set(trName.toLocaleLowerCase('tr-TR'), {
            lat: coord.lat,
            lon: coord.lon,
          });
        }
        mappedTrCandidates.push({ title: trName, views: getPageViews(p) });
      });
    };

    collectEnMapped(enGeoRes, false);
    collectEnMapped(enSearchRes, true);

    mappedTrCandidates.sort((a, b) => b.views - a.views);
    const mappedTrTitles = Array.from(new Set(mappedTrCandidates.map((x) => x.title))).slice(0, 30);

    const targetPrefix = targetTr.slice(0, Math.min(4, targetTr.length)).toLocaleLowerCase('tr-TR');
    const matchedCategories = (catSearchRes?.query?.search || [])
      .map((h) => h.title)
      .filter((t) => t && t.toLocaleLowerCase('tr-TR').includes(targetPrefix))
      .slice(0, 3);

    const followUpTasks = [
      ...matchedCategories.map((catTitle) =>
        fetchJson(
          `https://tr.wikipedia.org/w/api.php?action=query&generator=categorymembers` +
            `&gcmtitle=${encodeURIComponent(catTitle)}&gcmtype=page&gcmlimit=40` +
            `&prop=coordinates|description|pageimages|info|pageviews&pvipdays=7` +
            `&inprop=url&piprop=thumbnail&pithumbsize=600&pilimit=40&colimit=40&format=json&origin=*`,
          4200
        )
      ),
    ];

    if (mappedTrTitles.length > 0) {
      followUpTasks.push(
        fetchJson(
          `https://tr.wikipedia.org/w/api.php?action=query&titles=${encodeURIComponent(mappedTrTitles.join('|'))}` +
            `&redirects=1&prop=coordinates|description|pageimages|info|pageviews&pvipdays=7` +
            `&inprop=url&piprop=thumbnail&pithumbsize=600&pilimit=35&colimit=35&format=json&origin=*`,
          4200
        )
      );
    }

    const followUpResponses = await Promise.all(followUpTasks);
    const allBatches = [
      ...(trGeoRes ? [{ data: trGeoRes, boost: 180, source: 'geo' }] : []),
      ...(trSearchRes ? [{ data: trSearchRes, boost: 220, source: 'search' }] : []),
      ...followUpResponses.map((data, i) => ({
        data,
        boost: i >= matchedCategories.length ? 240 : 120,
        source: i >= matchedCategories.length ? 'en_mapped' : 'cat',
      })),
    ];

    const candidates = [];

    allBatches.forEach(({ data, boost, source }) => {
      Object.values(data?.query?.pages || {}).forEach((p) => {
        if (p.missing !== undefined) return;
        const img = p.thumbnail?.source;
        if (isInvalidImage(img)) return;

        const title = (p.title || '').trim();
        const titleLower = title.toLocaleLowerCase('tr-TR');
        if (!title || excludeSet.has(titleLower)) return;

        const rawDesc = p.description || '';
        const combined = `${title} ${rawDesc}`;
        if (LANDMARK_NEGATIVE.test(combined)) return;
        if (!LANDMARK_POSITIVE.test(combined)) return;

        const coord = p.coordinates?.[0] || enCoordsByTrTitle.get(titleLower) || null;

        if (isCity && hasCenter) {
          if (coord) {
            if (calcDistanceKm(lat, lon, coord.lat, coord.lon) > 35) return;
          } else if (source === 'search') {
            return;
          }
        }

        candidates.push({
          id: `tr-${p.pageid}`,
          pageid: p.pageid,
          title,
          subtitle: sanitizeTurkishBadge(rawDesc, 'Simge Yapı & Kültür'),
          image: img,
          url: p.fullurl,
          coordLat: coord?.lat ?? null,
          coordLon: coord?.lon ?? null,
          score: getPageViews(p) + boost,
        });
      });
    });

    candidates.sort((a, b) => b.score - a.score);

    const selected = [];
    const seenIds = new Set();
    const seenTitles = new Set();

    for (const item of candidates) {
      if (selected.length >= 8) break;
      const k = item.title.toLocaleLowerCase('tr-TR');
      if (seenIds.has(item.pageid) || seenTitles.has(k)) continue;

      if (item.coordLat != null && item.coordLon != null) {
        const tooClose = selected.some(
          (existing) =>
            existing.coordLat != null &&
            calcDistanceKm(existing.coordLat, existing.coordLon, item.coordLat, item.coordLon) < 0.1
        );
        if (tooClose) continue;
      }

      seenIds.add(item.pageid);
      seenTitles.add(k);
      selected.push(item);
    }

    const { extracts, qids } = await fetchTrDetailsByIds(selected.map((x) => x.pageid));

    const missingQids = selected
      .filter((item) => item.coordLat == null || item.coordLon == null)
      .map((item) => qids[item.pageid])
      .filter(Boolean);

    const wdCoords = missingQids.length ? await fetchWikidataCoordsByQids(missingQids) : {};

    return selected.map((item) => {
      let coordLat = item.coordLat;
      let coordLon = item.coordLon;

      if (coordLat == null || coordLon == null) {
        const found = wdCoords[qids[item.pageid]];
        if (found) {
          const isValidDist =
            !isCity || !hasCenter || calcDistanceKm(lat, lon, found.lat, found.lon) <= 35;
          if (isValidDist) {
            coordLat = found.lat;
            coordLon = found.lon;
          }
        }
      }

      return {
        ...item,
        coordLat,
        coordLon,
        description:
          extracts[item.pageid] ||
          `${cityName || countryName} bölgesinde görülmesi gereken tarihi ve kültürel noktalardan biri.`,
      };
    });
  });
};

// =========================================================================
// YÖRESEL YEMEKLER (HIZLI TR WİKİPEDİA KATEGORİLERİ + WİKİDATA + MEALDB)
// =========================================================================
const WIKIDATA_FOOD_TYPES =
  'wd:Q746549 wd:Q182940 wd:Q41415 wd:Q13276 wd:Q477248 wd:Q10943 wd:Q7802';

const parseTrCategoryDishes = (batches, fallbackTag, scoreBoost) => {
  const items = [];
  batches.forEach((data) => {
    Object.values(data?.query?.pages || {}).forEach((p) => {
      if (p.missing !== undefined) return;
      if (p.coordinates?.length) return;

      const img = p.thumbnail?.source;
      if (isInvalidImage(img)) return;

      const title = (p.title || '').trim();
      const rawDesc = p.description || '';
      if (!title || FOOD_NEGATIVE.test(title) || FOOD_NEGATIVE.test(rawDesc)) return;

      const catNames = (p.categories || []).map((c) => c.title || '');
      if (catNames.some((n) => FOOD_CATEGORY_NEGATIVE.test(n))) return;

      items.push({
        id: `trcat-${p.pageid}`,
        name: title,
        trTitle: title,
        tag: sanitizeTurkishBadge(rawDesc, fallbackTag),
        trDescription: '',
        image: img,
        url: p.fullurl,
        score: getPageViews(p) + scoreBoost,
      });
    });
  });
  return items;
};

const fetchTrCategoriesDishes = async (categories, fallbackTag, scoreBoost) => {
  const uniqueCats = Array.from(new Set(categories.filter(Boolean))).slice(0, 4);
  if (!uniqueCats.length) return [];

  const batches = await Promise.all(
    uniqueCats.map((cat) =>
      fetchJson(
        `https://tr.wikipedia.org/w/api.php?action=query&generator=categorymembers` +
          `&gcmtitle=${encodeURIComponent(cat)}&gcmtype=page&gcmlimit=40` +
          `&prop=coordinates|categories|description|pageimages|info|pageviews&cllimit=20&colimit=40&pvipdays=7` +
          `&inprop=url&piprop=thumbnail&pithumbsize=600&pilimit=40&format=json&origin=*`,
        3800
      )
    )
  );

  return parseTrCategoryDishes(batches, fallbackTag, scoreBoost);
};

const fetchExactTrCityCuisineDishes = async (cleanCityTr) => {
  if (!cleanCityTr) return [];
  return fetchTrCategoriesDishes(
    [
      `Kategori:${cleanCityTr} mutfağı`,
      `Kategori:${cleanCityTr} yemekleri`,
      `Kategori:${cleanCityTr} tatlıları`,
    ],
    `${cleanCityTr} Mutfağı`,
    500000
  );
};

// Ülke düzeyinde hızlı Türkçe Wikipedia yemek/tatlı kategorileri (~300ms, 429 yok)
const fetchTrCountryCuisineDishesCached = (countryCode, countryName) => {
  const code = (countryCode || '').toUpperCase();
  const prefix = TR_COUNTRY_CUISINE_PREFIX[code] || cleanPlaceName(countryName);
  if (!prefix) return Promise.resolve([]);

  return cachedFetch(`tr_ctry_food_${code || prefix}`, WIKI_TTL_MS, async () => {
    const directCats = [
      `Kategori:${prefix} yemekleri`,
      `Kategori:${prefix} tatlıları`,
      `Kategori:${prefix} mutfağı`,
      `Kategori:${prefix} hamur işleri`,
    ];

    let items = await fetchTrCategoriesDishes(directCats, `${countryName || prefix} Mutfağı`, 50000);

    // Doğrudan kategori adları tutmadıysa Türkçe Wikipedia'da dinamik kategori ara
    if (items.length < 4 && countryName) {
      const catSearch = await fetchJson(
        `https://tr.wikipedia.org/w/api.php?action=query&list=search&srnamespace=14` +
          `&srsearch=${encodeURIComponent(`"${prefix}" (yemekleri OR tatlıları OR mutfağı)`)}` +
          `&srlimit=4&format=json&origin=*`,
        3200
      );
      const foundCats = (catSearch?.query?.search || [])
        .map((s) => s.title)
        .filter((t) => t && !directCats.includes(t));

      if (foundCats.length) {
        const extra = await fetchTrCategoriesDishes(
          foundCats,
          `${countryName || prefix} Mutfağı`,
          40000
        );
        items = [...items, ...extra];
      }
    }

    return items;
  });
};

// Şehir özelinde hafif Wikidata SPARQL (yalnızca şehir QID'si için)
const queryWikidataCityDishes = async (cityQid, cleanCityTr, limit = 8) => {
  if (!cityQid) return [];

  const sparql = `
    SELECT ?item ?itemLabel ?itemDescription ?img ?wiki ?sitelinks WHERE {
      {
        SELECT ?item (SAMPLE(?image) AS ?img) (SAMPLE(?trWiki) AS ?wiki) (MAX(?sl) AS ?sitelinks) WHERE {
          ?item wdt:P495 wd:${cityQid} .
          VALUES ?foodType { ${WIKIDATA_FOOD_TYPES} }
          ?item wdt:P31 ?foodType .
          ?item wdt:P18 ?image .
          ?item wikibase:sitelinks ?sl .
          FILTER NOT EXISTS { ?item wdt:P625 ?coord }
          OPTIONAL {
            ?trWiki schema:about ?item ;
                    schema:isPartOf <https://tr.wikipedia.org/> .
          }
        }
        GROUP BY ?item
        ORDER BY DESC(?sitelinks)
        LIMIT ${limit}
      }
      SERVICE wikibase:label { bd:serviceParam wikibase:language "tr,en". }
    }
    ORDER BY DESC(?sitelinks)
  `;

  const data = await fetchJson(
    `https://query.wikidata.org/sparql?format=json&query=${encodeURIComponent(sparql)}`,
    3600
  );
  const rows = data?.results?.bindings || [];

  return rows
    .map((r) => {
      const name = (r.itemLabel?.value || '').trim();
      const image = toCommonsThumb(r.img?.value);
      if (!name || /^Q\d+$/.test(name) || !image || FOOD_NEGATIVE.test(name)) return null;

      const wikiUrl = r.wiki?.value || null;
      const trTitle = wikiUrl
        ? decodeURIComponent(wikiUrl.split('/wiki/')[1] || '').replace(/_/g, ' ')
        : null;
      const isTrDesc = r.itemDescription?.['xml:lang'] === 'tr';
      const trDesc = isTrDesc ? r.itemDescription.value : '';
      if (trDesc && FOOD_NEGATIVE.test(trDesc)) return null;

      return {
        id: `wd-city-${r.item?.value?.split('/').pop() || name}`,
        name,
        trTitle,
        tag: trDesc || `${cleanCityTr} Mutfağı`,
        trDescription: trDesc,
        image,
        url: wikiUrl || r.item?.value,
        score: Number(r.sitelinks?.value || 0) * 5 + 300000 + (trTitle ? 2000 : 0),
      };
    })
    .filter(Boolean);
};

// Yalnızca Türkçe Wikipedia'da yeterli sonuç yoksa devreye giren yedek Wikidata ülke sorgusu
const fetchCountryDishesWikidataFallback = (countryCode, countryName) => {
  if (!countryCode) return Promise.resolve([]);
  const code = countryCode.toUpperCase();

  return cachedFetch(`wd_ctry_food_${code}`, WIKI_TTL_MS, async () => {
    const sparql = `
      SELECT ?item ?itemLabel ?itemDescription ?img ?wiki ?sitelinks WHERE {
        {
          SELECT ?item (SAMPLE(?image) AS ?img) (SAMPLE(?trWiki) AS ?wiki) (MAX(?sl) AS ?sitelinks) WHERE {
            ?country wdt:P297 "${code}" .
            ?item wdt:P495 ?country .
            VALUES ?foodType { ${WIKIDATA_FOOD_TYPES} }
            ?item wdt:P31 ?foodType .
            ?item wdt:P18 ?image .
            ?item wikibase:sitelinks ?sl .
            FILTER NOT EXISTS { ?item wdt:P625 ?coord }
            OPTIONAL {
              ?trWiki schema:about ?item ;
                      schema:isPartOf <https://tr.wikipedia.org/> .
            }
          }
          GROUP BY ?item
          ORDER BY DESC(?sitelinks)
          LIMIT 10
        }
        SERVICE wikibase:label { bd:serviceParam wikibase:language "tr,en". }
      }
      ORDER BY DESC(?sitelinks)
    `;

    const data = await fetchJson(
      `https://query.wikidata.org/sparql?format=json&query=${encodeURIComponent(sparql)}`,
      5500
    );
    const rows = data?.results?.bindings || [];

    return rows
      .map((r) => {
        const name = (r.itemLabel?.value || '').trim();
        const image = toCommonsThumb(r.img?.value);
        if (!name || /^Q\d+$/.test(name) || !image || FOOD_NEGATIVE.test(name)) return null;

        const wikiUrl = r.wiki?.value || null;
        const trTitle = wikiUrl
          ? decodeURIComponent(wikiUrl.split('/wiki/')[1] || '').replace(/_/g, ' ')
          : null;
        const isTrDesc = r.itemDescription?.['xml:lang'] === 'tr';
        const trDesc = isTrDesc ? r.itemDescription.value : '';
        if (trDesc && FOOD_NEGATIVE.test(trDesc)) return null;

        return {
          id: `wd-ctry-${r.item?.value?.split('/').pop() || name}`,
          name,
          trTitle,
          tag: trDesc || `${countryName} Mutfağı`,
          trDescription: trDesc,
          image,
          url: wikiUrl || r.item?.value,
          score: Number(r.sitelinks?.value || 0) * 5 + (trTitle ? 2000 : 0),
        };
      })
      .filter(Boolean);
  });
};

const fetchMealDbFallback = async (countryCode, countryName) => {
  const area = COUNTRY_TO_MEALDB_AREA[(countryCode || '').toUpperCase()];
  if (!area) return [];
  const data = await fetchJson(
    `https://www.themealdb.com/api/json/v1/1/filter.php?a=${encodeURIComponent(area)}`,
    5000
  );
  const meals = data?.meals || [];
  return meals.slice(0, 6).map((m) => ({
    id: `mealdb-${m.idMeal}`,
    name: m.strMeal,
    trTitle: null,
    tag: `${countryName} Mutfağı`,
    trDescription: `${countryName} mutfağının öne çıkan geleneksel yemeklerinden biri.`,
    image: m.strMealThumb,
    url: `https://www.themealdb.com/meal/${m.idMeal}`,
    score: 1,
  }));
};

export const fetchFoodsCached = ({
  cityName,
  englishName,
  parentCityName,
  countryName,
  countryCode,
}) => {
  const cleanCityTr = cleanPlaceName(cityName);
  const cleanCityEn = cleanPlaceName(englishName || cityName);
  const cleanParentTr = cleanPlaceName(parentCityName);
  const key = `food_${countryCode || ''}_${cleanCityTr || countryName}_${cleanParentTr || ''}`;

  return cachedFetch(key, WIKI_TTL_MS, async () => {
    const trCityPromise = cleanCityTr
      ? fetchExactTrCityCuisineDishes(cleanCityTr)
      : Promise.resolve([]);

    const trParentPromise =
      cleanParentTr && cleanParentTr !== cleanCityTr
        ? fetchExactTrCityCuisineDishes(cleanParentTr)
        : Promise.resolve([]);

    const trCountryPromise = fetchTrCountryCuisineDishesCached(countryCode, countryName);

    const sumPromise = cleanCityTr
      ? fetchTurkishSummaryCached({ trTitle: cleanCityTr, enTitle: cleanCityEn })
      : Promise.resolve(null);

    const [trCityDishes, trParentDishes] = await Promise.all([trCityPromise, trParentPromise]);
    const localTrDishes = [...trCityDishes, ...trParentDishes];
    let combined = [];

    if (localTrDishes.length >= 5) {
      // Şehir/il mutfağında zaten 5+ doğrulanmış yemek varsa anında çık
      combined = localTrDishes;
    } else {
      const wdCityPromise = sumPromise.then((sum) =>
        sum?.qid ? queryWikidataCityDishes(sum.qid, cleanCityTr, 6) : []
      );
      const [trCountryDishes, wdCityDishes] = await Promise.all([
        trCountryPromise,
        wdCityPromise,
      ]);
      combined = [...localTrDishes, ...wdCityDishes, ...trCountryDishes];
    }

    // Yalnızca Türkçe Wikipedia'da yeterli kayıt yoksa Wikidata ülke + MealDB yedeğine düş
    if (combined.length < 4 && countryCode) {
      const wdCountryDishes = await fetchCountryDishesWikidataFallback(countryCode, countryName);
      combined = [...combined, ...wdCountryDishes];
    }

    if (combined.length < 3 && countryCode) {
      const mealDbItems = await fetchMealDbFallback(countryCode, countryName);
      combined = [...combined, ...mealDbItems];
    }

    combined.sort((a, b) => b.score - a.score);

    const selected = [];
    const seen = new Set();
    for (const dish of combined) {
      if (selected.length >= 5) break;
      const dedupe = normalizeDedupeKey(dish.trTitle || dish.name);
      if (!dedupe || seen.has(dedupe)) continue;
      seen.add(dedupe);
      selected.push(dish);
    }

    const trTitles = selected.map((d) => d.trTitle).filter(Boolean);
    const extractsMap = await fetchTrExtractsByTitles(trTitles);

    return selected.map((dish) => {
      const lookupKey = normalizeDedupeKey(dish.trTitle || dish.name);
      const wikiExtract = extractsMap[lookupKey] || null;
      return {
        id: dish.id,
        name: dish.trTitle || dish.name,
        tag: dish.tag,
        description:
          wikiExtract ||
          dish.trDescription ||
          `${cleanCityTr || cleanParentTr || countryName} yöresine özgü geleneksel lezzet.`,
        image: dish.image,
        url: dish.url,
      };
    });
  });
};

export const prefetchDestination = (dest) => {
  if (!dest) return;
  const {
    type,
    countryName,
    countryAltName,
    countryCode,
    cityName,
    englishName,
    parentCityName,
    lat,
    lon,
  } = dest;

  if (type === 'city') {
    fetchTurkishSummaryCached({ trTitle: cityName, enTitle: englishName || cityName });
    fetchFoodsCached({ cityName, englishName, parentCityName, countryName, countryCode });
    resolveExactCoordinatesCached({
      cityName,
      englishName,
      countryCode,
      initialLat: lat,
      initialLon: lon,
    });
    if (lat != null && lon != null) {
      fetchWeatherCached(lat, lon);
      fetchAttractionsCached({
        type,
        lat,
        lon,
        cityName,
        englishName,
        countryName,
        countryAltName,
        countryCode,
      });
    }
  } else {
    fetchCountryMetaCached(countryCode);
    fetchTurkishSummaryCached({ trTitle: countryName, enTitle: countryAltName || countryName });
    fetchFoodsCached({ cityName: '', englishName: '', countryName, countryCode });
  }
};