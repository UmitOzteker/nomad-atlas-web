import ScrollReveal from './ScrollReveal';
import { prefetchDestination } from '../utils/destinationService';

const QUICK_TRIO_ROUTES = [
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
    cityName: 'Marakeş',
    englishName: 'Marrakesh',
    countryName: 'Fas',
    countryAltName: 'Morocco',
    countryCode: 'MA',
    lat: 31.6295,
    lon: -7.9811,
    image:
      'https://images.unsplash.com/photo-1539020140153-e479b8c22e70?auto=format&fit=crop&w=900&q=80',
  },
];

export default function Hero({ user, onNavigate }) {
  return (
    <section className="epic-hero">
      <div className="epic-hero-inner">
        <div className="epic-hero-copy">
          <div className="epic-dash" />
          <h1 className="epic-hero-title">
            Keşfet.
            <br />
            Özgürleş.
            <br />
            Yola Çık.
          </h1>
          <p className="epic-hero-subtitle">
            Daha uzağa gitmek isteyen gezginler için canlı haritalar, yöresel mutfaklar ve gerçek
            seyahat günlükleri.
          </p>
          <div className="epic-hero-actions">
            <a href="#rehber-arama" className="epic-hero-btn">
              Rota Keşfet ↓
            </a>
            <button
              type="button"
              className="epic-hero-btn ghost"
              onClick={() => onNavigate(user ? 'journals' : 'auth')}
            >
              {user ? 'Günlüklerim' : 'Gezgin Girişi'}
            </button>
          </div>
        </div>
      </div>

      {/* Epic Travel alt kenar organik suluboya / fırça geçiş maskesi */}
      <svg
        className="epic-hero-brush"
        viewBox="0 0 1440 120"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path
          fill="#f6f5f0"
          d="M0,74 C60,64 115,98 185,84 C255,70 310,36 390,48 C470,60 520,94 600,82 C680,70 735,44 820,56 C905,68 960,96 1050,76 C1140,56 1210,34 1295,52 C1360,66 1405,78 1440,68 L1440,120 L0,120 Z"
        />
        <path
          fill="#f6f5f0"
          fillOpacity="0.55"
          d="M0,90 C90,54 170,104 265,78 C360,52 440,86 540,64 C640,42 740,88 855,66 C970,44 1065,92 1175,62 C1275,34 1365,76 1440,58 L1440,120 L0,120 Z"
        />
      </svg>
    </section>
  );
}

