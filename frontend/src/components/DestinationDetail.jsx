import { useState, useEffect, useMemo, useRef } from 'react';
import { State, City } from 'country-state-city';
import LocationModal from './LocationModal';
import ScrollReveal from './ScrollReveal';
import DestinationJournals from './DestinationJournals';

const destinationCache = new Map();

const WEATHER_INFO = {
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

const DEPARTURE_HUBS = [
  { code: 'IST', name: 'İstanbul', enName: 'Istanbul', lat: 41.2753, lon: 28.7519 },
  { code: 'ESB', name: 'Ankara', enName: 'Ankara', lat: 40.1281, lon: 32.9951 },
  { code: 'ADB', name: 'İzmir', enName: 'Izmir', lat: 38.2924, lon: 27.157 },
];

const LANDMARK_POSITIVE =
  /(müze|saray|cami|camii|kilise|katedral|bazilika|kule|kulesi|kale|kalesi|hisar|hisarı|meydan|meydanı|anıt|anıtı|tapınak|park|parkı|bahçe|bahçesi|köprü|köprüsü|çeşme|çeşmesi|çarşı|çarşısı|tiyatro|opera|amfitiyatro|antik|harabe|manastır|sinagog|gökdelen|kapı|kapısı|medrese|medresesi|kümbet|kümbetler|türbe|türbesi|bedesten|bedesteni|hanı|hamam|hamamı|şelale|şelalesi|konak|konağı|köşk|köşkü|kongre|tabya|tabyası|kanyon|kanyonu|mağara|mağarası|forum|panteon|kolezyum|şato|şatosu|köyü|ada|adası|kıyı|sahil)/i;

const LANDMARK_NEGATIVE =
  /(futbol|takım|kulübü|stadyum|siyasetçi|oyuncu|şarkıcı|albüm|film|dizi|roman|kitap|istasyon|garı|havalimanı|üniversite|belediye|ilçesi|mahallesi|şirket|banka|gazete|savaş|antlaşma|seçim|listesi|mezarlığı|hastane|lisesi|okul|otogar|metro|hattı|köprübaşı)/i;

const FOOD_POSITIVE =
  /(yemek|yemeği|tatlı|tatlısı|çorba|çorbası|ekmek|ekmeği|hamur|börek|böreği|kebap|kebabı|pilav|meze|peynir|peyniri|makarna|salata|pasta|kurabiye|helva|helvası|pide|pidesi|lahmacun|mantı|mantısı|köfte|köftesi|dolma|dolması|sarma|sarması|dondurma|aşı|kavurma|kadayıf|baklava|künefe|simit|sucuk|pastırma|lokum|tantuni|kokoreç|güveç|yahni|tava|sütlaç|keşkek|tarhana|cağ|kete|ketesi|hıngel|pizza|risotto|lazanya|tiramisu|suşi|ramen|kruvasan|paella|fondü|rösti|tapas|churros|gelato|makaron|baget|krep|kiş)/i;

const FOOD_NEGATIVE =
  /(mutfağı$|cuisine$|listesi|list of|tarihi|history|restoran|lokanta|kafe|otel|bistro|brasserie|şef|aşçı|şirket|marka|rehber|guide|festival|kültür|gelenek|tablo|tablosu|ressam|resim|heykel|film|dizi|roman|kitap|şarkı|albüm|tiyatro|opera|bale|karikatür|fotoğraf|müze|saray|kilise|cami|katedral|meydan|köprü|bölgesi|ilçesi|ili$|şehri|köyü|imparatorluğu|kurumu|derneği|üniversitesi|bakanlığı|sofrası|kültürü|mutfak eşyası|tencere|bıçak|çatal|kaşık|fırın$|ocak$|tarım|hayvancılık|ekonomi|^(su|tuz|un|şeker|yağ|et|süt|yumurta|soğan|sarımsak|domates|biber|patates|pirinç|buğday|tereyağı|zeytinyağı|yoğurt|bal|ekmek|şarap|bira|baharat|peynir|kahve|çay|suyu)$)/i;

const STRICT_DISH_CATEGORY =
  /(yemekleri|tatlıları|çorbaları|peynirleri|ekmekleri|börekleri|kebapları|hamur işleri|pastaları|makarnaları|pizzaları|salataları|sosları|mezeleri|dondurmaları|kurabiyeleri|şekerlemeleri|pilavları|köfteleri|dolmaları|sarmaları|pideleri|helvaları|atıştırmalıkları|sokak yemekleri|yemekler$|tatlılar$|çorbalar$|ekmekler$|peynirler$|kebaplar$|börekler$|makarnalar$|pizzalar$|pastalar$|soslar$|salatalar$|mezeler$|kurabiyeler$|dondurmalar$|şekerlemeler$)/i;

const NON_FOOD_CATEGORY =
  /(tablo|resim|ressam|heykel|sanat|film|dizi|roman|kitap|edebiyat|şarkı|albüm|müzik|tiyatro|opera|bale|doğumlular|ölümler|yaşayan insanlar|kişiler|aşçılar|şefler|restoran|lokanta|otel|şirket|marka|müze|yapılar|saraylar|kiliseler|camiler|futbol|spor|savaş|siyaset|ödül|rehber|dergi|gazete|kurum|dernek|festival|bayram|yerleşim|ilçeler|köyler|mahalleler|mutfak gereçleri)/i;

const DISH_SUBCAT_POSITIVE =
  /(yemekleri|tatlıları|hamur işleri|çorbaları|peynirleri|ekmekleri|kebapları|börekleri|mezeleri|pastaları|makarnaları|pizzaları|salataları|sosları|atıştırmalıkları|sokak yemekleri|dondurmaları|kurabiyeleri|şekerlemeleri)/i;

const DISH_SUBCAT_NEGATIVE =
  /(aşçı|şef|restoran|lokanta|şirket|marka|tarihi|kişi|şarap|alkol|bira|içecek|kitap|film|gereç|yazar|otel|kafe)/i;

const CUISINE_BLOCKED = /(antik|orta çağ|bizans|osmanlı|tarihi|listesi|fast food|vejetaryen|vegan)/i;

const ENGLISH_BADGE_HINT =
  /\b(the|and|with|from|in|of|dish|food|cheese|bread|dessert|pastry|cake|soup|meat|museum|palace|church|temple|shrine|monument|tower|castle|square|park|bridge|historic|located|traditional|type of|made with|italian|japanese|turkish|french|spanish|american|swiss|roman|building|landmark)\b/i;

const sanitizeTurkishBadge = (text, fallback) => {
  if (!text) return fallback;
  if (ENGLISH_BADGE_HINT.test(text)) return fallback;
  return text;
};

const getWeatherMeta = (code) => WEATHER_INFO[code] || { label: 'Parçalı Bulutlu', icon: '🌤️' };

const formatShortDay = (dateStr) => {
  try {
    return new Date(dateStr).toLocaleDateString('tr-TR', { weekday: 'short', day: 'numeric' });
  } catch {
    return dateStr;
  }
};

const getOffsetDate = (daysFromNow) => {
  const d = new Date();
  d.setDate(d.getDate() + daysFromNow);
  return d.toISOString().slice(0, 10);
};

const calcDistanceKm = (lat1, lon1, lat2, lon2) => {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

const formatDuration = (hoursFloat) => {
  const totalMinutes = Math.max(50, Math.round(hoursFloat * 60));
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  return `${h} sa ${m < 10 ? '0' : ''}${m} dk`;
};

const getPageViews = (p) =>
  Object.values(p?.pageviews || {}).reduce((sum, v) => sum + (Number(v) || 0), 0);

const fetchJson = async (url, timeoutMs = 4800) => {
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

const formatTurkishCurrencies = (currenciesObj) => {
  if (!currenciesObj) return '-';
  let dn = null;
  try {
    dn = new Intl.DisplayNames(['tr'], { type: 'currency' });
  } catch {
    dn = null;
  }
  return Object.entries(currenciesObj)
    .map(([code, info]) => {
      const trName = dn?.of(code) || info?.name || code;
      return `${trName}${info?.symbol ? ` (${info.symbol})` : ''}`;
    })
    .join(', ');
};

const formatTurkishLanguages = (languagesObj) => {
  if (!languagesObj) return '-';
  let dn = null;
  try {
    dn = new Intl.DisplayNames(['tr'], { type: 'language' });
  } catch {
    dn = null;
  }
  return Object.entries(languagesObj)
    .slice(0, 3)
    .map(([code, fallback]) => {
      try {
        const tr = dn?.of(code);
        return tr && tr.toLowerCase() !== code.toLowerCase() ? tr : fallback;
      } catch {
        return fallback;
      }
    })
    .join(', ');
};

const fetchTrExtractsByIds = async (pageIds) => {
  const uniqueIds = Array.from(new Set(pageIds)).slice(0, 18);
  if (!uniqueIds.length) return {};
  const url =
    `https://tr.wikipedia.org/w/api.php?action=query&pageids=${uniqueIds.join('|')}` +
    `&prop=extracts&exintro=1&explaintext=1&exsentences=2&exlimit=${uniqueIds.length}&format=json&origin=*`;
  const data = await fetchJson(url, 4200);
  const map = {};
  Object.values(data?.query?.pages || {}).forEach((p) => {
    if (p.extract) map[p.pageid] = p.extract;
  });
  return map;
};

const getLocalCoordsSync = (countryCode, cityName, englishName) => {
  if (!countryCode || !cityName) return { lat: null, lon: null };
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
    return { lat: Number(found.latitude), lon: Number(found.longitude) };
  }
  return { lat: null, lon: null };
};

const resolveExactCoordinates = async ({
  cityName,
  englishName,
  countryCode,
  initialLat,
  initialLon,
}) => {
  const local = getLocalCoordsSync(countryCode, cityName, englishName);
  let lat = initialLat ?? local.lat;
  let lon = initialLon ?? local.lon;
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

  return { lat, lon, population, timezone };
};

const fetchTurkishSummary = async ({ trTitle, enTitle }) => {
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
};

// 1) %100 TÜRKÇE VE COĞRAFİ DOĞRULAMALI GEZİLECEK YERLER
const fetchTrAttractionsAccurate = async ({
  type,
  lat,
  lon,
  cityName,
  englishName,
  countryName,
  countryAltName,
}) => {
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
            `&inprop=url&piprop=thumbnail&pithumbsize=1000&pilimit=50&colimit=50&format=json&origin=*`,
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
          `&inprop=url&piprop=thumbnail&pithumbsize=1000&pilimit=40&colimit=40&format=json&origin=*`,
        4500
      )
    ),
  ];

  if (mappedTrTitles.length > 0) {
    followUpTasks.push(
      fetchJson(
        `https://tr.wikipedia.org/w/api.php?action=query&titles=${encodeURIComponent(mappedTrTitles.join('|'))}` +
          `&redirects=1&prop=coordinates|description|pageimages|info|pageviews&pvipdays=7` +
          `&inprop=url&piprop=thumbnail&pithumbsize=1000&pilimit=30&colimit=30&format=json&origin=*`,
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
        const distKm = calcDistanceKm(lat, lon, coord.lat, coord.lon);
        if (distKm > 45) return;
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
};

// 2) %100 TÜRKÇE VE KATEGORİ DOĞRULAMALI YÖRESEL YEMEKLER
const isVerifiedDishPage = (p, fromCityCuisineCat = false) => {
  if (p.missing !== undefined) return false;
  if (isInvalidImage(p.thumbnail?.source)) return false;

  const title = (p.title || '').trim();
  const rawDesc = p.description || '';
  if (!title || FOOD_NEGATIVE.test(title) || FOOD_NEGATIVE.test(rawDesc)) return false;

  const catTitles = (p.categories || []).map((c) => c.title || '');
  // Tablo, film, kitap, müze, kişi, restoran vb. kategorisi olan her şeyi kesin olarak reddet
  if (catTitles.some((c) => NON_FOOD_CATEGORY.test(c))) return false;

  if (catTitles.length > 0) {
    const hasDishCat = catTitles.some((c) => STRICT_DISH_CATEGORY.test(c));
    if (hasDishCat) return true;
    // Şehir mutfağı kategorisinden geliyorsa mutfak kategorisi + yemek pozitif ipucu yeterli
    if (fromCityCuisineCat) {
      return (
        catTitles.some((c) => /mutfağı/i.test(c)) &&
        FOOD_POSITIVE.test(`${title} ${rawDesc}`)
      );
    }
    return false;
  }

  // Kategori listesi gelmediyse sadece açıklamaya (rawDesc) güven (başlıktaki "Yemeği" kelimesine kanma)
  return Boolean(rawDesc) && FOOD_POSITIVE.test(rawDesc);
};

const fetchCuisineSubcategories = async (cuisineCatTitle) => {
  if (!cuisineCatTitle) return [];
  const data = await fetchJson(
    `https://tr.wikipedia.org/w/api.php?action=query&list=categorymembers` +
      `&cmtitle=${encodeURIComponent(cuisineCatTitle)}&cmtype=subcat&cmlimit=35&format=json&origin=*`,
    4000
  );
  return (data?.query?.categorymembers || [])
    .map((c) => c.title)
    .filter(
      (t) =>
        t &&
        !CUISINE_BLOCKED.test(t) &&
        !DISH_SUBCAT_NEGATIVE.test(t) &&
        DISH_SUBCAT_POSITIVE.test(t)
    )
    .slice(0, 4);
};

const fetchTrCategoryDishes = async (catTitle, priorityBoost = 0, fromCityCuisineCat = false) => {
  if (!catTitle) return [];
  const data = await fetchJson(
    `https://tr.wikipedia.org/w/api.php?action=query&generator=categorymembers` +
      `&gcmtitle=${encodeURIComponent(catTitle)}&gcmtype=page&gcmlimit=24` +
      `&prop=categories|description|pageimages|info|pageviews&clshow=!hidden&cllimit=max&pvipdays=7` +
      `&inprop=url&piprop=thumbnail&pithumbsize=1000&pilimit=24&format=json&origin=*`,
    4500
  );

  const items = [];
  Object.values(data?.query?.pages || {}).forEach((p) => {
    if (!isVerifiedDishPage(p, fromCityCuisineCat)) return;

    const title = (p.title || '').trim();
    const rawDesc = p.description || '';
    items.push({
      id: `tr-food-${p.pageid}`,
      pageid: p.pageid,
      name: title,
      tag: sanitizeTurkishBadge(rawDesc, 'Yöresel Lezzet'),
      image: p.thumbnail.source,
      url: p.fullurl,
      score: getPageViews(p) + priorityBoost,
    });
  });

  return items;
};

const fetchTrFoodsAccurate = async ({ cityName, countryName }) => {
  const cityLower = (cityName || '').toLocaleLowerCase('tr-TR');
  const cityPrefix = cityLower.slice(0, Math.min(4, cityLower.length));

  // A) Şehir mutfak kategorisi, B) Şehir yemek araması (kategori doğrulamalı), C) Ülke mutfak adı
  const [cityCatSearch, cityDishSearch, countryCuisineSearch] = await Promise.all([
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
              `"${cityName}" (kebabı OR dolması OR böreği OR çorbası OR tatlısı OR peyniri OR yemeği OR ketesi OR köftesi OR pidesi OR helvası OR pastası)`
            )}&gsrlimit=12&prop=categories|description|pageimages|extracts|info|pageviews` +
            `&clshow=!hidden&cllimit=max&pvipdays=7&inprop=url&piprop=thumbnail&pithumbsize=1000&pilimit=12` +
            `&exintro=1&explaintext=1&exsentences=2&exlimit=12&format=json&origin=*`,
          4500
        )
      : Promise.resolve(null),
    fetchJson(
      `https://tr.wikipedia.org/w/api.php?action=query&list=search&srnamespace=0` +
        `&srsearch=${encodeURIComponent(`${countryName} mutfağı`)}&srlimit=6&format=json&origin=*`,
      4000
    ),
  ]);

  const cityCategories = (cityCatSearch?.query?.search || [])
    .map((h) => h.title)
    .filter((t) => t && !CUISINE_BLOCKED.test(t) && t.toLocaleLowerCase('tr-TR').includes(cityPrefix))
    .slice(0, 2);

  const countryCuisineTitle = (countryCuisineSearch?.query?.search || [])
    .map((h) => h.title)
    .find((t) => t && /mutfağı$/i.test(t) && !CUISINE_BLOCKED.test(t));

  const demonymStem = countryCuisineTitle
    ? countryCuisineTitle.replace(/\s+mutfağı$/i, '').trim()
    : countryName;

  const mainCountryCat = countryCuisineTitle ? `Kategori:${countryCuisineTitle}` : null;
  const discoveredSubcats = await fetchCuisineSubcategories(mainCountryCat);

  const countryCatTitles = Array.from(
    new Set([
      ...discoveredSubcats,
      `Kategori:${demonymStem} yemekleri`,
      `Kategori:${demonymStem} tatlıları`,
      `Kategori:${demonymStem} hamur işleri`,
      ...(mainCountryCat ? [mainCountryCat] : []),
    ])
  ).slice(0, 5);

  const [cityCatLists, countryCatLists] = await Promise.all([
    Promise.all(cityCategories.map((cat) => fetchTrCategoryDishes(cat, 1000000, true))),
    Promise.all(countryCatTitles.map((cat) => fetchTrCategoryDishes(cat, 0, false))),
  ]);

  const allCandidates = [...cityCatLists.flat(), ...countryCatLists.flat()];

  // Şehir yemek aramasından SADECE gerçek yemek kategorisine sahip sayfaları ekle
  const preloadedExtracts = {};
  Object.values(cityDishSearch?.query?.pages || {}).forEach((p) => {
    if (!isVerifiedDishPage(p, false)) return;

    const title = (p.title || '').trim();
    const rawDesc = p.description || '';
    const extract = p.extract || '';
    const haystack = `${title} ${rawDesc} ${extract}`.toLocaleLowerCase('tr-TR');
    if (cityLower && !haystack.includes(cityLower)) return;

    if (extract) preloadedExtracts[p.pageid] = extract;
    allCandidates.push({
      id: `tr-food-${p.pageid}`,
      pageid: p.pageid,
      name: title,
      tag: sanitizeTurkishBadge(rawDesc, `${cityName} Mutfağı`),
      image: p.thumbnail.source,
      url: p.fullurl,
      score: getPageViews(p) + 500000,
    });
  });

  allCandidates.sort((a, b) => b.score - a.score);

  const selected = [];
  const seenIds = new Set();
  const seenNames = new Set();

  for (const dish of allCandidates) {
    if (selected.length >= 5) break;
    const key = dish.name.toLocaleLowerCase('tr-TR');
    if (seenIds.has(dish.pageid) || seenNames.has(key)) continue;
    seenIds.add(dish.pageid);
    seenNames.add(key);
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
};

