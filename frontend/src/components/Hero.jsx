import { useState } from 'react';
import ScrollReveal from './ScrollReveal';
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

export default function Hero({ user, onNavigate }) {
  const [videoFailed, setVideoFailed] = useState(false);

  return (
    <section className="forest-hero">
      {/* Her zaman çalışan, rüzgârda salınan orman katmanı */}
      <div className="forest-canopy-layer" aria-hidden="true" />

      {/* İsteğe bağlı gerçek video: frontend/public/forest.mp4 eklersen otomatik oynar */}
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

      {/* Süzülen güneş ışığı ve yumuşak sis geçişi */}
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
      {/* 1. Organik formlu (kemer + daire) kutusuz rota galerisi */}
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

      {/* 2. Kutusuz, yalnızca ince çizgilerle ayrılmış 3 temel özellik */}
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
              <h3>Harita &amp; Simge Noktalar</h3>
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
              <h3>Kişisel Pasaport &amp; Plan</h3>
              <p>
                Beğendiğin şehri tek tıkla seyahat planına aktar, hazırlık listeni işaretle ve
                döndüğünde günlüğünü paylaş.
              </p>
            </div>
          </div>
        </ScrollReveal>
      </section>

      {/* 3. Okuma & gezi notu atmosferi */}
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
                Yukarıdaki ton seçiciden <strong>Kağıt</strong>, <strong>Alacakaranlık</strong> veya{' '}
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