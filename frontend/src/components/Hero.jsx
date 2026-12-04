import { useState, useMemo, useEffect } from 'react';
import ScrollReveal from './ScrollReveal';
import api from '../api';
import { prefetchDestination } from '../utils/destinationService';
import {
  HOME_CITIES,
  FLIGHT_ORIGIN,
  shuffle,
  toDestination,
  fetchWikiCards,
} from '../data/homeCities';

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

// Rastgele rotalarda sık çıkan diğer havayolları (yalnızca isim)
const AIRLINE_NAMES = {
  W6: 'Wizz Air', FR: 'Ryanair', U2: 'easyJet', VY: 'Vueling', LH: 'Lufthansa',
  AF: 'Air France', KL: 'KLM', BA: 'British Airways', IB: 'Iberia', AZ: 'ITA Airways',
  TP: 'TAP Air Portugal', LX: 'Swiss', OS: 'Austrian', LO: 'LOT', A3: 'Aegean',
  J2: 'AZAL', A9: 'Georgian Airways', JA: 'Air Montenegro', QR: 'Qatar Airways',
  EK: 'Emirates', EY: 'Etihad', KE: 'Korean Air', JL: 'Japan Airlines', NH: 'ANA',
  KC: 'Air Astana', HY: 'Uzbekistan Airways', MS: 'EgyptAir', SV: 'Saudia',
  GQ: 'Sky Express', '4U': 'Eurowings', EW: 'Eurowings', DY: 'Norwegian', SK: 'SAS',
};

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
  // Her sayfa açılışında havuzdan yeni bir seçim yapılır.
  const [picks] = useState(() => {
    const withDish = shuffle(HOME_CITIES.filter((c) => c.dish));
    const intl = shuffle(HOME_CITIES.filter((c) => c.iata && c.category === 'international'));
    const dom = shuffle(HOME_CITIES.filter((c) => c.iata && c.category === 'domestic'));
    return {
      dishes: withDish.slice(0, 4),
      gallery: shuffle(HOME_CITIES).slice(0, 3),
      // Fiyatı çıkmayan rotalar elenir; o yüzden gösterilecekten fazla aday sorulur.
      flightCandidates: [...intl.slice(0, 5), ...dom.slice(0, 3)].map((city) => {
        const depOffset = 14 + Math.floor(Math.random() * 31);
        return { city, depOffset, retOffset: depOffset + 3 + Math.floor(Math.random() * 4) };
      }),
    };
  });

  // Wikipedia'dan yemek ve şehir görselleri / kısa açıklamalar
  const [wiki, setWiki] = useState({});
  useEffect(() => {
    let cancelled = false;
    Promise.all([
      fetchWikiCards(picks.dishes.map((c) => c.dish.wikiTitle), 500),
      fetchWikiCards(picks.gallery.map((c) => c.cityName), 900),
    ])
      .then(([dishCards, cityCards]) => {
        if (!cancelled) setWiki({ ...dishCards, ...cityCards });
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [picks]);

  const [dealFilter, setDealFilter] = useState('all');

  // Aday rota anahtarı -> { status: 'ok' | 'none', price, airline, departureAt, returnAt, transfers, bookingUrl }
  const [livePrices, setLivePrices] = useState({});

  useEffect(() => {
    let cancelled = false;
    picks.flightCandidates.forEach(({ city, depOffset, retOffset }) => {
      api
        .get('/flights/cheapest', {
          params: {
            origin: FLIGHT_ORIGIN.code,
            destination: city.iata,
            departureMonth: getOffsetDate(depOffset).slice(0, 7),
            returnMonth: getOffsetDate(retOffset).slice(0, 7),
          },
        })
        .then((res) => {
          if (cancelled) return;
          // Önbellekteki eski kayıtlar geçmiş/çok yakın tarihli olabilir; en erken yarın kalkanlar
          const departsAt = Date.parse(res.data?.departureAt || '');
          const usable = res.status === 200 && departsAt > Date.now() + 24 * 60 * 60 * 1000;
          setLivePrices((prev) => ({
            ...prev,
            [city.iata]: usable ? { status: 'ok', ...res.data } : { status: 'none' },
          }));
        })
        .catch(() => {
          if (!cancelled) setLivePrices((prev) => ({ ...prev, [city.iata]: { status: 'none' } }));
        });
    });
    return () => {
      cancelled = true;
    };
  }, [picks]);

  // Tüm adaylar cevaplanınca fiyatı bulunanlardan en fazla 4 kart gösterilir
  // (varsa en az bir yurt içi). Hiçbirinde fiyat yoksa ilk 4 aday Google Flights bağlantısıyla kalır.
  const deals = useMemo(() => {
    const all = picks.flightCandidates;
    const settled = all.every((d) => livePrices[d.city.iata]);
    if (!settled) return all.slice(0, 4);
    const priced = all.filter((d) => livePrices[d.city.iata]?.status === 'ok');
    if (!priced.length) return all.slice(0, 4);
    const pricedDom = priced.filter((d) => d.city.category === 'domestic');
    const pricedIntl = priced.filter((d) => d.city.category !== 'domestic');
    const domCount = Math.min(pricedDom.length, Math.max(1, 4 - pricedIntl.length));
    return [...pricedIntl.slice(0, 4 - domCount), ...pricedDom.slice(0, domCount)];
  }, [picks, livePrices]);

  const visibleDeals = useMemo(
    () => (dealFilter === 'all' ? deals : deals.filter((d) => d.city.category === dealFilter)),
    [deals, dealFilter]
  );

  const openRoute = (city) => {
    onSelectDestination?.(toDestination(city));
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
            {picks.dishes.map((city) => {
              const card = wiki[city.dish.wikiTitle];
              return (
                <article
                  key={city.cityName}
                  className="berry-home-dish"
                  onMouseEnter={() => prefetchDestination(toDestination(city))}
                  onClick={() => openRoute(city)}
                >
                  <div className="berry-home-dish-plate">
                    {card?.image && <img src={card.image} alt={city.dish.name} loading="lazy" />}
                  </div>
                  <span className="berry-home-dish-city">
                    🍽️ {city.cityName}, {city.countryName}
                  </span>
                  <h3>{city.dish.name}</h3>
                  <p>{card ? card.extract || `${city.cityName} mutfağının sevilen lezzeti.` : '…'}</p>
                  <span className="berry-home-dish-cta">{city.cityName} mutfağını gör →</span>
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
              const { city } = deal;
              const destination = toDestination(city);
              const depDate = getOffsetDate(deal.depOffset);
              const retDate = getOffsetDate(deal.retOffset);
              const livePrice = livePrices[city.iata];
              // Fiyatı bulunan uçuşun Aviasales'teki arama sayfası (o bilet işaretli açılır)
              const hasLive = livePrice?.status === 'ok';
              const ticketUrl = hasLive ? livePrice.bookingUrl : '';
              // Fiyat bulunduysa kartta o biletin havayolu ve tarihleri gösterilir
              const airline = (hasLive && AIRLINES[livePrice.airline]) || {
                name: hasLive && AIRLINE_NAMES[livePrice.airline]
                  ? AIRLINE_NAMES[livePrice.airline]
                  : hasLive && livePrice.airline
                    ? `Havayolu ${livePrice.airline}`
                    : 'Uçuş',
                code: hasLive && livePrice.airline ? livePrice.airline : '✈',
                color: 'var(--text-muted)',
              };
              const shownDep = hasLive && livePrice.departureAt ? livePrice.departureAt.slice(0, 10) : depDate;
              const shownRet = hasLive && livePrice.returnAt ? livePrice.returnAt.slice(0, 10) : retDate;
              const liveFlightUrl =
                `https://www.google.com/travel/flights?hl=tr&curr=TRY&q=` +
                encodeURIComponent(
                  `Flights from ${FLIGHT_ORIGIN.englishName} to ${city.englishName} on ${depDate} through ${retDate}`
                );

              return (
                <article
                  key={city.iata}
                  className="berry-deal-card"
                  onMouseEnter={() => prefetchDestination(destination)}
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
                      {city.category === 'domestic' ? 'Yurt İçi' : 'Yurt Dışı'}
                    </span>
                  </div>

                  <div className="berry-deal-route-row">
                    <div>
                      <div className="berry-deal-route-codes">
                        <span>{(hasLive && livePrice.originAirport) || FLIGHT_ORIGIN.code}</span>
                        <span className="berry-deal-route-line">── ✈ ──</span>
                        <span>{(hasLive && livePrice.destinationAirport) || city.iata}</span>
                      </div>
                      <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                        {city.cityName}, {city.countryName} ·{' '}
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

                  <p className="berry-deal-desc">{city.blurb}</p>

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
                      onClick={() => openRoute(city)}
                    >
                      {city.cityName} Rehberi →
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
            {picks.gallery.map((item) => {
              const image = wiki[item.cityName]?.image;
              return (
                <div
                  key={item.cityName}
                  className="berry-arch-card"
                  onMouseEnter={() => prefetchDestination(toDestination(item))}
                  onClick={() => openRoute(item)}
                >
                  <div className="berry-arch-media">
                    {image && <img src={image} alt={item.cityName} loading="lazy" />}
                  </div>
                  <div className="berry-arch-meta">
                    <strong>{item.cityName}</strong>
                    <span>{item.countryName} →</span>
                  </div>
                  {item.blurb && (
                    <p
                      style={{
                        margin: '0.35rem 0 0',
                        fontSize: '0.86rem',
                        lineHeight: 1.5,
                        color: 'var(--text-muted)',
                      }}
                    >
                      {item.blurb}
                    </p>
                  )}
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