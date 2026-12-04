const CACHE_PREFIX = 'na_cache_v9_';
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
      if (result !== null && result !== undefined) {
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

const LANDMARK_POSITIVE =
  /(müze|saray|cami|camii|kilise|katedral|bazilika|kule|kulesi|kale|kalesi|hisar|hisarı|meydan|meydanı|anıt|anıtı|tapınak|park|parkı|bahçe|bahçesi|köprü|köprüsü|çeşme|çeşmesi|çarşı|çarşısı|tiyatro|opera|amfitiyatro|antik|harabe|manastır|sinagog|gökdelen|kapı|kapısı|medrese|medresesi|kümbet|kümbetler|türbe|türbesi|bedesten|bedesteni|hanı|hamam|hamamı|şelale|şelalesi|konak|konağı|köşk|köşkü|kongre|tabya|tabyası|kanyon|kanyonu|mağara|mağarası|forum|panteon|kolezyum|şato|şatosu|köyü|ada|adası|kıyı|sahil)/i;

const LANDMARK_NEGATIVE =
  /(futbol|takım|kulübü|stadyum|siyasetçi|oyuncu|şarkıcı|albüm|film|dizi|roman|kitap|istasyon|garı|havalimanı|üniversite|belediye|ilçesi|mahallesi|şirket|banka|gazete|savaş|antlaşma|seçim|listesi|mezarlığı|hastane|lisesi|okul|otogar|metro|hattı|köprübaşı)/i;

const FOOD_NEGATIVE =
  /(mutfağı$|cuisine$|listesi|list of|tarihi|history|stadyum|stade|arena|kort|tenis|futbol|spor|anıt|anıtı|takı$|parkı$|kule|kulesi|kale|kalesi|köprü|tablo|tablosu|ressam|heykel|film|filmi|dizi|dizisi|roman|kitap|şarkı|albüm|tiyatro|opera|müze|müzesi|saray|kilise|cami|restoran|lokanta|bistro|kafe|rehber|rehberi|şef|aşçı|meslek|unvan|şirket|marka|festival|kültür|gelenek|bölgesi|ilçesi|ili$|şehri|köyü|imparatorluğu|kurumu|derneği|üniversitesi|bakanlığı|sofrası|kültürü|mutfak eşyası|tencere|bıçak|çatal|kaşık|fırın$|ocak$|tarım|hayvancılık|ekonomi|^(su|tuz|un|şeker|yağ|et|süt|yumurta|soğan|sarımsak|domates|biber|patates|pirinç|buğday|tereyağı|zeytinyağı|yoğurt|bal|ekmek|şarap|bira|baharat|peynir|kahve|çay)$)/i;

const FOOD_CATEGORY_NEGATIVE =
  /(tablolar|resimler|filmler|romanlar|kitaplar|müzeler|yapılar|anıtlar|stadyumlar|spor|tenis|futbol|parklar|binalar|kişiler|ressamlar|şarkılar|albümler|diziler|oyunlar|futbolcular|yazarlar|şirketler|restoranlar|lokantalar|aşçılar|şefler|yerleşim|ilçeler|köyler|mahalleler)/i;

const ENGLISH_BADGE_HINT =
  /\b(the|and|with|from|in|of|dish|food|cheese|bread|dessert|pastry|cake|soup|meat|museum|palace|church|temple|shrine|monument|tower|castle|square|park|bridge|historic|located|traditional|type of|made with|italian|japanese|turkish|french|spanish|american|swiss|roman|building|landmark)\b/i;

const cleanPlaceName = (name) =>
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
  return httpsUrl.includes('?') ? httpsUrl : `${httpsUrl}?width=700`;
};

