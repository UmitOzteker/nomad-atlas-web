import { useState, useEffect, useMemo } from 'react';
import { State, City } from 'country-state-city';
import api from '../api';
import LocationModal from './LocationModal';

const WEATHER_LABELS = {
  0: 'Açık Gökyüzü ☀️',
  1: 'Çoğunlukla Açık 🌤️',
  2: 'Parçalı Bulutlu ⛅',
  3: 'Bulutlu ☁️',
  45: 'Sisli 🌫️',
  48: 'Kırağılı Sis 🌫️',
  51: 'Hafif Çiseleme 🌦️',
  61: 'Yağmurlu 🌧️',
  63: 'Orta Şiddetli Yağmur 🌧️',
  65: 'Sağanak Yağış ⛈️',
  71: 'Kar Yağışlı ❄️',
  80: 'Sağanak Geçişi 🌦️',
  95: 'Gök Gürültülü Fırtına ⛈️',
};

const fetchWikiSummary = async (primaryTitle, fallbackTitle = '') => {
  const attempts = [
    { lang: 'tr', title: primaryTitle },
    ...(fallbackTitle && fallbackTitle !== primaryTitle
      ? [{ lang: 'tr', title: fallbackTitle }, { lang: 'en', title: fallbackTitle }]
      : [{ lang: 'en', title: primaryTitle }]),
  ];

  for (const attempt of attempts) {
    if (!attempt.title) continue;
    try {
      const res = await fetch(
        `https://${attempt.lang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(attempt.title)}`
      );
      if (!res.ok) continue;
      const data = await res.json();
      if (data?.extract && data.type !== 'disambiguation') {
        return data;
      }
    } catch {
      // Sonraki kaynağa geç
    }
  }
  return null;
};

const fetchGeoAttractions = async (lat, lon, excludeName = '') => {
  const excluded = excludeName.toLocaleLowerCase('tr-TR');
  const collected = [];
  const seen = new Set();

  for (const lang of ['tr', 'en']) {
    if (collected.length >= 9) break;
    try {
      const url =
        `https://${lang}.wikipedia.org/w/api.php?action=query&generator=geosearch` +
        `&ggscoord=${lat}|${lon}&ggsradius=10000&ggslimit=24` +
        `&prop=pageimages|extracts|info&inprop=url&piprop=thumbnail&pithumbsize=600` +
        `&exintro=1&explaintext=1&exsentences=2&format=json&origin=*`;
      const res = await fetch(url);
      if (!res.ok) continue;
      const data = await res.json();
      const pages = Object.values(data?.query?.pages || {});

      for (const p of pages) {
        if (!p.thumbnail?.source) continue;
        const normalized = (p.title || '').toLocaleLowerCase('tr-TR');
        if (!normalized || normalized === excluded || seen.has(normalized)) continue;
        seen.add(normalized);
        collected.push({
          id: `${lang}-${p.pageid}`,
          title: p.title,
          description: p.extract || 'Bölgedeki önemli gezi ve kültür noktalarından biri.',
          image: p.thumbnail.source,
          url: p.fullurl,
        });
        if (collected.length >= 9) break;
      }
    } catch {
      // Diğer dilden devam et
    }
  }
  return collected;
};

const fetchCountryLandmarks = async (countryName, altName = '') => {
  const queries = [
    { lang: 'tr', q: `${countryName} tarihi turistik yerler müze` },
    { lang: 'en', q: `${altName || countryName} famous landmarks tourist attractions` },
  ];
  const collected = [];
  const seen = new Set();

  for (const item of queries) {
    if (collected.length >= 6) break;
    try {
      const url =
        `https://${item.lang}.wikipedia.org/w/api.php?action=query&generator=search` +
        `&gsrsearch=${encodeURIComponent(item.q)}&gsrlimit=14` +
        `&prop=pageimages|extracts|info&inprop=url&piprop=thumbnail&pithumbsize=600` +
        `&exintro=1&explaintext=1&exsentences=2&format=json&origin=*`;
      const res = await fetch(url);
      if (!res.ok) continue;
      const data = await res.json();
      const pages = Object.values(data?.query?.pages || {});

      for (const p of pages) {
        if (!p.thumbnail?.source) continue;
        const key = (p.title || '').toLocaleLowerCase('tr-TR');
        if (seen.has(key) || key === countryName.toLocaleLowerCase('tr-TR')) continue;
        seen.add(key);
        collected.push({
          id: `${item.lang}-${p.pageid}`,
          title: p.title,
          description: p.extract || 'Ülkede öne çıkan tarihi ve turistik noktalardan biri.',
          image: p.thumbnail.source,
          url: p.fullurl,
        });
        if (collected.length >= 6) break;
      }
    } catch {
      // Devam
    }
  }
  return collected;
};