export function EpicEditorialSections({ onSelectDestination, onNavigate }) {
  const openTrioCity = (item) => {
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
    <div className="epic-wrap">
      {/* 1. MANİFESTO — "Daha Fazlasını Keşfet" */}
      <section className="epic-section">
        <ScrollReveal>
          <div className="epic-split-manifesto">
            <div>
              <div className="epic-dash" />
              <h2 className="epic-section-title">Daha Fazlasını Yaşa</h2>
              <p className="epic-body-copy">
                Seyahatin sadece gidilen kilometrelerden değil, biriktirilen deneyimlerden oluştuğuna
                inanıyoruz. NomadAtlas; her şehir için gerçek harita noktalarını, yerel lezzetleri,
                canlı hava durumunu ve gezgin notlarını tek bir sakin rehberde buluşturur.
              </p>
            </div>
            <img
              src="https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?auto=format&fit=crop&w=1300&q=85"
              alt="Dağ yolunda keşif"
              className="epic-feature-photo"
              loading="lazy"
            />
          </div>
        </ScrollReveal>
      </section>

      {/* 2. BÜYÜK ALINTI + 3'LÜ FOTOĞRAF ŞERİDİ */}
      <section className="epic-section" style={{ paddingTop: '1.5rem' }}>
        <ScrollReveal>
          <div className="epic-quote-grid">
            <img
              src="https://images.unsplash.com/photo-1519046904884-53103b34b206?auto=format&fit=crop&w=800&q=80"
              alt="Yerel kültür ve atmosfer"
              className="epic-vertical-photo"
              loading="lazy"
            />
            <div className="epic-quote-box">
              <span className="epic-quote-mark" aria-hidden="true">
                “
              </span>
              <p className="epic-quote-text">
                Bir şehri gerçekten tanımak; haritada pinleri görmek, sokak lezzetlerini tatmak ve
                oradan geçmiş gezginlerin notlarını okumakla başlar.
              </p>
              <div className="epic-quote-author">
                NomadAtlas Topluluğu
                <br />
                İstanbul, Türkiye
              </div>
              <span className="epic-quote-mark close" aria-hidden="true">
                ”
              </span>
            </div>
          </div>

          <div className="epic-trio-strip">
            {QUICK_TRIO_ROUTES.map((item) => {
              const payload = {
                type: 'city',
                isDistrict: false,
                ...item,
              };
              return (
                <div
                  key={item.cityName}
                  className="epic-trio-card"
                  onMouseEnter={() => prefetchDestination(payload)}
                  onClick={() => openTrioCity(item)}
                >
                  <img src={item.image} alt={item.cityName} loading="lazy" />
                  <div className="epic-trio-overlay">
                    <span>{item.countryName}</span>
                    <strong>{item.cityName} →</strong>
                  </div>
                </div>
              );
            })}
          </div>
        </ScrollReveal>
      </section>

      {/* 3. FARKLI BİR DENEYİM — GÜN 01 / 02 / 03 DAİRESEL ZAMAN ÇİZELGESİ */}
      <section className="epic-section">
        <ScrollReveal>
          <div className="epic-timeline-layout">
            <div>
              <div className="epic-dash" />
              <h2 className="epic-section-title">Biz Farklıyız</h2>
              <p className="epic-body-copy">
                Sıradan broşür listeleri yerine canlı verilerle çalışan bir gezi rehberi sunuyoruz.
                Hangi ülkenin hangi ilçesine gidersen git; simge noktalar haritada işaretlenir,
                yöresel yemekler öne çıkar ve 5 günlük hava durumu anlık hazırlanır.
              </p>
            </div>

            <div className="epic-steps-grid">
              <div className="epic-step-col">
                <span className="epic-step-kicker">GÜN</span>
                <div className="epic-step-num">01</div>
                <img
                  src="https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=500&q=80"
                  alt="Yerel lezzetler"
                  className="epic-step-circle-img"
                  loading="lazy"
                />
                <div className="epic-step-track">
                  <span className="epic-step-dot" />
                </div>
                <h3 className="epic-step-title">Yerel Gibi Tat</h3>
                <p className="epic-step-desc">
                  Her şehir ve bölge için doğrulanmış yöresel yemekleri ve geleneksel mutfak
                  kültürünü tek bakışta keşfet.
                </p>
              </div>

              <div className="epic-step-col">
                <span className="epic-step-kicker">GÜN</span>
                <div className="epic-step-num">02</div>
                <img
                  src="https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?auto=format&fit=crop&w=500&q=80"
                  alt="Harita ile keşif"
                  className="epic-step-circle-img"
                  loading="lazy"
                />
                <div className="epic-step-track">
                  <span className="epic-step-dot" />
                </div>
                <h3 className="epic-step-title">Özgürce Keşfet</h3>
                <p className="epic-step-desc">
                  Şehir merkezinden ilçelere kadar tüm simge yapıları interaktif harita pinleri
                  üzerinden takip et.
                </p>
              </div>

              <div className="epic-step-col">
                <span className="epic-step-kicker">GÜN</span>
                <div className="epic-step-num">03</div>
                <img
                  src="https://images.unsplash.com/photo-1507608616759-54f48f0af0ee?auto=format&fit=crop&w=500&q=80"
                  alt="Kuş bakışı rota"
                  className="epic-step-circle-img"
                  loading="lazy"
                />
                <div className="epic-step-track">
                  <span className="epic-step-dot" />
                </div>
                <h3 className="epic-step-title">Kuş Bakışı Planla</h3>
                <p className="epic-step-desc">
                  Uçuş süresi ve tahmini bütçeyi hesapla, seyahat planına ekle ve hazırlık
                  listeni adım adım tamamla.
                </p>
              </div>
            </div>
          </div>
        </ScrollReveal>
      </section>

      {/* 4. FOTOĞRAF KOLAJI + KEROUAC ALINTI KARTI */}
      <section className="epic-section" style={{ paddingTop: '1rem' }}>
        <ScrollReveal>
          <div className="epic-collage">
            <img
              src="https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=1200&q=85"
              alt="Gün batımı manzarası"
              className="epic-collage-left"
              loading="lazy"
            />
            <div className="epic-collage-right">
              <img
                src="https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=900&q=80"
                alt="Doğa ve keşif"
                className="epic-collage-top-img"
                loading="lazy"
              />
              <div className="epic-kerouac-card">
                <span className="mini-quote" aria-hidden="true">
                  “
                </span>
                <p>Arkamda hiçbir şey yok, önümde ise her şey.</p>
                <span>— Jack Kerouac</span>
              </div>
            </div>
          </div>
        </ScrollReveal>
      </section>

      {/* 5. NASIL ÇALIŞIR? — 01 / 02 / 03 MİNİMALİST İKON ADIMLARI */}
      <section className="epic-section">
        <ScrollReveal>
          <div className="epic-timeline-layout">
            <div>
              <div className="epic-dash" />
              <h2 className="epic-section-title">Nasıl Çalışır?</h2>
              <p className="epic-body-copy">
                Üç basit adımda hayalindeki rotayı hazırla. İster hafta sonu kaçamağı ister uzun bir
                yurt dışı seyahati olsun, tüm notların ve hazırlık maddelerin hesabında senkronize
                kalır.
              </p>
            </div>

            <div className="epic-steps-grid">
              <div
                className="epic-step-col"
                style={{ cursor: 'pointer' }}
                onClick={() => document.getElementById('rehber-arama')?.scrollIntoView({ behavior: 'smooth' })}
              >
                <div className="epic-step-num">01</div>
                <div className="epic-step-circle-icon">
                  <svg width="46" height="46" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4">
                    <path d="M9 18l-6 3V6l6-3 6 3 6-3v15l-6 3-6-3z" />
                    <path d="M9 3v15" />
                    <path d="M15 6v15" />
                  </svg>
                </div>
                <div className="epic-step-track">
                  <span className="epic-step-dot" />
                </div>
                <h3 className="epic-step-title">Rota Seç</h3>
                <p className="epic-step-desc">
                  250+ ülke arasından şehir veya ilçe seçerek harita, hava durumu ve yerel lezzetleri
                  incele.
                </p>
              </div>

              <div
                className="epic-step-col"
                style={{ cursor: 'pointer' }}
                onClick={() => onNavigate('plans')}
              >
                <div className="epic-step-num">02</div>
                <div className="epic-step-circle-icon">
                  <svg width="46" height="46" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4">
                    <rect x="4" y="3" width="16" height="18" rx="2" />
                    <path d="M8 8h8M8 12h8M8 16h5" />
                  </svg>
                </div>
                <div className="epic-step-track">
                  <span className="epic-step-dot" />
                </div>
                <h3 className="epic-step-title">Planını Oluştur</h3>
                <p className="epic-step-desc">
                  Tek tıkla rotanı seyahat planlarına aktar, tarihini belirle ve yapılacaklar
                  listeni yönet.
                </p>
              </div>

              <div
                className="epic-step-col"
                style={{ cursor: 'pointer' }}
                onClick={() => onNavigate('journals')}
              >
                <div className="epic-step-num">03</div>
                <div className="epic-step-circle-icon">
                  <svg width="46" height="46" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4">
                    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                    <path d="M8 9h8M8 13h5" />
                  </svg>
                </div>
                <div className="epic-step-track">
                  <span className="epic-step-dot" />
                </div>
                <h3 className="epic-step-title">Günlüğünü Paylaş</h3>
                <p className="epic-step-desc">
                  Gittiğin şehirler hakkında fotoğraflı gezi notları yayınla, diğer gezginlerle
                  yorumlaş.
                </p>
              </div>
            </div>
          </div>
        </ScrollReveal>
      </section>
    </div>
  );
}