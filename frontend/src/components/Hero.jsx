import Icon3D from './Icon3D';

export default function Hero({ user, onNavigate }) {
  const popularDestinations = ['İtalya', 'Japonya', 'İspanya', 'Türkiye', 'İsviçre'];

  return (
    <section className="hybrid-hero reveal-block">
      {/* Sol Kolon: Lugano Living Lab Editoryal Grid + Klook Hızlı Aksiyon Barı */}
      <div className="hero-editorial">
        <div>
          <div className="lugano-tags">
            <span className="lugano-tag accent">✦ Seyahat & Keşif Platformu</span>
            <span className="lugano-tag">250+ Ülke</span>
            <span className="lugano-tag">Topluluk Günlükleri</span>
          </div>

          <h1>
            Sıradaki Rotanı Keşfet, <span>Anılarını</span> Ölümsüzleştir.
          </h1>

          <p className="hero-lead">
            Ülke ve şehir rehberiyle rotanı saniyeler içinde araştır, seyahat günlüklerini
            fotoğraflarla paylaş ve kişisel kontrol listelerinle her yolculuğa eksiksiz hazırlan.
          </p>
        </div>

        {/* Klook Tarzı Hızlı Rota & İşlem Çubuğu */}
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
            <span style={{ fontSize: '0.8rem', color: '#94a3b8' }}>
              Aşağıdan ülke/şehir seçerek başla ↓
            </span>
          </div>

          <div className="klook-chips">
            <span style={{ fontSize: '0.78rem', color: '#64748b', marginRight: '0.2rem' }}>
              Popüler:
            </span>
            {popularDestinations.map((place) => (
              <button
                key={place}
                type="button"
                className="klook-chip"
                onClick={() => onNavigate('journals')}
              >
                {place}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Sağ Kolon: Klook Görsel Kart + Lugano Bento Kartları + 3D İkonlar */}
      <div className="hero-bento">
        <div className="hero-visual-card">
          <span
            style={{
              alignSelf: 'flex-start',
              background: 'rgba(8, 11, 18, 0.72)',
              backdropFilter: 'blur(8px)',
              border: '1px solid rgba(255,255,255,0.16)',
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
          <p style={{ fontSize: '0.86rem', color: '#cbd5e1' }}>
            Ziyaret ettiğin şehirleri kaydet, diğer gezginlerin notlarına yorum yap.
          </p>
        </div>

        <div className="hero-bento-grid">
          <div className="bento-tile" onClick={() => onNavigate('journals')}>
            <Icon3D name="journal" size={34} />
            <div>
              <strong style={{ fontSize: '0.92rem', display: 'block' }}>Seyahat Günlükleri</strong>
              <span style={{ fontSize: '0.78rem', color: '#94a3b8' }}>
                Herkese açık veya özel notlar
              </span>
            </div>
          </div>

          <div className="bento-tile" onClick={() => onNavigate('plans')}>
            <Icon3D name="checklist" size={34} />
            <div>
              <strong style={{ fontSize: '0.92rem', display: 'block' }}>Rota & Checklist</strong>
              <span style={{ fontSize: '0.78rem', color: '#94a3b8' }}>
                Adım adım hazırlık listesi
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}