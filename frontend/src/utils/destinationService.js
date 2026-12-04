const CACHE_PREFIX = 'na_cache_v5_';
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

const LANDMARK_POSITIVE =
  /(müze|saray|cami|camii|kilise|katedral|bazilika|kule|kulesi|kale|kalesi|hisar|hisarı|meydan|meydanı|anıt|anıtı|tapınak|park|parkı|bahçe|bahçesi|köprü|köprüsü|çeşme|çeşmesi|çarşı|çarşısı|tiyatro|opera|amfitiyatro|antik|harabe|manastır|sinagog|gökdelen|kapı|kapısı|medrese|medresesi|kümbet|kümbetler|türbe|türbesi|bedesten|bedesteni|hanı|hamam|hamamı|şelale|şelalesi|konak|konağı|köşk|köşkü|kongre|tabya|tabyası|kanyon|kanyonu|mağara|mağarası|forum|panteon|kolezyum|şato|şatosu|köyü|ada|adası|kıyı|sahil)/i;

const LANDMARK_NEGATIVE =
  /(futbol|takım|kulübü|stadyum|siyasetçi|oyuncu|şarkıcı|albüm|film|dizi|roman|kitap|istasyon|garı|havalimanı|üniversite|belediye|ilçesi|mahallesi|şirket|banka|gazete|savaş|antlaşma|seçim|listesi|mezarlığı|hastane|lisesi|okul|otogar|metro|hattı|köprübaşı)/i;

const FOOD_POSITIVE =
  /(yemek|yemeği|tatlı|tatlısı|çorba|çorbası|ekmek|ekmeği|hamur|börek|böreği|kebap|kebabı|pilav|pilavı|meze|peynir|peyniri|makarna|salata|salatası|pasta|pastası|kurabiye|helva|helvası|pide|pidesi|lahmacun|mantı|mantısı|köfte|köftesi|dolma|dolması|sarma|sarması|dondurma|aşı|kavurma|kadayıf|baklava|künefe|simit|sucuk|pastırma|lokum|tantuni|kokoreç|güveç|yahni|tava|sütlaç|keşkek|tarhana|cağ|kete|ketesi|hıngel|çörek|çöreği|poğaça|gözleme|krep|sufle|ekler|profiterol|makaron|kruvasan|baget|tart|turta|kiş|ratatuy|pizza|risotto|lazanya|tiramisu|suşi|ramen|tempura|moçi|udon|soba|paella|fondü|rösti|tapas|churros|gelato|omlet|sote|puding|bisküvi|şekerleme|çikolata|aşure|kazandibi|tulumba|revani|civil|lor|sos|sosu|sandviç|döner|iskender|dürüm|taco|burrito|köri|erişte|eriştesi|kızartma|haşlama|ızgara|şerbetli)/i;

const FOOD_NEGATIVE =
  /(mutfağı$|cuisine$|listesi|list of|tarihi|history|tablo|tablosu|ressam|heykel|film|filmi|dizi|dizisi|roman|kitap|şarkı|albüm|tiyatro|opera|müze|müzesi|saray|kilise|cami|restoran|lokanta|bistro|kafe|rehber|rehberi|şef|aşçı|meslek|unvan|şirket|marka|festival|kültür|gelenek|bölgesi|ilçesi|ili$|şehri|köyü|imparatorluğu|kurumu|derneği|üniversitesi|bakanlığı|sofrası|kültürü|mutfak eşyası|tencere|bıçak|çatal|kaşık|fırın$|ocak$|tarım|hayvancılık|ekonomi|^(su|tuz|un|şeker|yağ|et|süt|yumurta|soğan|sarımsak|domates|biber|patates|pirinç|buğday|tereyağı|zeytinyağı|yoğurt|bal|ekmek|şarap|bira|baharat|peynir|kahve|çay)$)/i;

