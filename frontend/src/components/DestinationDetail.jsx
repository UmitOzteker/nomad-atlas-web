import { useState, useEffect, useMemo, useRef } from 'react';
import LocationModal from './LocationModal';
import ScrollReveal from './ScrollReveal';
import DestinationJournals from './DestinationJournals';
import DestinationMap from './DestinationMap';
import {
  getCountryCitiesOnly,
  getDistrictsOfCity,
  getWeatherMeta,
  calcDistanceKm,
  fetchCountryMetaCached,
  fetchTurkishSummaryCached,
  resolveExactCoordinatesCached,
  fetchWeatherCached,
  fetchAttractionsCached,
  fetchFoodsCached,
  foodParamsFor,
} from '../utils/destinationService';

const DEPARTURE_HUBS = [
  { code: 'IST', name: 'İstanbul', enName: 'Istanbul', lat: 41.2753, lon: 28.7519 },
  { code: 'ESB', name: 'Ankara', enName: 'Ankara', lat: 40.1281, lon: 32.9951 },
  { code: 'ADB', name: 'İzmir', enName: 'Izmir', lat: 38.2924, lon: 27.157 },
];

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

const addDaysToDate = (dateStr, days) => {
  const [y, m, d] = (dateStr || '').split('-').map(Number);
  if (!y || !m || !d) return getOffsetDate(days);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return dt.toISOString().slice(0, 10);
};