const fetchWeatherAndForecast = async (lat, lon) => {
  if (lat == null || lon == null) return null;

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
};

export default function DestinationDetail({
  user,
  destination,
  onBack,
  onSelectCity,
  onSelectCountry,
  onNavigate,
}) {
  const {
    type,
    countryName,
    countryAltName,
    countryCode,
    cityName,
    englishName,
    lat: initialLat,
    lon: initialLon,
  } = destination;

  const galleryRef = useRef(null);

  const [loading, setLoading] = useState(true);
  const [summaryInfo, setSummaryInfo] = useState({ extract: null, coverImage: null, pageUrl: null });
  const [countryMeta, setCountryMeta] = useState(null);
  const [geoInfo, setGeoInfo] = useState({ population: null, timezone: null, lat: null, lon: null });
  const [weather, setWeather] = useState(null);
  const [forecast, setForecast] = useState([]);
  const [attractions, setAttractions] = useState([]);
  const [foods, setFoods] = useState([]);
  const [isCityModalOpen, setIsCityModalOpen] = useState(false);

  const [originCode, setOriginCode] = useState('IST');
  const [departDate, setDepartDate] = useState(() => getOffsetDate(14));
  const [returnDate, setReturnDate] = useState(() => getOffsetDate(18));
  const [roundTrip, setRoundTrip] = useState(true);
  const [passengers, setPassengers] = useState(1);

  const [scrollProgress, setScrollProgress] = useState(0);
  const [heroParallax, setHeroParallax] = useState(0);

  useEffect(() => {
    let rafId = null;
    const handleScroll = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        const y = window.scrollY;
        const docHeight = document.documentElement.scrollHeight - window.innerHeight;
        setScrollProgress(docHeight > 0 ? Math.min(100, (y / docHeight) * 100) : 0);
        setHeroParallax(Math.min(y * 0.25, 110));
        rafId = null;
      });
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  const scrollGallery = (direction) => {
    if (!galleryRef.current) return;
    galleryRef.current.scrollBy({ left: direction * 380, behavior: 'smooth' });
  };

  const cityItems = useMemo(() => {
    if (!countryCode) return [];
    const map = new Map();

    State.getStatesOfCountry(countryCode).forEach((s) => {
      if (s.name && !map.has(s.name)) {
        map.set(s.name, {
          id: `${countryCode}-s-${s.name}`,
          label: s.name,
          lat: s.latitude ? Number(s.latitude) : null,
          lon: s.longitude ? Number(s.longitude) : null,
        });
      }
    });
    City.getCitiesOfCountry(countryCode).forEach((c) => {
      if (c.name && !map.has(c.name)) {
        map.set(c.name, {
          id: `${countryCode}-c-${c.name}`,
          label: c.name,
          lat: c.latitude ? Number(c.latitude) : null,
          lon: c.longitude ? Number(c.longitude) : null,
        });
      }
    });

    return Array.from(map.values()).sort((a, b) => a.label.localeCompare(b.label, 'tr-TR'));
  }, [countryCode]);

  const featuredCities = useMemo(() => {
    if (!countryCode) return [];
    const states = State.getStatesOfCountry(countryCode)
      .filter((s) => s.name)
      .slice(0, 14)
      .map((s) => ({
        label: s.name,
        lat: s.latitude ? Number(s.latitude) : null,
        lon: s.longitude ? Number(s.longitude) : null,
      }));
    if (states.length > 0) return states;
    return cityItems.slice(0, 14);
  }, [countryCode, cityItems]);

  useEffect(() => {
    let active = true;
    const cacheKey = `v4-tr|${type}|${countryCode || ''}|${cityName || countryName}`;

    const applyPayload = (payload) => {
      setCountryMeta(payload.countryMeta);
      setSummaryInfo(payload.summaryInfo);
      setAttractions(payload.attractions);
      setFoods(payload.foods);
      setGeoInfo(payload.geoInfo);
      setWeather(payload.weather);
      setForecast(payload.forecast);
      setLoading(false);
    };

    if (destinationCache.has(cacheKey)) {
      applyPayload(destinationCache.get(cacheKey));
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return () => {
        active = false;
      };
    }

    const loadAll = async () => {
      setLoading(true);
      try {
        if (type === 'country') {
          const [metaArr, summary, foodList] = await Promise.all([
            countryCode
              ? fetchJson(`https://restcountries.com/v3.1/alpha/${countryCode}`, 4200)
              : Promise.resolve(null),
            fetchTurkishSummary({
              trTitle: countryName,
              enTitle: countryAltName || countryName,
            }),
            fetchTrFoodsAccurate({ cityName: '', countryName }),
          ]);

          const meta = Array.isArray(metaArr) ? metaArr[0] : metaArr;
          const capitalName = meta?.capital?.[0] || '';
          const capitalLat = meta?.capitalInfo?.latlng?.[0] ?? meta?.latlng?.[0] ?? null;
          const capitalLon = meta?.capitalInfo?.latlng?.[1] ?? meta?.latlng?.[1] ?? null;

          const [places, weatherRes] = await Promise.all([
            fetchTrAttractionsAccurate({
              type: 'country',
              lat: capitalLat,
              lon: capitalLon,
              cityName: capitalName,
              englishName: countryAltName || countryName,
              countryName,
              countryAltName,
            }),
            fetchWeatherAndForecast(capitalLat, capitalLon),
          ]);

          if (!active) return;

          const payload = {
            countryMeta: meta,
            summaryInfo: summary,
            attractions: places,
            foods: foodList,
            geoInfo: {
              lat: capitalLat,
              lon: capitalLon,
              population: meta?.population || null,
              timezone: weatherRes?.timezone || meta?.timezones?.[0] || '-',
            },
            weather: weatherRes?.current || null,
            forecast: weatherRes?.daily?.time
              ? weatherRes.daily.time.map((date, idx) => ({
                  date,
                  code: weatherRes.daily.weather_code[idx],
                  max: Math.round(weatherRes.daily.temperature_2m_max[idx]),
                  min: Math.round(weatherRes.daily.temperature_2m_min[idx]),
                }))
              : [],
          };

          destinationCache.set(cacheKey, payload);
          applyPayload(payload);
        } else {
          const instantCoords =
            initialLat != null && initialLon != null
              ? { lat: initialLat, lon: initialLon }
              : getLocalCoordsSync(countryCode, cityName, englishName);

          const hasInstantCoords = instantCoords.lat != null && instantCoords.lon != null;

          const [summary, exactGeo, foodList, earlyPlaces, earlyWeather] = await Promise.all([
            fetchTurkishSummary({
              trTitle: cityName,
              enTitle: englishName || cityName,
            }),
            resolveExactCoordinates({
              cityName,
              englishName,
              countryCode,
              initialLat: instantCoords.lat,
              initialLon: instantCoords.lon,
            }),
            fetchTrFoodsAccurate({ cityName, countryName }),
            hasInstantCoords
              ? fetchTrAttractionsAccurate({
                  type: 'city',
                  lat: instantCoords.lat,
                  lon: instantCoords.lon,
                  cityName,
                  englishName: englishName || cityName,
                  countryName,
                  countryAltName,
                })
              : Promise.resolve(null),
            hasInstantCoords
              ? fetchWeatherAndForecast(instantCoords.lat, instantCoords.lon)
              : Promise.resolve(null),
          ]);

          const finalLat = exactGeo.lat ?? summary?.coordinates?.lat ?? null;
          const finalLon = exactGeo.lon ?? summary?.coordinates?.lon ?? null;

          const [places, weatherRes] = hasInstantCoords
            ? [earlyPlaces || [], earlyWeather]
            : await Promise.all([
                fetchTrAttractionsAccurate({
                  type: 'city',
                  lat: finalLat,
                  lon: finalLon,
                  cityName,
                  englishName: englishName || cityName,
                  countryName,
                  countryAltName,
                }),
                fetchWeatherAndForecast(finalLat, finalLon),
              ]);

          if (!active) return;

          const payload = {
            countryMeta: null,
            summaryInfo: summary,
            attractions: places,
            foods: foodList,
            geoInfo: {
              lat: finalLat,
              lon: finalLon,
              population: exactGeo.population,
              timezone: weatherRes?.timezone || exactGeo.timezone || '-',
            },
            weather: weatherRes?.current || null,
            forecast: weatherRes?.daily?.time
              ? weatherRes.daily.time.map((date, idx) => ({
                  date,
                  code: weatherRes.daily.weather_code[idx],
                  max: Math.round(weatherRes.daily.temperature_2m_max[idx]),
                  min: Math.round(weatherRes.daily.temperature_2m_min[idx]),
                }))
              : [],
          };

          destinationCache.set(cacheKey, payload);
          applyPayload(payload);
        }
      } catch {
        if (active) setLoading(false);
      }
    };

    loadAll();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return () => {
      active = false;
    };
  }, [type, countryName, countryAltName, countryCode, cityName, englishName, initialLat, initialLon]);

  const placeTitle = type === 'city' ? cityName : countryName;
  const flightTargetEn =
    type === 'city'
      ? englishName || cityName
      : countryMeta?.capital?.[0] || countryAltName || countryName;

  const coverImage =
    summaryInfo?.coverImage ||
    (countryCode
      ? `https://flagcdn.com/w1280/${countryCode.toLowerCase()}.png`
      : 'https://images.unsplash.com/photo-1488085061387-422e29b40080?auto=format&fit=crop&w=1400&q=80');

  const currentWeatherMeta = weather ? getWeatherMeta(weather.weather_code) : null;

  const flightStats = useMemo(() => {
    const hub = DEPARTURE_HUBS.find((h) => h.code === originCode) || DEPARTURE_HUBS[0];
    if (geoInfo.lat == null || geoInfo.lon == null) return { hub, available: false };

    const distanceKm = Math.round(calcDistanceKm(hub.lat, hub.lon, geoInfo.lat, geoInfo.lon));
    if (distanceKm < 120) {
      return { hub, available: true, tooClose: true, distanceKm };
    }

    const durationText = formatDuration(distanceKm / 810 + 0.55);
    const isDomestic = countryCode?.toUpperCase() === 'TR';

    const oneWayLow = isDomestic
      ? Math.round((1300 + distanceKm * 1.1) / 50) * 50
      : Math.round((2400 + distanceKm * 1.45) / 100) * 100;
    const oneWayHigh = isDomestic
      ? Math.round((2400 + distanceKm * 1.8) / 50) * 50
      : Math.round((4400 + distanceKm * 2.35) / 100) * 100;

    const tripMultiplier = roundTrip ? 1.88 : 1;
    const totalLow = Math.round((oneWayLow * tripMultiplier * passengers) / 50) * 50;
    const totalHigh = Math.round((oneWayHigh * tripMultiplier * passengers) / 50) * 50;

    const googleFlightsUrl =
      `https://www.google.com/travel/flights?hl=tr&curr=TRY&q=` +
      encodeURIComponent(
        `Flights from ${hub.enName} to ${flightTargetEn} on ${departDate}` +
          (roundTrip && returnDate ? ` through ${returnDate}` : '')
      );

    const kiwiUrl =
      `https://www.kiwi.com/tr/search/results/${encodeURIComponent(hub.enName.toLowerCase())}/${encodeURIComponent(
        flightTargetEn.toLowerCase().replace(/\s+/g, '-')
      )}/${departDate}/${roundTrip && returnDate ? returnDate : 'no-return'}`;

    const skyscannerUrl = `https://www.skyscanner.com.tr/tasima/ucak-bileti/${hub.code.toLowerCase()}/`;

    return {
      hub,
      available: true,
      tooClose: false,
      distanceKm,
      durationText,
      totalLow,
      totalHigh,
      googleFlightsUrl,
      kiwiUrl,
      skyscannerUrl,
    };
  }, [originCode, geoInfo.lat, geoInfo.lon, countryCode, roundTrip, passengers, departDate, returnDate, flightTargetEn]);

  const currencies = formatTurkishCurrencies(countryMeta?.currencies);
  const languages = formatTurkishLanguages(countryMeta?.languages);

  const dayPlan = [
    {
      slot: '08:30 — Sabah',
      title: 'Tarihi Merkezde Erken Başlangıç',
      desc: `${placeTitle} sokakları kalabalıklaşmadan yerel bir kafede kahvaltı yapıp ana meydan ve simge yapıları yürüyerek keşfet.`,
    },
    {
      slot: '13:00 — Öğle',
      title: 'Yöresel Mutfağa Mola & Müze Ziyareti',
      desc: 'Bölgenin öne çıkan lezzetlerini yerel lokantalarda dene, ardından en bilinen müze veya sanat merkezine vakit ayır.',
    },
    {
      slot: '17:30 — Gün Batımı',
      title: 'Manzara Noktası & Ara Sokak Yürüyüşü',
      desc: 'Altın saatlerde panoramik bir tepede veya sahil/nehir kıyısında fotoğraf çek, küçük yerel dükkanları dolaş.',
    },
    {
      slot: '20:30 — Akşam',
      title: 'Akşam Yemeği ve Gece Atmosferi',
      desc: `${placeTitle} akşam ışıklandırması altında yürüyüş yapıp yöresel tatlılarla günü tamamla.`,
    },
  ];

  if (loading) {
    return (
      <div className="dest-loader-screen">
        <div className="dest-loader-orb">
          <div className="dest-loader-ring" />
          {countryCode ? (
            <img
              src={`https://flagcdn.com/w80/${countryCode.toLowerCase()}.png`}
              alt={countryName}
              className="dest-loader-flag"
            />
          ) : (
            <span style={{ fontSize: '1.8rem' }}>🧭</span>
          )}
        </div>
        <h2 className="dest-loader-title">{placeTitle}</h2>
        <p className="dest-loader-sub">
          Hava durumu, simge noktalar, yöresel tatlar ve uçuş bilgileri hazırlanıyor...
        </p>
        <div className="dest-loader-bar">
          <div className="dest-loader-bar-fill" />
        </div>
        <button
          type="button"
          className="btn btn-outline"
          style={{ marginTop: '0.5rem', borderRadius: '999px' }}
          onClick={onBack}
        >
          ← Rehbere Dön
        </button>
      </div>
    );
  }

  const [spotlightFood, ...otherFoods] = foods;

  return (
    <div className="apple-detail-page">
      <div className="scroll-progress-track">
        <div className="scroll-progress-bar" style={{ width: `${scrollProgress}%` }} />
      </div>

      <div className="apple-subnav">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-outline"
            style={{ padding: '0.38rem 0.85rem' }}
            onClick={onBack}
          >
            ← Rehber
          </button>
          {type === 'city' && countryName && (
            <button
              type="button"
              className="btn btn-outline"
              style={{ padding: '0.38rem 0.85rem' }}
              onClick={() =>
                onSelectCountry({
                  countryName,
                  countryAltName,
                  countryCode,
                })
              }
            >
              {countryName}
            </button>
          )}
          <strong style={{ fontSize: '0.95rem', marginLeft: '0.25rem' }}>{placeTitle}</strong>
        </div>

        <div className="apple-subnav-links">
          <a href="#bolum-genel">Genel</a>
          <a href="#bolum-hava">Hava Durumu</a>
          <a href="#bolum-gezilecek">Gezilecek Yerler</a>
          <a href="#bolum-yemek">Ne Yenir?</a>
          <a href="#bolum-ucus">Uçak Bileti</a>
          <a href="#bolum-rota">24 Saatlik Rota</a>
          <a href="#bolum-gunlukler">Günlükler</a>
          {countryCode && (
            <button
              type="button"
              className="btn"
              style={{ padding: '0.36rem 0.85rem', fontSize: '0.82rem', borderRadius: '999px' }}
              onClick={() => setIsCityModalOpen(true)}
            >
              {type === 'city' ? 'Şehir Değiştir' : 'Şehir Seç'}
            </button>
          )}
        </div>
      </div>

      {/* BÖLÜM 1: Paralaks Kapak */}
      <section id="bolum-genel" className="apple-hero-stage">
        <div
          className="apple-hero-bg"
          style={{
            backgroundImage: `url("${coverImage}")`,
            transform: `translateY(${heroParallax * 0.45}px) scale(${1 + heroParallax * 0.0008})`,
          }}
        />
        <div className="apple-hero-scrim" />

        <div className="apple-hero-content">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
            {countryCode && (
              <img
                src={`https://flagcdn.com/w80/${countryCode.toLowerCase()}.png`}
                alt={countryName}
                style={{ width: '36px', height: '24px', borderRadius: '5px', objectFit: 'cover' }}
              />
            )}
            <span className="apple-glass-pill">
              {type === 'city' ? `${countryName} • Şehir Keşif Rehberi` : 'Ülke Keşif Rehberi'}
            </span>
            {weather && currentWeatherMeta && (
              <span className="apple-glass-pill weather">
                {currentWeatherMeta.icon} {Math.round(weather.temperature_2m)}°C • {currentWeatherMeta.label}
              </span>
            )}
          </div>

          <h1 className="apple-display-title">{placeTitle}</h1>
          <p className="apple-hero-subtitle">
            {summaryInfo?.extract ||
              `${placeTitle}, ${countryName} sınırları içerisinde yer alan tarihi, kültürü ve mutfağıyla öne çıkan bir gezi rotasıdır.`}
          </p>

          <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', marginTop: '1.5rem' }}>
            <a href="#bolum-gezilecek" className="btn" style={{ textDecoration: 'none' }}>
              Gezilecek Yerler ↓
            </a>
            <a href="#bolum-yemek" className="btn btn-outline" style={{ textDecoration: 'none' }}>
              Ne Yenir? 🍽️
            </a>
            <a href="#bolum-ucus" className="btn btn-outline" style={{ textDecoration: 'none' }}>
              Uçak Bileti ✈️
            </a>
          </div>
        </div>
      </section>

      {/* BÖLÜM 2: Canlı Veriler & 5 Günlük Hava Durumu */}
      <section id="bolum-hava" className="apple-section">
        <ScrollReveal>
          <span className="section-eyebrow">CANLI VERİLER & HAVA DURUMU</span>
          <h2 className="apple-section-title">Yola çıkmadan önce güncel durum.</h2>
        </ScrollReveal>

        <div className="stats-grid" style={{ marginTop: '1.25rem' }}>
          {type === 'country' ? (
            <>
              <ScrollReveal delay={0}>
                <div className="stat-card">
                  <div className="stat-label">Başkent</div>
                  <div className="stat-value">{countryMeta?.capital?.[0] || '-'}</div>
                </div>
              </ScrollReveal>
              <ScrollReveal delay={70}>
                <div className="stat-card">
                  <div className="stat-label">Nüfus</div>
                  <div className="stat-value">
                    {countryMeta?.population ? countryMeta.population.toLocaleString('tr-TR') : '-'}
                  </div>
                </div>
              </ScrollReveal>
              <ScrollReveal delay={140}>
                <div className="stat-card">
                  <div className="stat-label">Para Birimi</div>
                  <div className="stat-value">{currencies}</div>
                </div>
              </ScrollReveal>
              <ScrollReveal delay={210}>
                <div className="stat-card">
                  <div className="stat-label">Konuşulan Diller</div>
                  <div className="stat-value">{languages}</div>
                </div>
              </ScrollReveal>
            </>
          ) : (
            <>
              <ScrollReveal delay={0}>
                <div className="stat-card">
                  <div className="stat-label">Ülke</div>
                  <div className="stat-value">{countryName || '-'}</div>
                </div>
              </ScrollReveal>
              <ScrollReveal delay={70}>
                <div className="stat-card">
                  <div className="stat-label">Şehir Nüfusu</div>
                  <div className="stat-value">
                    {geoInfo.population ? geoInfo.population.toLocaleString('tr-TR') : 'Merkez Bölge'}
                  </div>
                </div>
              </ScrollReveal>
              <ScrollReveal delay={140}>
                <div className="stat-card">
                  <div className="stat-label">Saat Dilimi</div>
                  <div className="stat-value">{geoInfo.timezone || '-'}</div>
                </div>
              </ScrollReveal>
              <ScrollReveal delay={210}>
                <div className="stat-card">
                  <div className="stat-label">Anlık Hava</div>
                  <div className="stat-value">
                    {weather && currentWeatherMeta
                      ? `${currentWeatherMeta.icon} ${Math.round(weather.temperature_2m)}°C`
                      : 'Veri yok'}
                  </div>
                </div>
              </ScrollReveal>
            </>
          )}
        </div>

        {weather && currentWeatherMeta && (
          <ScrollReveal variant="scale" delay={100}>
            <div className="weather-panel">
              <div className="weather-current">
                <div className="weather-big-icon">{currentWeatherMeta.icon}</div>
                <div>
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', fontWeight: 600 }}>
                    {type === 'country'
                      ? `${countryMeta?.capital?.[0] || countryName} — Canlı Hava Durumu`
                      : `${cityName} — Canlı Hava Durumu`}
                  </div>
                  <div className="weather-big-temp">{Math.round(weather.temperature_2m)}°C</div>
                  <div style={{ color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
                    {currentWeatherMeta.label} • Hissedilen {Math.round(weather.apparent_temperature)}°C • Nem %
                    {weather.relative_humidity_2m} • Rüzgar {Math.round(weather.wind_speed_10m)} km/s
                  </div>
                </div>
              </div>

              {forecast.length > 0 && (
                <div className="weather-forecast-strip">
                  {forecast.map((day) => {
                    const meta = getWeatherMeta(day.code);
                    return (
                      <div key={day.date} className="forecast-day">
                        <span className="forecast-date">{formatShortDay(day.date)}</span>
                        <span style={{ fontSize: '1.45rem' }}>{meta.icon}</span>
                        <span className="forecast-temps">
                          <strong>{day.max}°</strong> / {day.min}°
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </ScrollReveal>
        )}
      </section>

      {/* Ülke sayfasındaysa şehir seçici */}
      {type === 'country' && featuredCities.length > 0 && (
        <section className="apple-section">
          <ScrollReveal>
            <div className="card" style={{ padding: '1.75rem' }}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '0.75rem',
                  marginBottom: '1rem',
                }}
              >
                <div>
                  <span className="section-eyebrow">ŞEHİRLERİ KEŞFET</span>
                  <h2 style={{ fontSize: '1.45rem' }}>{countryName} içinde bir şehre gir</h2>
                </div>
                <button type="button" className="btn btn-outline" onClick={() => setIsCityModalOpen(true)}>
                  Tüm Şehirler ({cityItems.length})
                </button>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.55rem' }}>
                {featuredCities.map((c) => (
                  <button
                    key={c.label}
                    type="button"
                    className="klook-chip"
                    style={{ padding: '0.5rem 1rem', fontSize: '0.88rem' }}
                    onClick={() => onSelectCity(c)}
                  >
                    📍 {c.label}
                  </button>
                ))}
              </div>
            </div>
          </ScrollReveal>
        </section>
      )}

      {/* BÖLÜM 3: Apple Tarzı Yatay Sinematik Galeri — Gezilecek Yerler */}
      <section id="bolum-gezilecek" className="apple-section">
        <ScrollReveal>
          <div className="apple-gallery-header">
            <div>
              <span className="section-eyebrow">MUTLAKA GÖRÜLMELİ</span>
              <h2 className="apple-section-title">{placeTitle} simge noktaları.</h2>
            </div>

            {attractions.length > 0 && (
              <div className="apple-carousel-controls">
                <button
                  type="button"
                  className="apple-circle-btn"
                  aria-label="Sola kaydır"
                  onClick={() => scrollGallery(-1)}
                >
                  ‹
                </button>
                <button
                  type="button"
                  className="apple-circle-btn"
                  aria-label="Sağa kaydır"
                  onClick={() => scrollGallery(1)}
                >
                  ›
                </button>
              </div>
            )}
          </div>
        </ScrollReveal>

        {attractions.length === 0 ? (
          <div className="card">
            Bu konum için fotoğraflı simge yapı bulunamadı. Başka bir şehir seçmeyi deneyebilirsin.
          </div>
        ) : (
          <div ref={galleryRef} className="apple-poster-rail">
            {attractions.map((place, index) => (
              <a
                key={place.id}
                href={place.url || '#bolum-gezilecek'}
                target="_blank"
                rel="noreferrer"
                className="apple-poster-card"
              >
                <img
                  src={place.image}
                  alt={place.title}
                  className="apple-poster-img"
                  loading="lazy"
                />
                <div className="apple-poster-scrim" />

                <div className="apple-poster-top">
                  <span className="apple-poster-index">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <span className="apple-poster-badge">{place.subtitle}</span>
                </div>

                <div className="apple-poster-bottom">
                  <h3>{place.title}</h3>
                  <p>{place.description}</p>
                  <span className="apple-poster-link">Keşfet ↗</span>
                </div>
              </a>
            ))}
          </div>
        )}
      </section>

      {/* BÖLÜM 4: Apple Dergi / Editoryal Vitrin — Yöresel Yemekler */}
      <section id="bolum-yemek" className="apple-section">
        <ScrollReveal>
          <span className="section-eyebrow">GASTRONOMİ VİTRİNİ</span>
          <h2 className="apple-section-title" style={{ marginBottom: '0.5rem' }}>
            {placeTitle} mutfağını tadıyla tanı.
          </h2>
          <p style={{ color: 'var(--text-secondary)', maxWidth: '620px', marginBottom: '2rem', fontSize: '1rem' }}>
            Bölgeye özgü geleneksel yemekler, sokak lezzetleri ve yerel tatlılar.
          </p>
        </ScrollReveal>

        {!spotlightFood ? (
          <div className="card">Bu bölge için yöresel lezzet kaydı bulunamadı.</div>
        ) : (
          <div className="apple-food-showcase">
            <ScrollReveal variant="scale">
              <article className="apple-food-spotlight">
                <div className="apple-food-spotlight-media">
                  <img src={spotlightFood.image} alt={spotlightFood.name} loading="lazy" />
                </div>
                <div className="apple-food-spotlight-copy">
                  <span className="apple-food-kicker">İMZA LEZZET • {spotlightFood.tag}</span>
                  <h3>{spotlightFood.name}</h3>
                  <p>{spotlightFood.description}</p>
                  {spotlightFood.url && (
                    <a
                      href={spotlightFood.url}
                      target="_blank"
                      rel="noreferrer"
                      className="btn"
                      style={{ alignSelf: 'flex-start', textDecoration: 'none', borderRadius: '999px' }}
                    >
                      Hikayesi & Detaylar ↗
                    </a>
                  )}
                </div>
              </article>
            </ScrollReveal>

            {otherFoods.length > 0 && (
              <div className="apple-food-bento">
                {otherFoods.map((food, idx) => (
                  <ScrollReveal
                    key={food.id}
                    delay={idx * 90}
                    variant="up"
                    className={idx === 0 && otherFoods.length === 3 ? 'bento-wide' : ''}
                  >
                    <a
                      href={food.url || '#bolum-yemek'}
                      target="_blank"
                      rel="noreferrer"
                      className="apple-food-tile"
                    >
                      <img src={food.image} alt={food.name} loading="lazy" />
                      <div className="apple-food-tile-scrim" />
                      <div className="apple-food-tile-content">
                        <span className="apple-food-pill">{food.tag}</span>
                        <h4>{food.name}</h4>
                        <p>{food.description}</p>
                      </div>
                    </a>
                  </ScrollReveal>
                ))}
              </div>
            )}
          </div>
        )}
      </section>

      {/* BÖLÜM 5: Uçak Bileti Tahmini Fiyatı & Canlı Sorgulama */}
      <section id="bolum-ucus" className="apple-section">
        <ScrollReveal>
          <span className="section-eyebrow">ULAŞIM & UÇAK BİLETİ</span>
          <h2 className="apple-section-title" style={{ marginBottom: '0.4rem' }}>
            {placeTitle} uçak bileti fiyatları ve uçuş süresi.
          </h2>
          <p style={{ color: 'var(--text-secondary)', maxWidth: '660px', marginBottom: '1.5rem' }}>
            Kalkış şehrini ve tarihlerini seçerek tahmini uçuş bütçeni gör, ardından tek tıkla canlı
            havayolu fiyatlarını karşılaştır.
          </p>
        </ScrollReveal>

        <ScrollReveal variant="scale">
          <div className="flight-panel">
            <div className="flight-controls">
              <div>
                <label className="flight-label">Kalkış Havalimanı</label>
                <select value={originCode} onChange={(e) => setOriginCode(e.target.value)} style={{ marginBottom: 0 }}>
                  {DEPARTURE_HUBS.map((h) => (
                    <option key={h.code} value={h.code}>
                      {h.name} ({h.code})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="flight-label">Gidiş Tarihi</label>
                <input
                  type="date"
                  value={departDate}
                  onChange={(e) => setDepartDate(e.target.value)}
                  style={{ marginBottom: 0 }}
                />
              </div>

              <div>
                <label className="flight-label">Dönüş Tarihi</label>
                <input
                  type="date"
                  value={returnDate}
                  disabled={!roundTrip}
                  onChange={(e) => setReturnDate(e.target.value)}
                  style={{ marginBottom: 0, opacity: roundTrip ? 1 : 0.45 }}
                />
              </div>

              <div>
                <label className="flight-label">Yolcu & Yön</label>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <select
                    value={passengers}
                    onChange={(e) => setPassengers(Number(e.target.value))}
                    style={{ marginBottom: 0, width: '95px' }}
                  >
                    {[1, 2, 3, 4, 5, 6].map((n) => (
                      <option key={n} value={n}>
                        {n} Kişi
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    className={`btn ${roundTrip ? '' : 'btn-outline'}`}
                    style={{ flex: 1, padding: '0.5rem 0.65rem', fontSize: '0.82rem' }}
                    onClick={() => setRoundTrip((prev) => !prev)}
                  >
                    {roundTrip ? 'Gidiş-Dönüş' : 'Tek Yön'}
                  </button>
                </div>
              </div>
            </div>

            {!flightStats.available ? (
              <p style={{ color: 'var(--text-secondary)', marginTop: '1.25rem' }}>
                Bu konumun uçuş koordinatları yüklenemedi.
              </p>
            ) : flightStats.tooClose ? (
              <div className="flight-result-bar">
                <div>
                  <strong>{flightStats.hub.name} → {placeTitle} ({flightStats.distanceKm} km)</strong>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                    Seçtiğin şehir kalkış noktana çok yakın — kara veya tren yolculuğu uçaktan daha pratik olacaktır.
                  </p>
                </div>
              </div>
            ) : (
              <div className="flight-result-bar">
                <div className="flight-summary-col">
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', fontWeight: 600 }}>
                    ✈️ {flightStats.hub.name} ({flightStats.hub.code}) → {placeTitle} •{' '}
                    {flightStats.distanceKm.toLocaleString('tr-TR')} km • Tahmini ~{flightStats.durationText}
                  </div>
                  <div className="flight-price-range">
                    ₺{flightStats.totalLow.toLocaleString('tr-TR')} – ₺{flightStats.totalHigh.toLocaleString('tr-TR')}
                  </div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    {passengers} yolcu, {roundTrip ? 'gidiş-dönüş' : 'tek yön'} mesafeye dayalı tahmini ekonomi aralığı.
                  </div>
                </div>

                <div className="flight-cta-group">
                  <a
                    href={flightStats.googleFlightsUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="btn"
                    style={{ textDecoration: 'none' }}
                  >
                    Google Flights Canlı Fiyat ↗
                  </a>
                  <a
                    href={flightStats.kiwiUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn-outline"
                    style={{ textDecoration: 'none' }}
                  >
                    Kiwi.com ↗
                  </a>
                  <a
                    href={flightStats.skyscannerUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn-outline"
                    style={{ textDecoration: 'none' }}
                  >
                    Skyscanner ↗
                  </a>
                </div>
              </div>
            )}
          </div>
        </ScrollReveal>
      </section>

      {/* BÖLÜM 6: 24 Saatlik Örnek Gezi Akışı */}
      <section id="bolum-rota" className="apple-section">
        <ScrollReveal>
          <span className="section-eyebrow">ÖRNEK GÜNLÜK AKIŞ</span>
          <h2 className="apple-section-title" style={{ marginBottom: '1.5rem' }}>
            {placeTitle} için 24 saatlik ideal rota.
          </h2>
        </ScrollReveal>

        <div className="timeline-grid">
          {dayPlan.map((step, idx) => (
            <ScrollReveal key={step.slot} delay={idx * 85} variant="up">
              <div className="timeline-card">
                <span className="timeline-slot">{step.slot}</span>
                <h3>{step.title}</h3>
                <p>{step.desc}</p>
              </div>
            </ScrollReveal>
          ))}
        </div>

        <ScrollReveal delay={120}>
          <div
            className="card"
            style={{
              marginTop: '1.75rem',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '1rem',
            }}
          >
            <div>
              <h3 style={{ marginBottom: '0.2rem' }}>{placeTitle} rotanı hemen planla</h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
                Bu rotayı kişisel seyahat planlarına ekleyip yapılacaklar listeni oluşturabilir veya
                gezdiysen günlüğünü paylaşabilirsin.
              </p>
            </div>
            <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}>
              <button type="button" className="btn" onClick={() => onNavigate('plans')}>
                Planlarıma Ekle →
              </button>
              <button type="button" className="btn btn-outline" onClick={() => onNavigate('journals')}>
                Günlük Yaz
              </button>
            </div>
          </div>
        </ScrollReveal>
      </section>
      <DestinationJournals
        destination={destination}
        user={user}
        onNavigate={onNavigate}
        />      
      <LocationModal
        isOpen={isCityModalOpen}
        title={`${countryName} - Şehir Seç`}
        items={cityItems}
        onSelect={(item) => {
          setIsCityModalOpen(false);
          onSelectCity(item);
        }}
        onClose={() => setIsCityModalOpen(false)}
      />
    </div>
  );
}