const FOOD_CATEGORY_POSITIVE =
  /(mutfağı|mutfakları|yemekleri|yemekler|tatlıları|tatlılar|çorbaları|çorbalar|börekleri|börekler|kebapları|kebaplar|peynirleri|peynirler|ekmekleri|ekmekler|hamur işleri|makarnaları|makarnalar|pizzalar|salataları|mezeleri|pastaları|kurabiyeleri|helvaları|köfteleri|dolmaları|sarmaları|pilavları|et yemekleri|sebze yemekleri|sokak yemekleri|dondurmalar|sosları|soslar)/i;

const FOOD_CATEGORY_NEGATIVE =
  /(tablolar|resimler|filmler|romanlar|kitaplar|müzeler|yapılar|kişiler|ressamlar|şarkılar|albümler|diziler|oyunlar|futbolcular|yazarlar|şirketler|restoranlar|lokantalar|aşçılar|şefler)/i;

const DISH_SUBCAT_ALLOW =
  /(yemek|tatlı|çorba|ekmek|hamur|peynir|kebap|makarna|börek|salata|meze|pasta|kurabiye|pizza|pilav|dolma|sarma|köfte|dondurma|sos)/i;

const DISH_SUBCAT_BLOCK =
  /(şirket|restoran|lokanta|aşçı|şef|kitap|tarih|şarap|bira|alkol|içki|marka|taslak|kişi|kültür|liste)/i;

const CUISINE_BLOCKED = /(antik|orta çağ|bizans|osmanlı|tarihi|listesi|fast food|vejetaryen|vegan)/i;

const ENGLISH_BADGE_HINT =
  /\b(the|and|with|from|in|of|dish|food|cheese|bread|dessert|pastry|cake|soup|meat|museum|palace|church|temple|shrine|monument|tower|castle|square|park|bridge|historic|located|traditional|type of|made with|italian|japanese|turkish|french|spanish|american|swiss|roman|building|landmark)\b/i;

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

const hasValidFoodCategories = (categories) => {
  const names = (categories || []).map((c) => c.title || '');
  if (!names.length) return false;
  if (names.some((n) => FOOD_CATEGORY_NEGATIVE.test(n))) return false;
  return names.some((n) => FOOD_CATEGORY_POSITIVE.test(n));
};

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