const fetchJson = async (url, timeoutMs = 5500) => {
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
  const data = await fetchJson(url, 4200);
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
  const data = await fetchJson(url, 4500);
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
  const unique = Array.from(new Set(titles.filter(Boolean))).slice(0, 12);
  if (!unique.length) return {};
  const url =
    `https://tr.wikipedia.org/w/api.php?action=query&titles=${encodeURIComponent(unique.join('|'))}` +
    `&redirects=1&prop=extracts&exintro=1&explaintext=1&exsentences=2&format=json&origin=*`;
  const data = await fetchJson(url, 4200);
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
  return cachedFetch(`meta_${countryCode}`, WIKI_TTL_MS, async () => {
    const arr = await fetchJson(`https://restcountries.com/v3.1/alpha/${countryCode}`, 4200);
    return Array.isArray(arr) ? arr[0] : arr;
  });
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
            4000
          )
        : Promise.resolve(null),
      cleanEn
        ? fetchJson(
            `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(cleanEn)}`,
            4000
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
          3800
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
      const target = cityName.toLocaleLowerCase('tr-TR');
      const enTarget = (englishName || '').toLocaleLowerCase('en-US');
      const matchFn = (item) => {
        const n = (item.name || '').toLocaleLowerCase('tr-TR');
        return n === target || (enTarget && n === enTarget);
      };
      const found =
        City.getCitiesOfCountry(countryCode).find(matchFn) ||
        State.getStatesOfCountry(countryCode).find(matchFn);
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
        `&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m` +
        `&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=5`,
      4500
    );
    if (openMeteo?.current) return openMeteo;

    const wttr = await fetchJson(`https://wttr.in/${lat},${lon}?format=j1`, 4500);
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
// GEZİLECEK YERLER (COĞRAFİ DOĞRULAMALI + TAM HARİTA KOORDİNATI + %100 TÜRKÇE)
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
  const key = `att_${type}_${countryCode || ''}_${cleanCity || countryName}`;

  return cachedFetch(key, WIKI_TTL_MS, async () => {
    const excludeSet = new Set(
      [cityName, cleanCity, englishName, countryName, countryAltName]
        .filter(Boolean)
        .map((s) => s.toLocaleLowerCase('tr-TR'))
    );

    const isCity = type === 'city';
    const hasCenter = lat != null && lon != null;
    const targetTr = isCity ? cleanCity || cityName : countryName;

    const [trGeoRes, catSearchRes, enGeoRes] = await Promise.all([
      hasCenter
        ? fetchJson(
            `https://tr.wikipedia.org/w/api.php?action=query&generator=geosearch` +
              `&ggscoord=${lat}|${lon}&ggsradius=10000&ggslimit=50` +
              `&prop=coordinates|description|pageimages|info|pageviews&pvipdays=7` +
              `&inprop=url&piprop=thumbnail&pithumbsize=600&pilimit=50&colimit=50&format=json&origin=*`,
            4500
          )
        : Promise.resolve(null),
      fetchJson(
        `https://tr.wikipedia.org/w/api.php?action=query&list=search&srnamespace=14` +
          `&srsearch=${encodeURIComponent(
            `"${targetTr}" (yapılar OR camiler OR müzeler OR medreseler OR kiliseler OR kaleler OR anıtlar OR saraylar OR meydanlar)`
          )}&srlimit=6&format=json&origin=*`,
        4000
      ),
      hasCenter
        ? fetchJson(
            `https://en.wikipedia.org/w/api.php?action=query&generator=geosearch` +
              `&ggscoord=${lat}|${lon}&ggsradius=10000&ggslimit=50` +
              `&prop=coordinates|langlinks|pageviews&lllang=tr&lllimit=50&colimit=50&pvipdays=7&format=json&origin=*`,
            4500
          )
        : Promise.resolve(null),
    ]);

    const enCoordsByTrTitle = new Map();
    Object.values(enGeoRes?.query?.pages || {}).forEach((p) => {
      const trName = p.langlinks?.[0]?.['*'];
      const coord = p.coordinates?.[0];
      if (trName && coord) {
        enCoordsByTrTitle.set(trName.toLocaleLowerCase('tr-TR'), {
          lat: coord.lat,
          lon: coord.lon,
        });
      }
    });

    const mappedTrTitles = Object.values(enGeoRes?.query?.pages || {})
      .filter((p) => p.langlinks?.[0]?.['*'])
      .sort((a, b) => getPageViews(b) - getPageViews(a))
      .slice(0, 25)
      .map((p) => p.langlinks[0]['*']);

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
          4500
        )
      ),
    ];

    if (mappedTrTitles.length > 0) {
      followUpTasks.push(
        fetchJson(
          `https://tr.wikipedia.org/w/api.php?action=query&titles=${encodeURIComponent(mappedTrTitles.join('|'))}` +
            `&redirects=1&prop=coordinates|description|pageimages|info|pageviews&pvipdays=7` +
            `&inprop=url&piprop=thumbnail&pithumbsize=600&pilimit=30&colimit=30&format=json&origin=*`,
          4500
        )
      );
    }

    const followUpResponses = await Promise.all(followUpTasks);
    const allBatches = [
      ...(trGeoRes ? [{ data: trGeoRes, boost: 200 }] : []),
      ...followUpResponses.map((data) => ({ data, boost: 120 })),
    ];

    const candidates = [];

    allBatches.forEach(({ data, boost }) => {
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
        if (isCity && hasCenter && coord) {
          if (calcDistanceKm(lat, lon, coord.lat, coord.lon) > 45) return;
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
            !isCity || !hasCenter || calcDistanceKm(lat, lon, found.lat, found.lon) <= 45;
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
// YÖRESEL YEMEKLER (SIFIR YAPI/STADYUM SIZINTISI — KOORDİNAT YASAKLI)
// =========================================================================
const WIKIDATA_FOOD_TYPES =
  'wd:Q746549 wd:Q182940 wd:Q41415 wd:Q13276 wd:Q477248 wd:Q10943 wd:Q7802 wd:Q178';

const fetchExactTrCityCuisineDishes = async (cleanCityTr) => {
  if (!cleanCityTr) return [];

  const exactCategories = [
    `Kategori:${cleanCityTr} mutfağı`,
    `Kategori:${cleanCityTr} yemekleri`,
    `Kategori:${cleanCityTr} tatlıları`,
  ];

  const batches = await Promise.all(
    exactCategories.map((cat) =>
      fetchJson(
        `https://tr.wikipedia.org/w/api.php?action=query&generator=categorymembers` +
          `&gcmtitle=${encodeURIComponent(cat)}&gcmtype=page&gcmlimit=35` +
          `&prop=coordinates|categories|description|pageimages|info|pageviews&cllimit=20&colimit=35&pvipdays=7` +
          `&inprop=url&piprop=thumbnail&pithumbsize=600&pilimit=35&format=json&origin=*`,
        4500
      )
    )
  );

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
        tag: sanitizeTurkishBadge(rawDesc, `${cleanCityTr} Mutfağı`),
        trDescription: '',
        image: img,
        url: p.fullurl,
        score: getPageViews(p) + 500000,
      });
    });
  });

  return items;
};