const formatDuration = (hoursFloat) => {
  const totalMinutes = Math.max(50, Math.round(hoursFloat * 60));
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  return `${h} sa ${m < 10 ? '0' : ''}${m} dk`;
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

export default function DestinationDetail({
  user,
  destination,
  onBack,
  onSelectCity,
  onSelectDistrict,
  onSelectCountry,
  onNavigate,
  onQuickAction,
}) {
  const {
    type,
    isDistrict,
    countryName,
    countryAltName,
    countryCode,
    cityName,
    englishName,
    stateCode,
    parentCityName,
    parentCityEnName,
    parentCityLat,
    parentCityLon,
    lat: initialLat,
    lon: initialLon,
  } = destination;

  const galleryRef = useRef(null);
  const todayDate = useMemo(() => getOffsetDate(0), []);

  const [summaryLoading, setSummaryLoading] = useState(true);
  const [weatherLoading, setWeatherLoading] = useState(true);
  const [attractionsLoading, setAttractionsLoading] = useState(true);
  const [foodsLoading, setFoodsLoading] = useState(true);

  const [summaryInfo, setSummaryInfo] = useState({ extract: null, coverImage: null, pageUrl: null });
  const [countryMeta, setCountryMeta] = useState(null);
  const [geoInfo, setGeoInfo] = useState({
    population: null,
    timezone: null,
    lat: initialLat ?? null,
    lon: initialLon ?? null,
  });
  const [weather, setWeather] = useState(null);
  const [forecast, setForecast] = useState([]);
  const [attractions, setAttractions] = useState([]);
  const [foods, setFoods] = useState([]);

  // Şehir ve İlçe modal state'leri
  const [isCityModalOpen, setIsCityModalOpen] = useState(false);
  const [isDistrictModalOpen, setIsDistrictModalOpen] = useState(false);
  const [cityItems, setCityItems] = useState([]);
  const [featuredCities, setFeaturedCities] = useState([]);
  const [districtItems, setDistrictItems] = useState([]);
  const [resolvedStateCode, setResolvedStateCode] = useState(stateCode || null);

  // Uçuş tarih state'leri (gidiş her zaman <= dönüş)
  const [originCode, setOriginCode] = useState('IST');
  const [departDate, setDepartDate] = useState(() => getOffsetDate(14));
  const [returnDate, setReturnDate] = useState(() => getOffsetDate(18));
  const [roundTrip, setRoundTrip] = useState(true);
  const [passengers, setPassengers] = useState(1);

  const [scrollProgress, setScrollProgress] = useState(0);
  const [heroParallax, setHeroParallax] = useState(0);

  const handleDepartDateChange = (newDepart) => {
    if (!newDepart) return;
    const safeDepart = newDepart < todayDate ? todayDate : newDepart;
    setDepartDate(safeDepart);
    if (!returnDate || returnDate < safeDepart) {
      setReturnDate(addDaysToDate(safeDepart, 3));
    }
  };

  const handleReturnDateChange = (newReturn) => {
    if (!newReturn) return;
    setReturnDate(newReturn < departDate ? departDate : newReturn);
  };

  const handleToggleRoundTrip = () => {
    setRoundTrip((prev) => {
      const next = !prev;
      if (next && (!returnDate || returnDate < departDate)) {
        setReturnDate(addDaysToDate(departDate, 3));
      }
      return next;
    });
  };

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

  // Yalnızca ana şehirleri (iller/eyaletler) yükle
  useEffect(() => {
    if (!countryCode || (type !== 'country' && !isCityModalOpen)) return;
    let active = true;

    getCountryCitiesOnly(countryCode).then((allCities) => {
      if (!active) return;
      setCityItems(allCities);
      setFeaturedCities(allCities.slice(0, 14));
    });

    return () => {
      active = false;
    };
  }, [countryCode, type, isCityModalOpen]);

  // Şehir/ilçe sayfasındayken o şehrin ilçelerini yükle
  useEffect(() => {
    if (!countryCode || type !== 'city') {
      setDistrictItems([]);
      setResolvedStateCode(null);
      return;
    }
    let active = true;

    const baseCityTr = isDistrict ? parentCityName : cityName;
    const baseCityEn = isDistrict ? parentCityEnName || parentCityName : englishName || cityName;

    getDistrictsOfCity(countryCode, stateCode, baseCityTr, baseCityEn).then(
      ({ stateCode: foundCode, districts }) => {
        if (!active) return;
        setResolvedStateCode(foundCode);
        setDistrictItems(districts);
      }
    );

    return () => {
      active = false;
    };
  }, [countryCode, type, isDistrict, stateCode, cityName, englishName, parentCityName, parentCityEnName]);

  // Aşamalı, birbirini bloklamayan paralel veri yükleme
  useEffect(() => {
    let active = true;

    setSummaryLoading(true);
    setWeatherLoading(true);
    setAttractionsLoading(true);
    setFoodsLoading(true);
    setSummaryInfo({ extract: null, coverImage: null, pageUrl: null });
    setCountryMeta(null);
    setWeather(null);
    setForecast([]);
    setAttractions([]);
    setFoods([]);
    setGeoInfo({
      population: null,
      timezone: null,
      lat: initialLat ?? null,
      lon: initialLon ?? null,
    });

    const applyWeather = (weatherRes, fallbackTimezone = null) => {
      if (!active) return;
      if (weatherRes?.current) setWeather(weatherRes.current);
      if (weatherRes?.daily?.time) {
        setForecast(
          weatherRes.daily.time.map((date, idx) => ({
            date,
            code: weatherRes.daily.weather_code[idx],
            max: Math.round(weatherRes.daily.temperature_2m_max[idx]),
            min: Math.round(weatherRes.daily.temperature_2m_min[idx]),
          }))
        );
      }
      if (weatherRes?.timezone || fallbackTimezone) {
        setGeoInfo((prev) => ({
          ...prev,
          timezone: weatherRes?.timezone || prev.timezone || fallbackTimezone,
        }));
      }
      setWeatherLoading(false);
    };

    fetchFoodsCached(
      foodParamsFor({
        type,
        isDistrict,
        cityName,
        englishName,
        parentCityName,
        parentCityEnName,
        stateCode,
        countryName,
        countryCode,
      })
    )
      .then((list) => {
        if (active) setFoods(list || []);
      })
      .finally(() => {
        if (active) setFoodsLoading(false);
      });

    const summaryPromise = fetchTurkishSummaryCached({
      trTitle: type === 'city' ? cityName : countryName,
      enTitle: type === 'city' ? englishName || cityName : countryAltName || countryName,
    }).then((sum) => {
      if (active) {
        setSummaryInfo(sum || { extract: null, coverImage: null, pageUrl: null });
        setSummaryLoading(false);
      }
      return sum;
    });

    if (type === 'country') {
      fetchCountryMetaCached(countryCode).then((meta) => {
        if (!active) return;
        setCountryMeta(meta);
        const capitalName = meta?.capital?.[0] || '';
        const capLat = meta?.capitalInfo?.latlng?.[0] ?? meta?.latlng?.[0] ?? null;
        const capLon = meta?.capitalInfo?.latlng?.[1] ?? meta?.latlng?.[1] ?? null;

        setGeoInfo({
          lat: capLat,
          lon: capLon,
          population: meta?.population || null,
          timezone: meta?.timezones?.[0] || '-',
        });

        fetchWeatherCached(capLat, capLon).then((wx) =>
          applyWeather(wx, meta?.timezones?.[0] || '-')
        );

        fetchAttractionsCached({
          type: 'country',
          lat: capLat,
          lon: capLon,
          cityName: capitalName,
          englishName: countryAltName || countryName,
          countryName,
          countryAltName,
          countryCode,
        })
          .then((list) => {
            if (active) setAttractions(list || []);
          })
          .finally(() => {
            if (active) setAttractionsLoading(false);
          });
      });
    } else {
      const hasInitialCoords = initialLat != null && initialLon != null;

      if (hasInitialCoords) {
        fetchWeatherCached(initialLat, initialLon).then((wx) => applyWeather(wx));
        fetchAttractionsCached({
          type: 'city',
          lat: initialLat,
          lon: initialLon,
          cityName,
          englishName: englishName || cityName,
          countryName,
          countryAltName,
          countryCode,
        })
          .then((list) => {
            if (active) setAttractions(list || []);
          })
          .finally(() => {
            if (active) setAttractionsLoading(false);
          });
      }

      resolveExactCoordinatesCached({
        cityName,
        englishName,
        countryCode,
        initialLat,
        initialLon,
      }).then(async (exactGeo) => {
        if (!active) return;
        const sum = await summaryPromise;
        if (!active) return;

        const finalLat = exactGeo?.lat ?? sum?.coordinates?.lat ?? null;
        const finalLon = exactGeo?.lon ?? sum?.coordinates?.lon ?? null;

        setGeoInfo((prev) => ({
          lat: finalLat ?? prev.lat,
          lon: finalLon ?? prev.lon,
          population: exactGeo?.population || prev.population,
          timezone: prev.timezone || exactGeo?.timezone || '-',
        }));

        if (!hasInitialCoords) {
          fetchWeatherCached(finalLat, finalLon).then((wx) =>
            applyWeather(wx, exactGeo?.timezone || '-')
          );
          fetchAttractionsCached({
            type: 'city',
            lat: finalLat,
            lon: finalLon,
            cityName,
            englishName: englishName || cityName,
            countryName,
            countryAltName,
            countryCode,
          })
            .then((list) => {
              if (active) setAttractions(list || []);
            })
            .finally(() => {
              if (active) setAttractionsLoading(false);
            });
        }
      });
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
    return () => {
      active = false;
    };
  }, [
    type,
    isDistrict,
    countryName,
    countryAltName,
    countryCode,
    cityName,
    englishName,
    parentCityName,
    parentCityEnName,
    stateCode,
    initialLat,
    initialLon,
  ]);

  const scrollGallery = (direction) => {
    if (!galleryRef.current) return;
    galleryRef.current.scrollBy({ left: direction * 380, behavior: 'smooth' });
  };

  const placeTitle = type === 'city' ? cityName : countryName;
  const activeParentCity = isDistrict ? parentCityName : cityName;
  const flightTargetEn =
    type === 'city'
      ? (isDistrict ? parentCityEnName || englishName || cityName : englishName || cityName)
      : countryMeta?.capital?.[0] || countryAltName || countryName;

  const coverImage =
    summaryInfo?.coverImage ||
    (countryCode
      ? `https://flagcdn.com/w1280/${countryCode.toLowerCase()}.png`
      : 'https://images.unsplash.com/photo-1488085061387-422e29b40080?auto=format&fit=crop&w=1400&q=80');

  const currentWeatherMeta = weather ? getWeatherMeta(weather.weather_code) : null;

  const triggerPrefillAction = (targetTab) => {
    if (onQuickAction) {
      onQuickAction(targetTab, {
        countryName,
        countryCode,
        city: type === 'city' ? cityName : countryMeta?.capital?.[0] || '',
      });
    } else {
      onNavigate(targetTab);
    }
  };

  const handleDistrictPick = (chosenDistrict) => {
    setIsDistrictModalOpen(false);
    if (!onSelectDistrict) return;
    onSelectDistrict(chosenDistrict, {
      cityName: isDistrict ? parentCityName : cityName,
      englishName: isDistrict ? parentCityEnName || parentCityName : englishName || cityName,
      stateCode: resolvedStateCode || stateCode || null,
      lat: isDistrict ? parentCityLat : geoInfo.lat ?? initialLat,
      lon: isDistrict ? parentCityLon : geoInfo.lon ?? initialLon,
    });
  };

  const flightStats = useMemo(() => {
    const hub = DEPARTURE_HUBS.find((h) => h.code === originCode) || DEPARTURE_HUBS[0];
    if (geoInfo.lat == null || geoInfo.lon == null) return { hub, available: false };

    const distanceKm = Math.round(calcDistanceKm(hub.lat, hub.lon, geoInfo.lat, geoInfo.lon));
    if (distanceKm < 120) {
      return { hub, available: true, tooClose: true, distanceKm };
    }

    const effectiveReturn = returnDate && returnDate >= departDate ? returnDate : departDate;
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
          (roundTrip && effectiveReturn ? ` through ${effectiveReturn}` : '')
      );

    const kiwiUrl =
      `https://www.kiwi.com/tr/search/results/${encodeURIComponent(hub.enName.toLowerCase())}/${encodeURIComponent(
        flightTargetEn.toLowerCase().replace(/\s+/g, '-')
      )}/${departDate}/${roundTrip && effectiveReturn ? effectiveReturn : 'no-return'}`;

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

  const [spotlightFood, ...otherFoods] = foods;

  return (
    <div className="apple-detail-page">
      <div className="scroll-progress-track">
        <div className="scroll-progress-bar" style={{ width: `${scrollProgress}%` }} />
      </div>

      <div className="apple-subnav">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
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
          {isDistrict && parentCityName && (
            <button
              type="button"
              className="btn btn-outline"
              style={{ padding: '0.38rem 0.85rem' }}
              onClick={() =>
                onSelectCity({
                  label: parentCityName,
                  rawName: parentCityEnName || parentCityName,
                  stateCode: resolvedStateCode || stateCode || null,
                  lat: parentCityLat ?? null,
                  lon: parentCityLon ?? null,
                })
              }
            >
              {parentCityName}
            </button>
          )}
          <strong style={{ fontSize: '0.95rem', marginLeft: '0.2rem' }}>{placeTitle}</strong>
        </div>

        <div className="apple-subnav-links">
          <a href="#bolum-genel">Genel</a>
          <a href="#bolum-hava">Hava</a>
          <a href="#bolum-gezilecek">Gezilecek Yerler</a>
          <a href="#bolum-harita">Harita</a>
          <a href="#bolum-yemek">Ne Yenir?</a>
          <a href="#bolum-ucus">Uçuş</a>
          <a href="#bolum-gunlukler">Günlükler</a>

          {type === 'city' && districtItems.length > 0 && (
            <button
              type="button"
              className="btn btn-outline"
              style={{ padding: '0.36rem 0.85rem', fontSize: '0.82rem', borderRadius: '999px' }}
              onClick={() => setIsDistrictModalOpen(true)}
            >
              {isDistrict ? 'İlçe Değiştir' : 'İlçe Seç'}
            </button>
          )}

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
              {isDistrict
                ? `${parentCityName}, ${countryName} • İlçe Keşif Rehberi`
                : type === 'city'
                ? `${countryName} • Şehir Keşif Rehberi`
                : 'Ülke Keşif Rehberi'}
            </span>
            {weather && currentWeatherMeta && (
              <span className="apple-glass-pill weather">
                {currentWeatherMeta.icon} {Math.round(weather.temperature_2m)}°C • {currentWeatherMeta.label}
              </span>
            )}
          </div>

          <h1 className="apple-display-title">{placeTitle}</h1>

          {summaryLoading ? (
            <div className="hero-text-skeleton">
              <div className="skeleton-line" style={{ width: '92%' }} />
              <div className="skeleton-line" style={{ width: '74%' }} />
            </div>
          ) : (
            <p className="apple-hero-subtitle">
              {summaryInfo?.extract ||
                `${placeTitle}, ${countryName} sınırları içerisinde yer alan tarihi, kültürü ve mutfağıyla öne çıkan bir gezi rotasıdır.`}
            </p>
          )}

          <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', marginTop: '1.5rem' }}>
            <a href="#bolum-gezilecek" className="btn" style={{ textDecoration: 'none' }}>
              Gezilecek Yerler ↓
            </a>
            <a href="#bolum-harita" className="btn btn-outline" style={{ textDecoration: 'none' }}>
              Haritada Gör 🗺️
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
          <p style={{ color: 'var(--text-secondary)', maxWidth: '640px', margin: '0.4rem 0 0', fontSize: '0.98rem' }}>
            Nüfus, saat dilimi ve para birimi gibi temel bilgilerle birlikte anlık hava durumu ve
            önümüzdeki günlerin tahmini. Bavulunu hazırlarken buna göz atmayı unutma.
          </p>
        </ScrollReveal>

        <div className="stats-grid" style={{ marginTop: '1.25rem' }}>
          {type === 'country' ? (
            <>
              <div className="stat-card">
                <div className="stat-label">Başkent</div>
                <div className="stat-value">{countryMeta?.capital?.[0] || '...'}</div>
              </div>
              <div className="stat-card">
                <div className="stat-label">Nüfus</div>
                <div className="stat-value">
                  {countryMeta?.population ? countryMeta.population.toLocaleString('tr-TR') : '...'}
                </div>
              </div>
              <div className="stat-card">
                <div className="stat-label">Para Birimi</div>
                <div className="stat-value">{currencies}</div>
              </div>
              <div className="stat-card">
                <div className="stat-label">Konuşulan Diller</div>
                <div className="stat-value">{languages}</div>
              </div>
            </>
          ) : (
            <>
              <div className="stat-card">
                <div className="stat-label">{isDistrict ? 'Bağlı Şehir' : 'Ülke'}</div>
                <div className="stat-value">
                  {isDistrict ? `${parentCityName}, ${countryName}` : countryName || '-'}
                </div>
              </div>
              <div className="stat-card">
                <div className="stat-label">Nüfus</div>
                <div className="stat-value">
                  {geoInfo.population ? geoInfo.population.toLocaleString('tr-TR') : 'Merkez Bölge'}
                </div>
              </div>
              <div className="stat-card">
                <div className="stat-label">Saat Dilimi</div>
                <div className="stat-value">{geoInfo.timezone || '...'}</div>
              </div>
              <div className="stat-card">
                <div className="stat-label">Anlık Hava</div>
                <div className="stat-value">
                  {weather && currentWeatherMeta
                    ? `${currentWeatherMeta.icon} ${Math.round(weather.temperature_2m)}°C`
                    : weatherLoading
                    ? '...'
                    : 'Veri yok'}
                </div>
              </div>
            </>
          )}
        </div>

        {weatherLoading ? (
          <div className="skeleton-box" style={{ height: '124px', borderRadius: '22px' }} />
        ) : (
          weather &&
          currentWeatherMeta && (
            <ScrollReveal variant="scale">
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
          )
        )}
      </section>

      {/* Ülke sayfasındaysa: Sadece Şehirler (İller) */}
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
                  <p style={{ color: 'var(--text-secondary)', margin: '0.25rem 0 0', fontSize: '0.9rem' }}>
                    Bir şehir seçtiğinde o şehrin haritası, yemekleri ve uçuş bilgileri açılır.
                  </p>
                </div>
                <button type="button" className="btn btn-outline" onClick={() => setIsCityModalOpen(true)}>
                  Tüm Şehirler ({cityItems.length})
                </button>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.55rem' }}>
                {featuredCities.map((c) => (
                  <button
                    key={c.id || c.label}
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

      {/* Şehir sayfasındaysa: İlçeleri Keşfet */}
      {type === 'city' && !isDistrict && districtItems.length > 0 && (
        <section className="apple-section" style={{ paddingTop: '0.75rem', paddingBottom: '1.25rem' }}>
          <ScrollReveal>
            <div className="card" style={{ padding: '1.5rem 1.75rem' }}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '0.75rem',
                  marginBottom: '0.9rem',
                }}
              >
                <div>
                  <span className="section-eyebrow">İLÇELERİ KEŞFET</span>
                  <h2 style={{ fontSize: '1.35rem' }}>{cityName} ilçelerine göz at</h2>
                  <p style={{ color: 'var(--text-secondary)', margin: '0.25rem 0 0', fontSize: '0.9rem' }}>
                    Daha sakin semtleri ve şehir merkezinin dışındaki yerleri ilçe sayfalarında bulabilirsin.
                  </p>
                </div>
                <button type="button" className="btn btn-outline" onClick={() => setIsDistrictModalOpen(true)}>
                  Tüm İlçeler ({districtItems.length})
                </button>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                {districtItems.slice(0, 14).map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    className="klook-chip"
                    style={{ padding: '0.45rem 0.92rem', fontSize: '0.85rem' }}
                    onClick={() => handleDistrictPick(d)}
                  >
                    🧭 {d.label}
                  </button>
                ))}
              </div>
            </div>
          </ScrollReveal>
        </section>
      )}

      {/* BÖLÜM 3: Yatay Sinematik Galeri — Gezilecek Yerler */}
      <section id="bolum-gezilecek" className="apple-section">
        <ScrollReveal>
          <div className="apple-gallery-header">
            <div>
              <span className="section-eyebrow">MUTLAKA GÖRÜLMELİ</span>
              <h2 className="apple-section-title">{placeTitle} simge noktaları.</h2>
              <p style={{ color: 'var(--text-secondary)', maxWidth: '640px', margin: '0.4rem 0 0', fontSize: '0.98rem' }}>
                Müzeler, tarihi yapılar ve meydanlar Wikipedia'da en çok okunanlara göre sıralanır.
                Kartları kaydırarak gez, ayrıntılar için Keşfet'e bas.
              </p>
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

        {attractionsLoading ? (
          <div className="apple-skeleton-rail">
            <div className="apple-skeleton-poster" />
            <div className="apple-skeleton-poster" />
            <div className="apple-skeleton-poster" />
          </div>
        ) : attractions.length === 0 ? (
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

      {/* BÖLÜM 3.5: İnteraktif Gezi Haritası */}
      <section id="bolum-harita" className="apple-section">
        <ScrollReveal>
          <span className="section-eyebrow">KONUM & PIN HARİTASI</span>
          <h2 className="apple-section-title" style={{ marginBottom: '1.25rem' }}>
            {placeTitle} noktalarını haritada gör.
          </h2>
          <p style={{ color: 'var(--text-secondary)', maxWidth: '640px', margin: '-0.6rem 0 1.25rem', fontSize: '0.98rem' }}>
            Numaralı pinler yukarıdaki simge noktalarla aynı sırada. Birbirine yakın yerleri aynı
            güne koyarak rotanı daha rahat planlayabilirsin.
          </p>
        </ScrollReveal>

        {geoInfo.lat != null && geoInfo.lon != null ? (
          <DestinationMap
            centerLat={geoInfo.lat}
            centerLon={geoInfo.lon}
            placeTitle={placeTitle}
            attractions={attractions}
          />
        ) : (
          <div className="skeleton-box" style={{ height: '380px', borderRadius: '26px' }} />
        )}
      </section>

      {/* BÖLÜM 4: Editoryal Vitrin — Yöresel Yemekler */}
      <section id="bolum-yemek" className="apple-section">
        <ScrollReveal>
          <span className="section-eyebrow">GASTRONOMİ VİTRİNİ</span>
          <h2 className="apple-section-title" style={{ marginBottom: '0.5rem' }}>
            {placeTitle} mutfağını tadıyla tanı.
          </h2>
          <p style={{ color: 'var(--text-secondary)', maxWidth: '620px', marginBottom: '2rem', fontSize: '1rem' }}>
            Önce bu şehre özgü yemekler, ardından bağlı olduğu bölgenin ve ülkenin en bilinen
            lezzetleri gelir. Her kartın üzerindeki etiket yemeğin nereden geldiğini gösterir.
          </p>
        </ScrollReveal>

        {foodsLoading ? (
          <div className="skeleton-box" style={{ height: '360px', borderRadius: '30px' }} />
        ) : !spotlightFood ? (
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
                  min={todayDate}
                  value={departDate}
                  onChange={(e) => handleDepartDateChange(e.target.value)}
                  style={{ marginBottom: 0 }}
                />
              </div>

              <div>
                <label className="flight-label">Dönüş Tarihi</label>
                <input
                  type="date"
                  min={departDate}
                  value={returnDate}
                  disabled={!roundTrip}
                  onChange={(e) => handleReturnDateChange(e.target.value)}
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
                    onClick={handleToggleRoundTrip}
                  >
                    {roundTrip ? 'Gidiş-Dönüş' : 'Tek Yön'}
                  </button>
                </div>
              </div>
            </div>

            {!flightStats.available ? (
              <p style={{ color: 'var(--text-secondary)', marginTop: '1.25rem' }}>
                Konum koordinatları hazırlanıyor...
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
          <p style={{ color: 'var(--text-secondary)', maxWidth: '640px', margin: '-0.9rem 0 1.5rem', fontSize: '0.98rem' }}>
            İlk kez gidenler için örnek bir gün planı. Saatleri kendi hızına göre
            değiştirebilir, planını Planlarım sayfasına kaydedebilirsin.
          </p>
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
              <button type="button" className="btn" onClick={() => triggerPrefillAction('plans')}>
                Planlarıma Ekle →
              </button>
              <button type="button" className="btn btn-outline" onClick={() => triggerPrefillAction('journals')}>
                Günlük Yaz
              </button>
            </div>
          </div>
        </ScrollReveal>
      </section>

      {/* BÖLÜM 7: Şehir Günlükleri ve Yorumlar */}
      <DestinationJournals
        destination={destination}
        user={user}
        onNavigate={(tab) => triggerPrefillAction(tab)}
      />

      <LocationModal
        isOpen={isCityModalOpen}
        title={`${countryName} — Şehir Seç`}
        items={cityItems}
        onSelect={(item) => {
          setIsCityModalOpen(false);
          onSelectCity(item);
        }}
        onClose={() => setIsCityModalOpen(false)}
      />

      <LocationModal
        isOpen={isDistrictModalOpen}
        title={`${activeParentCity} — İlçe Seç`}
        items={districtItems}
        onSelect={handleDistrictPick}
        onClose={() => setIsDistrictModalOpen(false)}
      />
    </div>
  );
}