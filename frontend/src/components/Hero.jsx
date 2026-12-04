import { useState, useMemo, useEffect } from 'react';
import ScrollReveal from './ScrollReveal';
import api from '../api';
import { prefetchDestination } from '../utils/destinationService';

const ORGANIC_ROUTES = [
  {
    cityName: 'İstanbul',
    englishName: 'Istanbul',
    countryName: 'Türkiye',
    countryAltName: 'Turkey',
    countryCode: 'TR',
    stateCode: '34',
    lat: 41.0082,
    lon: 28.9784,
    image:
      'https://images.unsplash.com/photo-1524231757912-21f4fe3a7200?auto=format&fit=crop&w=900&q=80',
  },
  {
    cityName: 'Roma',
    englishName: 'Rome',
    countryName: 'İtalya',
    countryAltName: 'Italy',
    countryCode: 'IT',
    lat: 41.9028,
    lon: 12.4964,
    image:
      'https://images.unsplash.com/photo-1552832230-c0197dd311b5?auto=format&fit=crop&w=900&q=80',
  },
  {
    cityName: 'Zürih',
    englishName: 'Zurich',
    countryName: 'İsviçre',
    countryAltName: 'Switzerland',
    countryCode: 'CH',
    lat: 47.3769,
    lon: 8.5417,
    image:
      'https://images.unsplash.com/photo-1515488764276-beab7607c1e6?auto=format&fit=crop&w=900&q=80',
  },
];

const CULINARY_SHOWCASE_CITIES = [
  {
    cityName: 'Gaziantep',
    englishName: 'Gaziantep',
    countryName: 'Türkiye',
    countryAltName: 'Turkey',
    countryCode: 'TR',
    stateCode: '27',
    lat: 37.0662,
    lon: 37.3833,
    fallbackDish: {
      name: 'Gaziantep Baklavası',
      description:
        'İncecik el açması yufka, boz Antep fıstığı ve sade yağla hazırlanan coğrafi işaretli lezzet.',
      image:
        'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=640&q=80',
    },
  },
  {
    cityName: 'Roma',
    englishName: 'Rome',
    countryName: 'İtalya',
    countryAltName: 'Italy',
    countryCode: 'IT',
    lat: 41.9028,
    lon: 12.4964,
    fallbackDish: {
      name: 'Cacio e Pepe & İtalyan Mutfağı',
      description:
        'Pecorino peyniri, taze çekilmiş karabiber ve el yapımı makarnayla Roma sofralarının klasiği.',
      image:
        'https://images.unsplash.com/photo-1473093295043-cdd812d0e601?auto=format&fit=crop&w=640&q=80',
    },
  },
  {
    cityName: 'Paris',
    englishName: 'Paris',
    countryName: 'Fransa',
    countryAltName: 'France',
    countryCode: 'FR',
    lat: 48.8566,
    lon: 2.3522,
    fallbackDish: {
      name: 'Kruvasan & Fransız Pastanesi',
      description:
        'Tereyağlı kat kat hamuruyla Paris sabahlarının vazgeçilmez fırın geleneği.',
      image:
        'https://images.unsplash.com/photo-1555507036-ab1f4038808a?auto=format&fit=crop&w=640&q=80',
    },
  },
  {
    cityName: 'Tokyo',
    englishName: 'Tokyo',
    countryName: 'Japonya',
    countryAltName: 'Japan',
    countryCode: 'JP',
    lat: 35.6762,
    lon: 139.6503,
    fallbackDish: {
      name: 'Tokyo Ramen & Sokak Lezzetleri',
      description:
        'Saatlerce ağır ateşte pişen aromatik et suyu ve taze eriştelerle Japon mutfağının kalbi.',
      image:
        'https://images.unsplash.com/photo-1557872943-16a5ac26437e?auto=format&fit=crop&w=640&q=80',
    },
  },
];

const getOffsetDate = (daysFromNow) => {
  const d = new Date();
  d.setDate(d.getDate() + daysFromNow);
  return d.toISOString().slice(0, 10);
};

const formatTrShortDate = (isoDate) => {
  try {
    return new Date(`${isoDate}T00:00:00`).toLocaleDateString('tr-TR', {
      day: 'numeric',
      month: 'short',
    });
  } catch {
    return isoDate;
  }
};

const formatTry = (amount) =>
  new Intl.NumberFormat('tr-TR', {
    style: 'currency',
    currency: 'TRY',
    maximumFractionDigits: 0,
  }).format(amount);