export default function DestinationDetail({
  destination,
  onBack,
  onSelectCity,
  onSelectCountry,
  onNavigate,
}) {
  const { type, countryName, countryAltName, countryCode, cityName } = destination;

  const [loading, setLoading] = useState(true);
  const [wikiSummary, setWikiSummary] = useState(null);
  const [countryMeta, setCountryMeta] = useState(null);
  const [cityGeo, setCityGeo] = useState(null);
  const [weather, setWeather] = useState(null);
  const [attractions, setAttractions] = useState([]);
  const [isCityModalOpen, setIsCityModalOpen] = useState(false);

  const cityItems = useMemo(() => {
    if (!countryCode) return [];
    const uniqueNames = new Set();
    State.getStatesOfCountry(countryCode).forEach((s) => {
      if (s.name) uniqueNames.add(s.name);
    });
    City.getCitiesOfCountry(countryCode).forEach((c) => {
      if (c.name) uniqueNames.add(c.name);
    });
    return Array.from(uniqueNames)
      .sort((a, b) => a.localeCompare(b, 'tr-TR'))
      .map((name) => ({ id: `${countryCode}-${name}`, label: name }));
  }, [countryCode]);

  const featuredCities = useMemo(() => {
    if (!countryCode) return [];
    const states = State.getStatesOfCountry(countryCode).map((s) => s.name).filter(Boolean);
    if (states.length > 0) return states.slice(0, 12);
    return cityItems.slice(0, 12).map((c) => c.label);
  }, [countryCode, cityItems]);

  useEffect(() => {
    let active = true;

    const loadDetails = async () => {
      setLoading(true);
      setWikiSummary(null);
      setCountryMeta(null);
      setCityGeo(null);
      setWeather(null);
      setAttractions([]);

      try {
        if (type === 'country') {
          let meta = null;
          if (countryCode) {
            try {
              const rcRes = await fetch(`https://restcountries.com/v3.1/alpha/${countryCode}`);
              if (rcRes.ok) {
                const arr = await rcRes.json();
                meta = Array.isArray(arr) ? arr[0] : arr;
              }
            } catch {
              // REST Countries erişilemezse devam
            }
          }

          const [summary, landmarks] = await Promise.all([
            fetchWikiSummary(countryName, countryAltName),
            fetchCountryLandmarks(countryName, countryAltName),
          ]);

          if (!active) return;
          setCountryMeta(meta);
          setWikiSummary(summary);
          setAttractions(landmarks);
        } else {
          // ŞEHİR DETAYI
          let geoMatch = null;
          try {
            const backendRes = await api.get(`/countries/${encodeURIComponent(cityName)}`);
            const results = backendRes.data?.results || [];
            geoMatch =
              results.find(
                (r) =>
                  countryCode &&
                  r.country_code?.toLowerCase() === countryCode.toLowerCase()
              ) || results[0] || null;
          } catch {
            // Backend sonucu yoksa Wikipedia koordinatına düş
          }

          const summary = await fetchWikiSummary(cityName, `${cityName}, ${countryAltName || countryName}`);
          const lat = geoMatch?.latitude ?? summary?.coordinates?.lat;
          const lon = geoMatch?.longitude ?? summary?.coordinates?.lon;

          const [places, weatherData] = await Promise.all([
            lat != null && lon != null ? fetchGeoAttractions(lat, lon, cityName) : Promise.resolve([]),
            lat != null && lon != null
              ? fetch(
                  `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}¤t_weather=true`
                )
                  .then((r) => (r.ok ? r.json() : null))
                  .catch(() => null)
              : Promise.resolve(null),
          ]);

          if (!active) return;
          setCityGeo(geoMatch);
          setWikiSummary(summary);
          setWeather(weatherData?.current_weather || null);
          setAttractions(places);
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    loadDetails();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return () => {
      active = false;
    };
  }, [type, countryName, countryAltName, countryCode, cityName]);

  const coverImage =
    wikiSummary?.originalimage?.source ||
    wikiSummary?.thumbnail?.source ||
    (countryCode
      ? `https://flagcdn.com/w1280/${countryCode.toLowerCase()}.png`
      : 'https://images.unsplash.com/photo-1488085061387-422e29b40080?auto=format&fit=crop&w=1200&q=80');

  const currencies = countryMeta?.currencies
    ? Object.values(countryMeta.currencies)
        .map((c) => `${c.name}${c.symbol ? ` (${c.symbol})` : ''}`)
        .join(', ')
    : '-';

  const languages = countryMeta?.languages
    ? Object.values(countryMeta.languages).slice(0, 3).join(', ')
    : '-';

  return (
    <div>
      {/* Üst Geri Dönüş & Breadcrumb Barı */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '0.75rem',
          marginBottom: '1.1rem',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-outline" onClick={onBack}>
            ← Rehbere Dön
          </button>
          {type === 'city' && countryName && (
            <button
              type="button"
              className="btn btn-outline"
              onClick={() =>
                onSelectCountry({
                  countryName,
                  countryAltName,
                  countryCode,
                })
              }
            >
              {countryName} Sayfasına Git
            </button>
          )}
        </div>

        <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
          {countryCode && (
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => setIsCityModalOpen(true)}
            >
              {type === 'city' ? 'Başka Şehir Seç' : `${countryName} Şehirlerini Seç`}
            </button>
          )}
          <button type="button" className="btn" onClick={() => onNavigate('journals')}>
            Bu Rota İçin Günlük Yaz
          </button>
        </div>
      </div>

      {/* Büyük Fotoğraflı Kapak Alanı */}
      <section
        className="detail-hero"
        style={{ backgroundImage: `url("${coverImage}")` }}
      >
        <div className="detail-hero-content">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.65rem', flexWrap: 'wrap' }}>
            {countryCode && (
              <img
                src={`https://flagcdn.com/w80/${countryCode.toLowerCase()}.png`}
                alt={countryName}
                style={{ width: '34px', height: '23px', borderRadius: '4px', objectFit: 'cover' }}
              />
            )}
            <span
              style={{
                background: 'rgba(255,255,255,0.18)',
                backdropFilter: 'blur(8px)',
                padding: '0.25rem 0.75rem',
                borderRadius: '999px',
                fontSize: '0.78rem',
                fontWeight: 600,
              }}
            >
              {type === 'city' ? `${countryName} • Şehir Rehberi` : 'Ülke Rehberi'}
            </span>
            {weather && (
              <span
                style={{
                  background: 'rgba(255, 91, 36, 0.9)',
                  padding: '0.25rem 0.75rem',
                  borderRadius: '999px',
                  fontSize: '0.8rem',
                  fontWeight: 700,
                }}
              >
                {Math.round(weather.temperature)}°C •{' '}
                {WEATHER_LABELS[weather.weathercode] || 'Güncel Hava'}
              </span>
            )}
          </div>

          <h1 style={{ fontSize: 'clamp(1.9rem, 3.8vw, 3rem)', lineHeight: 1.1, marginBottom: '0.5rem' }}>
            {type === 'city' ? cityName : countryName}
          </h1>
          <p style={{ maxWidth: '720px', color: '#e2e8f0', fontSize: '0.98rem' }}>
            {loading
              ? 'Detaylı bilgiler ve fotoğraflar yükleniyor...'
              : wikiSummary?.extract ||
                `${type === 'city' ? cityName : countryName} hakkında genel gezi ve kültür bilgileri.`}
          </p>
        </div>
      </section>

      {/* İstatistik / Hızlı Bilgi Kartları */}
      {type === 'country' ? (
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-label">Başkent</div>
            <div className="stat-value">{countryMeta?.capital?.[0] || '-'}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Nüfus</div>
            <div className="stat-value">
              {countryMeta?.population ? countryMeta.population.toLocaleString('tr-TR') : '-'}
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Para Birimi</div>
            <div className="stat-value">{currencies}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Diller</div>
            <div className="stat-value">{languages}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Bölge</div>
            <div className="stat-value">
              {[countryMeta?.region, countryMeta?.subregion].filter(Boolean).join(' • ') || '-'}
            </div>
          </div>
        </div>
      ) : (
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-label">Ülke</div>
            <div className="stat-value">{countryName || cityGeo?.country || '-'}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Nüfus</div>
            <div className="stat-value">
              {cityGeo?.population ? cityGeo.population.toLocaleString('tr-TR') : 'Bilinmiyor'}
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Saat Dilimi</div>
            <div className="stat-value">{cityGeo?.timezone || '-'}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Anlık Hava</div>
            <div className="stat-value">
              {weather ? `${Math.round(weather.temperature)}°C (${weather.windspeed} km/s)` : '-'}
            </div>
          </div>
        </div>
      )}

      {/* Ülke Sayfasındaysa: Şehirlere Girip Gezilecek Yerleri Gör Bölümü */}
      {type === 'country' && featuredCities.length > 0 && (
        <div className="card">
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
              <h2 style={{ fontSize: '1.25rem' }}>{countryName} Şehirlerini Keşfet</h2>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                Gezilecek yerleri ve fotoğrafları görmek için bir şehre tıkla:
              </p>
            </div>
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => setIsCityModalOpen(true)}
            >
              Tüm Şehirler ({cityItems.length})
            </button>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.55rem' }}>
            {featuredCities.map((cName) => (
              <button
                key={cName}
                type="button"
                className="klook-chip"
                style={{ padding: '0.48rem 0.95rem', fontSize: '0.88rem' }}
                onClick={() => onSelectCity(cName)}
              >
                📍 {cName}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Fotoğraflı Gezilecek Yerler Grid'i */}
      <div style={{ marginTop: '1.5rem' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'baseline',
            flexWrap: 'wrap',
            gap: '0.5rem',
            marginBottom: '1rem',
          }}
        >
          <h2 style={{ fontSize: '1.35rem' }}>
            {type === 'city'
              ? `${cityName} — Gezilecek Yerler ve Önemli Noktalar`
              : `${countryName} — Öne Çıkan Tarihi ve Turistik Yerler`}
          </h2>
          {wikiSummary?.content_urls?.desktop?.page && (
            <a
              href={wikiSummary.content_urls.desktop.page}
              target="_blank"
              rel="noreferrer"
              style={{ color: 'var(--accent-primary)', fontSize: '0.88rem', fontWeight: 600, textDecoration: 'none' }}
            >
              Wikipedia'da Detaylı Oku ↗
            </a>
          )}
        </div>

        {loading ? (
          <div className="card">Gezilecek yerler ve fotoğraflar getiriliyor...</div>
        ) : attractions.length === 0 ? (
          <div className="card">
            Bu konum için fotoğraflı nokta bulunamadı. Yukarıdan başka bir şehir seçmeyi deneyebilirsin.
          </div>
        ) : (
          <div className="attraction-grid">
            {attractions.map((place) => (
              <article key={place.id} className="attraction-card">
                <img
                  src={place.image}
                  alt={place.title}
                  className="attraction-img"
                  loading="lazy"
                />
                <div className="attraction-body">
                  <h3 style={{ fontSize: '1.02rem' }}>{place.title}</h3>
                  <p
                    style={{
                      color: 'var(--text-secondary)',
                      fontSize: '0.88rem',
                      display: '-webkit-box',
                      WebkitLineClamp: 3,
                      WebkitBoxOrient: 'vertical',
                      overflow: 'hidden',
                    }}
                  >
                    {place.description}
                  </p>
                  {place.url && (
                    <a
                      href={place.url}
                      target="_blank"
                      rel="noreferrer"
                      style={{
                        marginTop: 'auto',
                        paddingTop: '0.5rem',
                        color: 'var(--accent-primary)',
                        fontSize: '0.85rem',
                        fontWeight: 600,
                        textDecoration: 'none',
                      }}
                    >
                      İncele →
                    </a>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      <LocationModal
        isOpen={isCityModalOpen}
        title={`${countryName} - Şehir Seç`}
        items={cityItems}
        onSelect={(item) => {
          setIsCityModalOpen(false);
          onSelectCity(item.label);
        }}
        onClose={() => setIsCityModalOpen(false)}
      />
    </div>
  );
}