const queryWikidataCityAndRegionDishes = async (cityQid, cleanCityTr, limit = 10) => {
  if (!cityQid) return [];

  const sparql = `
    SELECT ?item ?itemLabel ?itemDescription ?img ?wiki ?sitelinks ?isExact WHERE {
      {
        SELECT ?item (SAMPLE(?image) AS ?img) (SAMPLE(?trWiki) AS ?wiki) (MAX(?sl) AS ?sitelinks) (MAX(?exact) AS ?isExact) WHERE {
          {
            BIND(wd:${cityQid} AS ?loc)
            BIND(1 AS ?exact)
          } UNION {
            wd:${cityQid} wdt:P131 ?loc .
            FILTER NOT EXISTS { ?loc wdt:P31 wd:Q6256 }
            BIND(0 AS ?exact)
          }
          {
            ?item wdt:P495 ?loc .
          } UNION {
            ?cuisine wdt:P495|wdt:P276|wdt:P131 ?loc .
            ?cuisine wdt:P31/wdt:P279? wd:Q1778821 .
            ?item wdt:P361 ?cuisine .
          }
          VALUES ?foodType { ${WIKIDATA_FOOD_TYPES} }
          ?item (wdt:P31|wdt:P279)/wdt:P279? ?foodType .
          ?item wdt:P18 ?image .
          ?item wikibase:sitelinks ?sl .
          FILTER NOT EXISTS { ?item wdt:P625 ?coord }
          FILTER NOT EXISTS { ?item wdt:P31/wdt:P279? wd:Q41176 }
          FILTER NOT EXISTS { ?item wdt:P31/wdt:P279? wd:Q811979 }
          FILTER NOT EXISTS { ?item wdt:P31/wdt:P279? wd:Q838948 }
          FILTER NOT EXISTS { ?item wdt:P31/wdt:P279? wd:Q43229 }
          FILTER NOT EXISTS { ?item wdt:P31 wd:Q5 }
          FILTER NOT EXISTS { ?item wdt:P31 wd:Q16521 }
          OPTIONAL {
            ?trWiki schema:about ?item ;
                    schema:isPartOf <https://tr.wikipedia.org/> .
          }
        }
        GROUP BY ?item
        ORDER BY DESC(?isExact) DESC(?sitelinks)
        LIMIT ${limit}
      }
      SERVICE wikibase:label { bd:serviceParam wikibase:language "tr,en". }
    }
    ORDER BY DESC(?isExact) DESC(?sitelinks)
  `;

  const data = await fetchJson(
    `https://query.wikidata.org/sparql?format=json&query=${encodeURIComponent(sparql)}`,
    7500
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

      const isExact = Number(r.isExact?.value || 0) === 1;

      return {
        id: `wd-city-${r.item?.value?.split('/').pop() || name}`,
        name,
        trTitle,
        tag: trDesc || (isExact ? `${cleanCityTr} Mutfağı` : `${cleanCityTr} Bölgesi Lezzeti`),
        trDescription: trDesc,
        image,
        url: wikiUrl || r.item?.value,
        score: Number(r.sitelinks?.value || 0) * 5 + (isExact ? 300000 : 100000) + (trTitle ? 2000 : 0),
      };
    })
    .filter(Boolean);
};