// Bilinen havayolu kodları; listede olmayan kod kartta olduğu gibi gösterilir.
const AIRLINES = {
  PC: { name: 'Pegasus', code: 'PC', color: '#b4741e' },
  TK: { name: 'Türk Hava Yolları', code: 'TK', color: '#9c2c2c' },
  VF: { name: 'AJet', code: 'VF', color: '#25527a' },
  XQ: { name: 'SunExpress', code: 'XQ', color: '#2d5c48' },
};

const FLIGHT_ROUTES = [
  {
    id: 'pegasus-roma',
    category: 'international',
    airline: 'Pegasus',
    airlineCode: 'PC',
    airlineColor: '#b4741e',
    originCode: 'SAW',
    originEn: 'Istanbul',
    destCode: 'FCO',
    departOffset: 24,
    returnOffset: 28,
    description:
      'Kolezyum, Vatikan ve trattoria’lar; kısa bir Avrupa kaçamağı için ideal.',
    destination: {
      type: 'city',
      isDistrict: false,
      cityName: 'Roma',
      englishName: 'Rome',
      countryName: 'İtalya',
      countryAltName: 'Italy',
      countryCode: 'IT',
      lat: 41.9028,
      lon: 12.4964,
    },
  },
  {
    id: 'thy-paris',
    category: 'international',
    airline: 'Türk Hava Yolları',
    airlineCode: 'TK',
    airlineColor: '#9c2c2c',
    originCode: 'IST',
    originEn: 'Istanbul',
    destCode: 'CDG',
    departOffset: 32,
    returnOffset: 36,
    description:
      'Müzeler, Seine kıyısı ve kafeler; her mevsim gidilecek bir klasik.',
    destination: {
      type: 'city',
      isDistrict: false,
      cityName: 'Paris',
      englishName: 'Paris',
      countryName: 'Fransa',
      countryAltName: 'France',
      countryCode: 'FR',
      lat: 48.8566,
      lon: 2.3522,
    },
  },
  {
    id: 'ajet-gaziantep',
    category: 'domestic',
    airline: 'AJet',
    airlineCode: 'VF',
    airlineColor: '#25527a',
    originCode: 'SAW',
    originEn: 'Istanbul',
    destCode: 'GZT',
    departOffset: 16,
    returnOffset: 19,
    description:
      'Baklava, beyran ve katmer; kısa bir gastronomi kaçamağı.',
    destination: {
      type: 'city',
      isDistrict: false,
      cityName: 'Gaziantep',
      englishName: 'Gaziantep',
      countryName: 'Türkiye',
      countryAltName: 'Turkey',
      countryCode: 'TR',
      stateCode: '27',
      lat: 37.0662,
      lon: 37.3833,
    },
  },
  {
    id: 'sunexpress-zurih',
    category: 'international',
    airline: 'SunExpress',
    airlineCode: 'XQ',
    airlineColor: '#2d5c48',
    originCode: 'ADB',
    originEn: 'Izmir',
    destCode: 'ZRH',
    departOffset: 38,
    returnOffset: 42,
    description:
      'Göl kıyısı, eski şehir ve Alplere açılan kapı.',
    destination: {
      type: 'city',
      isDistrict: false,
      cityName: 'Zürih',
      englishName: 'Zurich',
      countryName: 'İsviçre',
      countryAltName: 'Switzerland',
      countryCode: 'CH',
      lat: 47.3769,
      lon: 8.5417,
    },
  },
];

export default function Hero({ user, onNavigate }) {
  const [videoFailed, setVideoFailed] = useState(false);

  return (
    <section className="forest-hero">
      <div className="forest-canopy-layer" aria-hidden="true" />

      {!videoFailed && (
        <video
          className="forest-video-layer"
          autoPlay
          loop
          muted
          playsInline
          onError={() => setVideoFailed(true)}
        >
          <source src="/forest.mp4" type="video/mp4" />
        </video>
      )}

      <div className="forest-sunbeams" aria-hidden="true" />
      <div className="forest-mist" aria-hidden="true" />

      <div className="forest-hero-content">
        <span className="forest-eyebrow">
          <span>✦</span> NomadAtlas — Sakin bir keşif ve seyahat günlüğü
        </span>

        <h1 className="forest-hero-title">
          Dünyayı daha <em>sakin</em> ve yakından keşfet.
        </h1>

        <p className="forest-hero-sub">
          Karmaşık acente reklamları yok. Yalnızca haritalar, doğrulanmış yöresel lezzetler, canlı
          hava durumu ve gerçek gezginlerin şehir notları.
        </p>

        <div className="forest-hero-actions">
          <a href="#rehber-arama" className="forest-btn-primary">
            Bir Rota Seç ↓
          </a>
          <button
            type="button"
            className="forest-btn-glass"
            onClick={() => onNavigate(user ? 'journals' : 'auth')}
          >
            {user ? 'Gezi Günlüklerim' : 'Gezgin Girişi'}
          </button>
        </div>
      </div>
    </section>
  );
}