const fetchTrExtractsByIds = async (pageIds) => {
  const uniqueIds = Array.from(new Set(pageIds)).slice(0, 18);
  if (!uniqueIds.length) return {};
  const url =
    `https://tr.wikipedia.org/w/api.php?action=query&pageids=${uniqueIds.join('|')}` +
    `&prop=extracts&exintro=1&explaintext=1&exsentences=2&exlimit=${uniqueIds.length}&format=json&origin=*`;
  const data = await fetchJson(url, 4000);
  const map = {};
  Object.values(data?.query?.pages || {}).forEach((p) => {
    if (p.extract) map[p.pageid] = p.extract;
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
  const key = `sum_${trTitle || ''}_${enTitle || ''}`;
  return cachedFetch(key, WIKI_TTL_MS, async () => {
    const [trData, enData] = await Promise.all([
      trTitle
        ? fetchJson(
            `https://tr.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(trTitle)}`,
            4000
          )
        : Promise.resolve(null),
      enTitle
        ? fetchJson(
            `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(enTitle)}`,
            4000
          )
        : Promise.resolve(null),
    ]);

    const validTr = trData?.extract && trData.type !== 'disambiguation' ? trData : null;
    const coverImage =
      validTr?.originalimage?.source ||
      validTr?.thumbnail?.source ||
      enData?.originalimage?.source ||
      enData?.thumbnail?.source ||
      null;

    return {
      extract: validTr?.extract || null,
      coverImage,
      coordinates: validTr?.coordinates || enData?.coordinates || null,
      pageUrl: validTr?.content_urls?.desktop?.page || null,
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
  const key = `geo_${countryCode || ''}_${cityName || ''}_${englishName || ''}`;
  return cachedFetch(key, WIKI_TTL_MS, async () => {
    let lat = initialLat ?? null;
    let lon = initialLon ?? null;
    let population = null;
    let timezone = null;

    const queries = [];
    if (englishName) queries.push({ q: englishName, lang: 'en' });
    if (cityName && cityName !== englishName) queries.push({ q: cityName, lang: 'tr' });
    if (queries.length === 0 && cityName) queries.push({ q: cityName, lang: 'en' });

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
        `¤t=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m` +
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
  const key = `att_${type}_${countryCode || ''}_${cityName || countryName}`;
  return cachedFetch(key, WIKI_TTL_MS, async () => {
    const excludeSet = new Set(
      [cityName, englishName, countryName, countryAltName]
        .filter(Boolean)
        .map((s) => s.toLocaleLowerCase('tr-TR'))
    );

    const isCity = type === 'city';
    const hasCenter = lat != null && lon != null;
    const targetTr = isCity ? cityName : countryName;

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
              `&prop=langlinks|pageviews&lllang=tr&lllimit=50&pvipdays=7&format=json&origin=*`,
            4500
          )
        : Promise.resolve(null),
    ]);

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

        const coord = p.coordinates?.[0];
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
      const key = item.title.toLocaleLowerCase('tr-TR');
      if (seenIds.has(item.pageid) || seenTitles.has(key)) continue;

      if (item.coordLat != null && item.coordLon != null) {
        const tooClose = selected.some(
          (existing) =>
            existing.coordLat != null &&
            calcDistanceKm(existing.coordLat, existing.coordLon, item.coordLat, item.coordLon) < 0.1
        );
        if (tooClose) continue;
      }

      seenIds.add(item.pageid);
      seenTitles.add(key);
      selected.push(item);
    }

    const extracts = await fetchTrExtractsByIds(selected.map((x) => x.pageid));

    return selected.map((item) => ({
      ...item,
      description:
        extracts[item.pageid] ||
        `${cityName || countryName} bölgesinde görülmesi gereken tarihi ve kültürel noktalardan biri.`,
    }));
  });
};

const fetchTrCategoryDishes = async (catTitle, priorityBoost = 0, strictPositiveCheck = false) => {
  if (!catTitle) return [];
  const data = await fetchJson(
    `https://tr.wikipedia.org/w/api.php?action=query&generator=categorymembers` +
      `&gcmtitle=${encodeURIComponent(catTitle)}&gcmtype=page&gcmlimit=45` +
      `&prop=categories|description|pageimages|info|pageviews&cllimit=20&pvipdays=7` +
      `&inprop=url&piprop=thumbnail&pithumbsize=600&pilimit=45&format=json&origin=*`,
    4500
  );

  const items = [];
  Object.values(data?.query?.pages || {}).forEach((p) => {
    if (p.missing !== undefined) return;
    const img = p.thumbnail?.source;
    if (isInvalidImage(img)) return;

    const title = (p.title || '').trim();
    const rawDesc = p.description || '';
    if (!title || FOOD_NEGATIVE.test(title) || FOOD_NEGATIVE.test(rawDesc)) return;

    const catNames = (p.categories || []).map((c) => c.title || '');
    if (catNames.some((n) => FOOD_CATEGORY_NEGATIVE.test(n))) return;
    if (strictPositiveCheck && !FOOD_POSITIVE.test(`${title} ${rawDesc}`)) return;

    items.push({
      id: `tr-food-${p.pageid}`,
      pageid: p.pageid,
      name: title,
      tag: sanitizeTurkishBadge(rawDesc, 'Yöresel Lezzet'),
      image: img,
      url: p.fullurl,
      score: getPageViews(p) + priorityBoost,
    });
  });

  return items;
};

const fetchCuisineSubcategories = async (rootCategory) => {
  if (!rootCategory) return [];
  const data = await fetchJson(
    `https://tr.wikipedia.org/w/api.php?action=query&list=categorymembers` +
      `&cmtitle=${encodeURIComponent(rootCategory)}&cmtype=subcat&cmlimit=20&format=json&origin=*`,
    4000
  );
  return (data?.query?.categorymembers || [])
    .map((m) => m.title)
    .filter((t) => t && DISH_SUBCAT_ALLOW.test(t) && !DISH_SUBCAT_BLOCK.test(t))
    .slice(0, 5);
};

export const fetchFoodsCached = ({ cityName, countryName, countryCode }) => {
  const key = `food_${countryCode || ''}_${cityName || countryName}`;
  return cachedFetch(key, WIKI_TTL_MS, async () => {
    const cityLower = (cityName || '').toLocaleLowerCase('tr-TR');
    const cityPrefix = cityLower.slice(0, Math.min(4, cityLower.length));

    const [cityCatSearch, cityDishSearch, countryCatSearch, countryArticleSearch] = await Promise.all([
      cityName
        ? fetchJson(
            `https://tr.wikipedia.org/w/api.php?action=query&list=search&srnamespace=14` +
              `&srsearch=${encodeURIComponent(`"${cityName}" (mutfağı OR yemekleri OR tatlıları)`)}&srlimit=5&format=json&origin=*`,
            4000
          )
        : Promise.resolve(null),
      cityName
        ? fetchJson(
            `https://tr.wikipedia.org/w/api.php?action=query&generator=search` +
              `&gsrsearch=${encodeURIComponent(
                `"${cityName}" (kebabı OR dolması OR böreği OR çorbası OR tatlısı OR peyniri OR ketesi OR köftesi OR pidesi OR helvası OR mantısı)`
              )}&gsrlimit=15&prop=categories|description|pageimages|extracts|info|pageviews&cllimit=20&pvipdays=7` +
              `&inprop=url&piprop=thumbnail&pithumbsize=600&pilimit=15&exintro=1&explaintext=1&exsentences=2&exlimit=15&format=json&origin=*`,
            4500
          )
        : Promise.resolve(null),
      fetchJson(
        `https://tr.wikipedia.org/w/api.php?action=query&list=search&srnamespace=14` +
          `&srsearch=${encodeURIComponent(`intitle:mutfağı ${countryName}`)}&srlimit=6&format=json&origin=*`,
        4000
      ),
      fetchJson(
        `https://tr.wikipedia.org/w/api.php?action=query&list=search&srnamespace=0` +
          `&srsearch=${encodeURIComponent(`${countryName} mutfağı`)}&srlimit=5&format=json&origin=*`,
        4000
      ),
    ]);

    const cityCategories = (cityCatSearch?.query?.search || [])
      .map((h) => h.title)
      .filter((t) => t && !CUISINE_BLOCKED.test(t) && t.toLocaleLowerCase('tr-TR').includes(cityPrefix))
      .slice(0, 2);

    const foundRootCat = (countryCatSearch?.query?.search || [])
      .map((h) => h.title)
      .find((t) => t && /mutfağı$/i.test(t) && !CUISINE_BLOCKED.test(t));

    const fallbackArticleTitle = (countryArticleSearch?.query?.search || [])
      .map((h) => h.title)
      .find((t) => t && /mutfağı$/i.test(t) && !CUISINE_BLOCKED.test(t));

    const rootCountryCat =
      foundRootCat || (fallbackArticleTitle ? `Kategori:${fallbackArticleTitle}` : null);
    const demonymStem = (rootCountryCat || '')
      .replace(/^Kategori:/i, '')
      .replace(/\s+mutfağı$/i, '')
      .trim();

    const discoveredSubcats = await fetchCuisineSubcategories(rootCountryCat);
    const dishSubcats = Array.from(
      new Set([
        ...discoveredSubcats,
        ...(demonymStem ? [`Kategori:${demonymStem} yemekleri`, `Kategori:${demonymStem} tatlıları`] : []),
      ])
    ).slice(0, 5);

    const [cityCatLists, subcatLists, rootList] = await Promise.all([
      Promise.all(cityCategories.map((cat) => fetchTrCategoryDishes(cat, 1000000, false))),
      Promise.all(dishSubcats.map((cat) => fetchTrCategoryDishes(cat, 500, false))),
      rootCountryCat ? fetchTrCategoryDishes(rootCountryCat, 0, true) : Promise.resolve([]),
    ]);

    const allCandidates = [...cityCatLists.flat(), ...subcatLists.flat(), ...rootList];
    const preloadedExtracts = {};

    Object.values(cityDishSearch?.query?.pages || {}).forEach((p) => {
      if (p.missing !== undefined) return;
      const img = p.thumbnail?.source;
      if (isInvalidImage(img)) return;

      const title = (p.title || '').trim();
      const rawDesc = p.description || '';
      const extract = p.extract || '';
      if (!title || FOOD_NEGATIVE.test(title) || FOOD_NEGATIVE.test(rawDesc)) return;
      if (!hasValidFoodCategories(p.categories)) return;
      if (!FOOD_POSITIVE.test(`${title} ${rawDesc} ${extract}`)) return;

      const haystack = `${title} ${rawDesc} ${extract}`.toLocaleLowerCase('tr-TR');
      if (cityLower && !haystack.includes(cityLower)) return;

      if (extract) preloadedExtracts[p.pageid] = extract;
      allCandidates.push({
        id: `tr-food-${p.pageid}`,
        pageid: p.pageid,
        name: title,
        tag: sanitizeTurkishBadge(rawDesc, `${cityName} Mutfağı`),
        image: img,
        url: p.fullurl,
        score: getPageViews(p) + 1200000,
      });
    });

    allCandidates.sort((a, b) => b.score - a.score);

    const selected = [];
    const seenIds = new Set();
    const seenNames = new Set();

    for (const dish of allCandidates) {
      if (selected.length >= 5) break;
      const k = dish.name.toLocaleLowerCase('tr-TR');
      if (seenIds.has(dish.pageid) || seenNames.has(k)) continue;
      seenIds.add(dish.pageid);
      seenNames.add(k);
      selected.push(dish);
    }

    const missingExtractIds = selected
      .filter((d) => !preloadedExtracts[d.pageid])
      .map((d) => d.pageid);
    const fetchedExtracts = await fetchTrExtractsByIds(missingExtractIds);

    return selected.map((dish) => ({
      ...dish,
      description:
        preloadedExtracts[dish.pageid] ||
        fetchedExtracts[dish.pageid] ||
        `${cityName || countryName} mutfağına özgü geleneksel lezzet.`,
    }));
  });
};

// Hover anında arka planda tüm şehir verilerini ısıt (tıklayınca 0ms açılış)
export const prefetchDestination = (dest) => {
  if (!dest) return;
  const { type, countryName, countryAltName, countryCode, cityName, englishName, lat, lon } = dest;

  if (type === 'city') {
    fetchTurkishSummaryCached({ trTitle: cityName, enTitle: englishName || cityName });
    fetchFoodsCached({ cityName, countryName, countryCode });
    resolveExactCoordinatesCached({ cityName, englishName, countryCode, initialLat: lat, initialLon: lon });
    if (lat != null && lon != null) {
      fetchWeatherCached(lat, lon);
      fetchAttractionsCached({ type, lat, lon, cityName, englishName, countryName, countryAltName, countryCode });
    }
  } else {
    fetchCountryMetaCached(countryCode);
    fetchTurkishSummaryCached({ trTitle: countryName, enTitle: countryAltName || countryName });
    fetchFoodsCached({ cityName: '', countryName, countryCode });
  }
};