const queryWikidataCountryDishes = async (countryCode, countryName, limit = 14) => {
  if (!countryCode) return [];

  const sparql = `
    SELECT ?item ?itemLabel ?itemDescription ?img ?wiki ?sitelinks WHERE {
      {
        SELECT ?item (SAMPLE(?image) AS ?img) (SAMPLE(?trWiki) AS ?wiki) (MAX(?sl) AS ?sitelinks) WHERE {
          ?country wdt:P297 "${countryCode.toUpperCase()}" .
          ?item wdt:P495 ?country .
          VALUES ?foodType { ${WIKIDATA_FOOD_TYPES} }
          ?item (wdt:P31|wdt:P279)/wdt:P279? ?foodType .
          ?item wdt:P18 ?image .
          ?item wikibase:sitelinks ?sl .
          FILTER NOT EXISTS { ?item wdt:P625 ?coord }
          FILTER NOT EXISTS { ?item wdt:P31/wdt:P279? wd:Q41176 }
          FILTER NOT EXISTS { ?item wdt:P31/wdt:P279? wd:Q811979 }
          FILTER NOT EXISTS { ?item wdt:P31/wdt:P279? wd:Q838948 }
          FILTER NOT EXISTS { ?item wdt:P31/wdt:P279? wd:Q43229 }
          FILTER NOT EXISTS { ?item wdt:P31 wd:Q5 }
          FILTER NOT EXISTS { ?item wdt:P31 wd:Q16521 }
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
    7500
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
};

const fetchMealDbFallback = async (countryCode, countryName) => {
  const area = COUNTRY_TO_MEALDB_AREA[(countryCode || '').toUpperCase()];
  if (!area) return [];
  const data = await fetchJson(
    `https://www.themealdb.com/api/json/v1/1/filter.php?a=${encodeURIComponent(area)}`,
    4500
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

export const fetchFoodsCached = ({ cityName, englishName, countryName, countryCode }) => {
  const cleanCityTr = cleanPlaceName(cityName);
  const cleanCityEn = cleanPlaceName(englishName || cityName);
  const key = `food_${countryCode || ''}_${cleanCityTr || countryName}`;

  return cachedFetch(key, WIKI_TTL_MS, async () => {
    const sumPromise = cleanCityTr
      ? fetchTurkishSummaryCached({ trTitle: cleanCityTr, enTitle: cleanCityEn })
      : Promise.resolve(null);

    const [summary, trCityDishes, countryDishes] = await Promise.all([
      sumPromise,
      cleanCityTr ? fetchExactTrCityCuisineDishes(cleanCityTr) : Promise.resolve([]),
      countryCode ? queryWikidataCountryDishes(countryCode, countryName, 14) : Promise.resolve([]),
    ]);

    const cityQid = summary?.qid || null;
    const wdCityDishes = cityQid
      ? await queryWikidataCityAndRegionDishes(cityQid, cleanCityTr, 10)
      : [];

    let combined = [...trCityDishes, ...wdCityDishes, ...countryDishes];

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
          `${cleanCityTr || countryName} yöresine özgü geleneksel lezzet.`,
        image: dish.image,
        url: dish.url,
      };
    });
  });
};

export const prefetchDestination = (dest) => {
  if (!dest) return;
  const { type, countryName, countryAltName, countryCode, cityName, englishName, lat, lon } = dest;

  if (type === 'city') {
    fetchTurkishSummaryCached({ trTitle: cityName, enTitle: englishName || cityName });
    fetchFoodsCached({ cityName, englishName, countryName, countryCode });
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