export function EpicEditorialSections({ onSelectDestination, onNavigate }) {
  const homeDishes = useMemo(
    () =>
      CULINARY_SHOWCASE_CITIES.map((city) => ({
        city,
        name: city.fallbackDish.name,
        description: city.fallbackDish.description,
        image: city.fallbackDish.image,
        tag: `${city.cityName} Mutfağı`,
      })),
    []
  );

  const [dealFilter, setDealFilter] = useState('all');

  const visibleDeals = useMemo(() => {
    if (dealFilter === 'all') return FLIGHT_ROUTES;
    return FLIGHT_ROUTES.filter((d) => d.category === dealFilter);
  }, [dealFilter]);

  // Kart id'si -> { status: 'ok' | 'none', price, airline, departureAt, bookingUrl }
  // Anahtar yoksa / servis hata verirse kart eski "Google Flights" görünümünde kalır.
  const [livePrices, setLivePrices] = useState({});

  useEffect(() => {
    let cancelled = false;
    FLIGHT_ROUTES.forEach((deal) => {
      api
        .get('/flights/cheapest', {
          params: {
            origin: deal.originCode,
            destination: deal.destCode,
            departureMonth: getOffsetDate(deal.departOffset).slice(0, 7),
            returnMonth: getOffsetDate(deal.returnOffset).slice(0, 7),
          },
        })
        .then((res) => {
          if (cancelled) return;
          setLivePrices((prev) => ({
            ...prev,
            [deal.id]: res.status === 200 ? { status: 'ok', ...res.data } : { status: 'none' },
          }));
        })
        .catch(() => {
          if (!cancelled) setLivePrices((prev) => ({ ...prev, [deal.id]: { status: 'none' } }));
        });
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const openRoute = (item) => {
    if (!onSelectDestination) return;
    onSelectDestination({
      type: 'city',
      isDistrict: false,
      countryName: item.countryName,
      countryAltName: item.countryAltName,
      countryCode: item.countryCode,
      stateCode: item.stateCode || null,
      cityName: item.cityName,
      englishName: item.englishName,
      lat: item.lat,
      lon: item.lon,
    });
  };

  return (
    <div className="berry-wrap">
      {/* 1. DÜNYADAN TADILMASI GEREKENLER */}
      <section className="berry-chapter">
        <ScrollReveal>
          <div className="berry-chapter-head">
            <span className="berry-kicker">Gastronomi Vitrini</span>
            <h2 className="berry-chapter-title">
              Yola çıkmadan önce tadılacak lezzetleri keşfet.
            </h2>
            <p className="berry-chapter-copy">
              Her şehrin öne çıkan yöresel yemeğini doğrudan anasayfadan gör; beğendiğin lezzete
              tıklayarak o şehrin tüm mutfağını, haritasını ve rehberini aç.
            </p>
          </div>

          <div className="berry-home-food-grid">
            {homeDishes.map((dish) => {
              const payload = {
                type: 'city',
                isDistrict: false,
                countryName: dish.city.countryName,
                countryAltName: dish.city.countryAltName,
                countryCode: dish.city.countryCode,
                stateCode: dish.city.stateCode || null,
                cityName: dish.city.cityName,
                englishName: dish.city.englishName,
                lat: dish.city.lat,
                lon: dish.city.lon,
              };

              return (
                <article
                  key={dish.city.cityName}
                  className="berry-home-dish"
                  onMouseEnter={() => prefetchDestination(payload)}
                  onClick={() => openRoute(dish.city)}
                >
                  <div className="berry-home-dish-plate">
                    <img src={dish.image} alt={dish.name} loading="lazy" />
                  </div>
                  <span className="berry-home-dish-city">
                    🍽️ {dish.city.cityName}, {dish.city.countryName}
                  </span>
                  <h3>{dish.name}</h3>
                  <p>{dish.description}</p>
                  <span className="berry-home-dish-cta">
                    {dish.city.cityName} mutfağını gör →
                  </span>
                </article>
              );
            })}
          </div>
        </ScrollReveal>
      </section>

      {/* 2. POPÜLER ROTALAR & GÜNCEL UÇUŞ FİYATLARI */}
      <section className="berry-chapter">
        <ScrollReveal>
          <div className="berry-deals-header">
            <div className="berry-chapter-head" style={{ marginBottom: 0 }}>
              <span className="berry-kicker">Uçuş Fiyatları</span>
              <h2 className="berry-chapter-title">Popüler rotalarda en uygun biletler.</h2>
              <p className="berry-chapter-copy">
                Gidiş-dönüş en düşük fiyatı gör, tek tıkla bilete git.
              </p>
            </div>

            <div className="berry-segmented" role="tablist" aria-label="Rota filtresi">
              <button
                type="button"
                className={`berry-seg-btn ${dealFilter === 'all' ? 'active' : ''}`}
                onClick={() => setDealFilter('all')}
              >
                Tümü
              </button>
              <button
                type="button"
                className={`berry-seg-btn ${dealFilter === 'international' ? 'active' : ''}`}
                onClick={() => setDealFilter('international')}
              >
                Yurt Dışı
              </button>
              <button
                type="button"
                className={`berry-seg-btn ${dealFilter === 'domestic' ? 'active' : ''}`}
                onClick={() => setDealFilter('domestic')}
              >
                Yurt İçi
              </button>
            </div>
          </div>

          <div className="berry-deals-grid">
            {visibleDeals.map((deal) => {
              const depDate = getOffsetDate(deal.departOffset);
              const retDate = getOffsetDate(deal.returnOffset);
              const livePrice = livePrices[deal.id];
              // Fiyatı bulunan uçuşun Aviasales'teki arama sayfası (o bilet işaretli açılır)
              const hasLive = livePrice?.status === 'ok';
              const ticketUrl = hasLive ? livePrice.bookingUrl : '';
              // Fiyat bulunduysa kartta o biletin havayolu ve tarihleri gösterilir
              const airline = (hasLive && AIRLINES[livePrice.airline]) || {
                name: hasLive && livePrice.airline ? livePrice.airline : deal.airline,
                code: hasLive && livePrice.airline ? livePrice.airline : deal.airlineCode,
                color: hasLive ? 'var(--text-muted)' : deal.airlineColor,
              };
              const shownDep = hasLive && livePrice.departureAt ? livePrice.departureAt.slice(0, 10) : depDate;
              const shownRet = hasLive && livePrice.returnAt ? livePrice.returnAt.slice(0, 10) : retDate;
              const liveFlightUrl =
                `https://www.google.com/travel/flights?hl=tr&curr=TRY&q=` +
                encodeURIComponent(
                  `Flights from ${deal.originEn} to ${deal.destination.englishName} on ${depDate} through ${retDate}`
                );

              return (
                <article
                  key={deal.id}
                  className="berry-deal-card"
                  onMouseEnter={() => prefetchDestination(deal.destination)}
                >
                  <div className="berry-deal-top">
                    <span className="berry-deal-airline">
                      <span
                        className="berry-airline-dot"
                        style={{ backgroundColor: airline.color }}
                      >
                        {airline.code}
                      </span>
                      {airline.name}
                    </span>
                    <span className="berry-deal-badge">
                      {deal.category === 'domestic' ? 'Yurt İçi' : 'Yurt Dışı'}
                    </span>
                  </div>

                  <div className="berry-deal-route-row">
                    <div>
                      <div className="berry-deal-route-codes">
                        <span>{deal.originCode}</span>
                        <span className="berry-deal-route-line">── ✈ ──</span>
                        <span>{deal.destCode}</span>
                      </div>
                      <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                        {deal.destination.cityName}, {deal.destination.countryName} ·{' '}
                        {formatTrShortDate(shownDep)} – {formatTrShortDate(shownRet)}
                      </span>
                    </div>

                    <div className="berry-deal-price-wrap">
                      {hasLive ? (
                        <>
                          <span style={{ display: 'block', fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                            gidiş-dönüş
                          </span>
                          <a
                            className="berry-deal-new-price"
                            href={ticketUrl || liveFlightUrl}
                            target="_blank"
                            rel="noreferrer"
                            style={{ textDecoration: 'none' }}
                            title="Bu bileti Aviasales'te aç"
                          >
                            {formatTry(livePrice.price)}
                          </a>
                          <span style={{ display: 'block', fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                            {livePrice.transfers > 0 ? `${livePrice.transfers} aktarma` : 'aktarmasız'}
                          </span>
                        </>
                      ) : (
                        <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                          {livePrice ? 'Fiyat bulunamadı' : 'Fiyat aranıyor…'}
                        </span>
                      )}
                    </div>
                  </div>

                  <p className="berry-deal-desc">{deal.description}</p>

                  <div className="berry-deal-actions">
                    <a
                      href={ticketUrl || liveFlightUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="btn"
                      style={{ textDecoration: 'none', padding: '0.58rem 1.2rem', fontSize: '0.84rem' }}
                    >
                      {ticketUrl ? 'Bileti Gör ↗' : 'Fiyatlara Bak ↗'}
                    </a>
                    <button
                      type="button"
                      className="btn btn-outline"
                      style={{ padding: '0.58rem 1.05rem', fontSize: '0.84rem' }}
                      onClick={() => onSelectDestination?.(deal.destination)}
                    >
                      {deal.destination.cityName} Rehberi →
                    </button>
                  </div>
                </article>
              );
            })}
          </div>

          <p className="berry-deals-footnote">
            * Fiyatlar Aviasales’te son 48 saatte bulunan en düşük fiyatlardır; anlık fiyat
            değişebilir.
          </p>
        </ScrollReveal>
      </section>

      {/* 3. Organik formlu (kemer + daire) rota galerisi */}
      <section className="berry-chapter">
        <ScrollReveal>
          <div className="berry-chapter-head">
            <span className="berry-kicker">Seçilmiş Rotalar</span>
            <h2 className="berry-chapter-title">
              Gideceğin her şehir için tek bir sakin sayfa.
            </h2>
            <p className="berry-chapter-copy">
              Ülke, şehir veya ilçe fark etmeksizin; simge yapılar haritada pinlenir, yöresel
              yemekler doğrulanarak öne çıkar ve 5 günlük hava durumu anında hazırlanır.
            </p>
          </div>

          <div className="berry-organic-gallery">
            {ORGANIC_ROUTES.map((item) => {
              const payload = { type: 'city', isDistrict: false, ...item };
              return (
                <div
                  key={item.cityName}
                  className="berry-arch-card"
                  onMouseEnter={() => prefetchDestination(payload)}
                  onClick={() => openRoute(item)}
                >
                  <div className="berry-arch-media">
                    <img src={item.image} alt={item.cityName} loading="lazy" />
                  </div>
                  <div className="berry-arch-meta">
                    <strong>{item.cityName}</strong>
                    <span>{item.countryName} →</span>
                  </div>
                </div>
              );
            })}
          </div>
        </ScrollReveal>
      </section>

      {/* 4. Kutusuz 3 temel özellik */}
      <section className="berry-chapter">
        <ScrollReveal>
          <div className="berry-chapter-head">
            <span className="berry-kicker">Nasıl Çalışır</span>
            <h2 className="berry-chapter-title">
              Seninle yolculuk arasına giren hiçbir gürültü yok.
            </h2>
          </div>

          <div className="berry-notes-row">
            <div className="berry-note-item">
              <h3>Harita & Simge Noktalar</h3>
              <p>
                Şehir merkezinden ilçelere kadar gezilecek tüm yapıları numaralı harita pinleriyle
                gör, tek tıkla detaylarına ulaş.
              </p>
            </div>
            <div className="berry-note-item">
              <h3>Yöresel Mutfak Vitrini</h3>
              <p>
                Her bölge için doğrulanmış geleneksel yemekler, tatlılar ve sokak lezzetleri
                otomatik olarak derlenir.
              </p>
            </div>
            <div className="berry-note-item">
              <h3>Kişisel Pasaport & Plan</h3>
              <p>
                Beğendiğin şehri tek tıkla seyahat planına aktar, hazırlık listeni işaretle ve
                döndüğünde günlüğünü paylaş.
              </p>
            </div>
          </div>
        </ScrollReveal>
      </section>

      {/* 5. Okuma & gezi notu atmosferi */}
      <section className="berry-chapter">
        <ScrollReveal>
          <div className="berry-ambient-strip">
            <img
              src="https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=1100&q=80"
              alt="Göl ve dağ manzarası"
              className="berry-ambient-img"
              loading="lazy"
            />
            <div>
              <span className="berry-kicker">Gezgin Defteri</span>
              <blockquote className="berry-quote">
                “İyi bir yolculuk yalnızca gidilen yerle değil, yolda tuttuğun notlarla kalıcı
                olur.”
              </blockquote>
              <p className="berry-chapter-copy" style={{ marginBottom: '1.5rem' }}>
                Yukarıdaki ton seçiciden <strong>Kağıt</strong>, <strong>Loş</strong> veya{' '}
                <strong>Mürekkep</strong> görünümüne geçerek günün saatine uygun sakin bir okuma
                ekranı seçebilirsin.
              </p>
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => onNavigate('journals')}
              >
                Topluluk Günlüklerini Oku →
              </button>
            </div>
          </div>
        </ScrollReveal>
      </section>
    </div>
  );
}