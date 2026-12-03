import Icon3D from './Icon3D';

const POPULAR_COUNTRIES = [
  { countryName: 'İtalya', countryAltName: 'Italy', countryCode: 'IT' },
  { countryName: 'Japonya', countryAltName: 'Japan', countryCode: 'JP' },
  { countryName: 'İspanya', countryAltName: 'Spain', countryCode: 'ES' },
  { countryName: 'Türkiye', countryAltName: 'Turkey', countryCode: 'TR' },
  { countryName: 'İsviçre', countryAltName: 'Switzerland', countryCode: 'CH' },
];

export default function Hero({ user, onNavigate, onQuickCountry }) {
  return (
    <section className="hybrid-hero reveal-block">
      <div className="hero-editorial">
        <div>
          <div className="lugano-tags">
            <span className="lugano-tag accent">✦ Seyahat & Keşif Platformu</span>
            <span className="lugano-tag">250+ Ülke</span>
            <span className="lugano-tag">Fotoğraflı Şehir Rehberi</span>
          </div>

          <h1>
            Sıradaki Rotanı Keşfet, <span>Anılarını</span> Ölümsüzleştir.
          </h1>

          <p className="hero-lead">
            Ülke ve şehir sayfalarından gezilecek yerleri fotoğraflarıyla incele, seyahat
            günlüklerini paylaş ve kontrol listelerinle her yolculuğa eksiksiz hazırlan.
          </p>
        </div>

        <div className="klook-bar">
          <div className="klook-bar-top">
            <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
              <button className="btn" onClick={() => onNavigate('journals')}>
                Günlükleri Keşfet →
              </button>
              <button
                className="btn btn-outline"
                onClick={() => onNavigate(user ? 'plans' : 'auth')}
              >
                {user ? 'Seyahat Planlarım' : 'Hesap Oluştur'}
              </button>
            </div>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              Bir ülkeye tıkla ve detayları aç ↓
            </span>
          </div>

          <div className="klook-chips">
            <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginRight: '0.2rem' }}>
              Popüler:
            </span>
            {POPULAR_COUNTRIES.map((country) => (
              <button
                key={country.countryCode}
                type="button"
                className="klook-chip"
                onClick={() =>
                  onQuickCountry({
                    type: 'country',
                    ...country,
                    cityName: '',
                  })
                }
              >
                {country.countryName}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="hero-bento">
        <div className="hero-visual-card">
          <span
            style={{
              alignSelf: 'flex-start',
              background: 'rgba(15, 23, 42, 0.72)',
              backdropFilter: 'blur(8px)',
              border: '1px solid rgba(255,255,255,0.2)',
              padding: '0.28rem 0.7rem',
              borderRadius: '999px',
              fontSize: '0.75rem',
              color: '#fde047',
              marginBottom: 'auto',
            }}
          >
            ★ Öne Çıkan Rota • Avrupa Turu
          </span>
          <h3 style={{ fontSize: '1.2rem', marginBottom: '0.2rem' }}>
            Kendi Gezi Hikayeni Yayınla
          </h3>
          <p style={{ fontSize: '0.86rem', color: '#e2e8f0' }}>
            Ziyaret ettiğin şehirleri kaydet, diğer gezginlerin notlarına yorum yap.
          </p>
        </div>

        <div className="hero-bento-grid">
          <div className="bento-tile" onClick={() => onNavigate('journals')}>
            <Icon3D name="journal" size={34} />
            <div>
              <strong style={{ fontSize: '0.92rem', display: 'block' }}>Seyahat Günlükleri</strong>
              <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                Herkese açık veya özel notlar
              </span>
            </div>
          </div>

          <div className="bento-tile" onClick={() => onNavigate('plans')}>
            <Icon3D name="checklist" size={34} />
            <div>
              <strong style={{ fontSize: '0.92rem', display: 'block' }}>Rota & Checklist</strong>
              <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                Adım adım hazırlık listesi
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}