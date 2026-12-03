import { useState, useEffect, useMemo, useRef } from 'react';
import { State, City } from 'country-state-city';
import LocationModal from './LocationModal';
import ScrollReveal from './ScrollReveal';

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
  /(müze|saray|cami|kilise|katedral|bazilika|kule|kale|hisar|meydan|anıt|tapınak|park|bahçe|köprü|çeşme|çarşı|tiyatro|opera|amfitiyatro|antik|harabe|manastır|sinagog|gökdelen|kapı|yapı|museum|palace|cathedral|basilica|church|mosque|temple|shrine|monument|tower|castle|fortress|citadel|square|plaza|park|garden|bridge|amphitheatre|ruins|landmark|opera|theatre|arch|fountain|gallery|historic|gate|bazaar|market|attraction|memorial|observatory|skyscraper|island|beach|lake|harbour|harbor|dome|abbey)/i;

const LANDMARK_NEGATIVE =
  /(futbol|takım|kulübü|siyasetçi|oyuncu|şarkıcı|albüm|film|dizi|roman|kitap|istasyon|havalimanı|üniversite|belediye|ilçesi|mahalle|köy|şirket|banka|gazete|savaş|antlaşma|seçim|listesi|football|club|politician|actor|singer|album|film|novel|station|airport|university|municipality|commune|district|company|bank|newspaper|battle|treaty|election|list of|disambiguation|category:|highway|metro|line)/i;

const FOOD_POSITIVE =
  /(yemek|yemeği|tatlı|tatlısı|çorba|çorbası|ekmek|ekmeği|hamur|börek|böreği|kebap|kebabı|pilav|meze|peynir|makarna|salata|içecek|pasta|kurabiye|helva|pide|lahmacun|mantı|köfte|dolma|sarma|dondurma|sos|kahve|çay|dish|food|dessert|pastry|cake|soup|stew|bread|pasta|noodle|rice|sweet|snack|cheese|sandwich|salad|meat|sausage|dumpling|pie|pizza|kebab|curry|sauce|confection|tart|cookie|biscuit|gelato|ice cream|ramen|sushi|tapas|paella|fondue|croissant|beverage|drink|cocktail|liqueur|wine|beer|coffee|tea|broth|fried|baked|grilled|roast|dough)/i;

const FOOD_NEGATIVE =
  /(mutfağı$|cuisine$|list of|listesi|history of|tarihi|restoran|restaurant|chef|aşçı|şirket|company|brand|marka|festival|kültür|culture|politician|futbol|film|albüm|album|book|kitap|city|şehir|province|ilçe|commune|village|köy|people|halk|language|dil|economy|ekonomi|minister|bakan)/i;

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

// Yerel paketten anlık (senkron) koordinat kontrolü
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

// Tüm adayları paralel sorgulayan hızlı koordinat & nüfus çözümleyici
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

// Özet bilgisini paralel çek, öncelik sırasına göre ilk geçerli olanı döndür
const fetchWikiSummaryParallel = async (titles) => {
  const validAttempts = titles.filter((t) => t.title);
  const results = await Promise.all(
    validAttempts.map((attempt) =>
      fetchJson(
        `https://${attempt.lang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(attempt.title)}`,
        4000
      )
    )
  );
  return results.find((data) => data?.extract && data.type !== 'disambiguation') || null;
};

// Gezilecek yerleri TR + EN + GeoSearch tamamen paralel çek
const fetchWikiAttractionsParallel = async ({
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

  const targetTr = cityName || countryName;
  const targetEn = englishName || countryAltName || targetTr;

  const requests = [
    {
      lang: 'tr',
      url:
        `https://tr.wikipedia.org/w/api.php?action=query&generator=search` +
        `&gsrsearch=${encodeURIComponent(
          `${targetTr} (müze OR saray OR meydan OR anıt OR kule OR kale OR bazilika OR katedral OR cami OR tapınak)`
        )}&gsrlimit=18&prop=description|pageimages|extracts|info&inprop=url&piprop=thumbnail&pithumbsize=1000` +
        `&exintro=1&explaintext=1&exsentences=2&format=json&origin=*`,
    },
    {
      lang: 'en',
      url:
        `https://en.wikipedia.org/w/api.php?action=query&generator=search` +
        `&gsrsearch=${encodeURIComponent(
          `${targetEn} (landmark OR museum OR palace OR monument OR cathedral OR basilica OR tower OR castle OR shrine OR square)`
        )}&gsrlimit=18&prop=description|pageimages|extracts|info&inprop=url&piprop=thumbnail&pithumbsize=1000` +
        `&exintro=1&explaintext=1&exsentences=2&format=json&origin=*`,
    },
  ];

  if (lat != null && lon != null) {
    requests.push({
      lang: 'tr',
      url:
        `https://tr.wikipedia.org/w/api.php?action=query&generator=geosearch` +
        `&ggscoord=${lat}|${lon}&ggsradius=6000&ggslimit=20` +
        `&prop=description|pageimages|extracts|info&inprop=url&piprop=thumbnail&pithumbsize=1000` +
        `&exintro=1&explaintext=1&exsentences=2&format=json&origin=*`,
    });
    requests.push({
      lang: 'en',
      url:
        `https://en.wikipedia.org/w/api.php?action=query&generator=geosearch` +
        `&ggscoord=${lat}|${lon}&ggsradius=6000&ggslimit=20` +
        `&prop=description|pageimages|extracts|info&inprop=url&piprop=thumbnail&pithumbsize=1000` +
        `&exintro=1&explaintext=1&exsentences=2&format=json&origin=*`,
    });
  }

  const responses = await Promise.all(requests.map((r) => fetchJson(r.url, 4800)));

  const collected = [];
  const seen = new Set();

  responses.forEach((data, reqIdx) => {
    const lang = requests[reqIdx].lang;
    const sorted = Object.values(data?.query?.pages || {}).sort(
      (a, b) => (a.index ?? 999) - (b.index ?? 999)
    );

    for (const p of sorted) {
      if (collected.length >= 8) break;
      const img = p.thumbnail?.source;
      if (isInvalidImage(img)) continue;

      const title = (p.title || '').trim();
      const titleLower = title.toLocaleLowerCase('tr-TR');
      if (!title || excludeSet.has(titleLower) || seen.has(titleLower)) continue;

      const desc = p.description || '';
      const snippet = `${title} ${desc} ${(p.extract || '').slice(0, 220)}`;
      if (LANDMARK_NEGATIVE.test(`${title} ${desc}`)) continue;
      if (!LANDMARK_POSITIVE.test(snippet)) continue;

      seen.add(titleLower);
      collected.push({
        id: `${lang}-${p.pageid}`,
        title,
        subtitle: desc || (lang === 'tr' ? 'Simge Yapı & Kültür' : 'Kültür & Gezi Noktası'),
        description:
          p.extract || `${cityName || countryName} bölgesinde öne çıkan tarihi ve turistik nokta.`,
        image: img,
        url: p.fullurl,
      });
    }
  });

  return collected;
};

// Yöresel yemekleri TR + EN tamamen paralel çek
const fetchWikiFoodsParallel = async ({ cityName, englishName, countryName, countryAltName }) => {
  const excludeSet = new Set(
    [cityName, englishName, countryName, countryAltName]
      .filter(Boolean)
      .map((s) => s.toLocaleLowerCase('tr-TR'))
  );

  const countryEn = countryAltName || countryName;
  const cityEn = englishName || cityName;

  const queries = [
    ...(cityName
      ? [{ lang: 'tr', q: `${cityName} (yemeği OR tatlısı OR böreği OR çorbası OR kebabı OR makarna)` }]
      : []),
    { lang: 'tr', q: `${countryName} (yemeği OR tatlısı OR çorbası OR böreği OR makarna OR hamur işi)` },
    ...(cityEn
      ? [{ lang: 'en', q: `${cityEn} (dish OR dessert OR pastry OR pasta OR soup OR street food)` }]
      : []),
    { lang: 'en', q: `${countryEn} (traditional dish OR dessert OR pastry OR soup OR bread OR noodle OR pasta)` },
  ];

  const responses = await Promise.all(
    queries.map((item) =>
      fetchJson(
        `https://${item.lang}.wikipedia.org/w/api.php?action=query&generator=search` +
          `&gsrsearch=${encodeURIComponent(item.q)}&gsrlimit=16` +
          `&prop=description|pageimages|extracts|info&inprop=url&piprop=thumbnail&pithumbsize=1000` +
          `&exintro=1&explaintext=1&exsentences=2&format=json&origin=*`,
        4800
      )
    )
  );

  const collected = [];
  const seen = new Set();

  responses.forEach((data, idx) => {
    const lang = queries[idx].lang;
    const sorted = Object.values(data?.query?.pages || {}).sort(
      (a, b) => (a.index ?? 999) - (b.index ?? 999)
    );

    for (const p of sorted) {
      if (collected.length >= 5) break;
      const img = p.thumbnail?.source;
      if (isInvalidImage(img)) continue;

      const title = (p.title || '').trim();
      const titleLower = title.toLocaleLowerCase('tr-TR');
      if (!title || excludeSet.has(titleLower) || seen.has(titleLower)) continue;

      const desc = p.description || '';
      if (FOOD_NEGATIVE.test(title) || FOOD_NEGATIVE.test(desc)) continue;

      const snippet = `${desc} ${(p.extract || '').slice(0, 220)}`;
      if (!FOOD_POSITIVE.test(snippet)) continue;

      seen.add(titleLower);
      collected.push({
        id: `food-${lang}-${p.pageid}`,
        name: title,
        tag: desc || 'Yöresel Lezzet',
        description: p.extract || `${cityName || countryName} mutfağına özgü geleneksel tat.`,
        image: img,
        url: p.fullurl,
      });
    }
  });

  return collected;
};

const fetchWeatherAndForecast = async (lat, lon) => {
  if (lat == null || lon == null) return null;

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
};

export default function DestinationDetail({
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
  const [wikiSummary, setWikiSummary] = useState(null);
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
    const cacheKey = `${type}|${countryCode || ''}|${cityName || countryName}`;

    const applyPayload = (payload) => {
      setCountryMeta(payload.countryMeta);
      setWikiSummary(payload.wikiSummary);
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
          // Ülke meta, özet ve yemekler ilk milisaniyede paralel başlar
          const [metaArr, summary, foodList] = await Promise.all([
            countryCode
              ? fetchJson(`https://restcountries.com/v3.1/alpha/${countryCode}`, 4200)
              : Promise.resolve(null),
            fetchWikiSummaryParallel([
              { lang: 'tr', title: countryName },
              { lang: 'en', title: countryAltName || countryName },
            ]),
            fetchWikiFoodsParallel({
              cityName: '',
              englishName: '',
              countryName,
              countryAltName,
            }),
          ]);

          const meta = Array.isArray(metaArr) ? metaArr[0] : metaArr;
          const capitalName = meta?.capital?.[0] || '';
          const capitalLat = meta?.capitalInfo?.latlng?.[0] ?? meta?.latlng?.[0] ?? null;
          const capitalLon = meta?.capitalInfo?.latlng?.[1] ?? meta?.latlng?.[1] ?? null;

          const [places, weatherRes] = await Promise.all([
            fetchWikiAttractionsParallel({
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
            wikiSummary: summary,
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
          // Yerel koordinat biliniyorsa HER ŞEY tek dalgada paralel çalışır
          const instantCoords =
            initialLat != null && initialLon != null
              ? { lat: initialLat, lon: initialLon }
              : getLocalCoordsSync(countryCode, cityName, englishName);

          const hasInstantCoords = instantCoords.lat != null && instantCoords.lon != null;

          const [summary, exactGeo, foodList, earlyPlaces, earlyWeather] = await Promise.all([
            fetchWikiSummaryParallel([
              { lang: 'tr', title: cityName },
              { lang: 'en', title: englishName || cityName },
              { lang: 'en', title: `${englishName || cityName}, ${countryAltName || countryName}` },
            ]),
            resolveExactCoordinates({
              cityName,
              englishName,
              countryCode,
              initialLat: instantCoords.lat,
              initialLon: instantCoords.lon,
            }),
            fetchWikiFoodsParallel({
              cityName,
              englishName: englishName || cityName,
              countryName,
              countryAltName,
            }),
            hasInstantCoords
              ? fetchWikiAttractionsParallel({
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
                fetchWikiAttractionsParallel({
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
            wikiSummary: summary,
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
    wikiSummary?.originalimage?.source ||
    wikiSummary?.thumbnail?.source ||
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

  const currencies = countryMeta?.currencies
    ? Object.values(countryMeta.currencies)
        .map((c) => `${c.name}${c.symbol ? ` (${c.symbol})` : ''}`)
        .join(', ')
    : '-';

  const languages = countryMeta?.languages
    ? Object.values(countryMeta.languages).slice(0, 3).join(', ')
    : '-';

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

  // Yüklenirken sade ve şık bekleme ekranı göster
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
      {/* Üst Scroll İlerleme Çubuğu */}
      <div className="scroll-progress-track">
        <div className="scroll-progress-bar" style={{ width: `${scrollProgress}%` }} />
      </div>

      {/* Yapışkan Alt Bölüm Menüsü */}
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
            {wikiSummary?.extract || `${placeTitle} için kapsamlı seyahat, kültür ve gastronomi rehberi.`}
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