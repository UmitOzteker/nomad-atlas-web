import Icon3D from './Icon3D';

export default function CtaBanner({ user, onNavigate }) {
  return (
    <section className="cta-section reveal-block">
      <div style={{ display: 'flex', alignItems: 'center', gap: '1.1rem' }}>
        <Icon3D name="plane" size={40} />
        <div>
          <h3 style={{ fontSize: '1.22rem', marginBottom: '0.2rem' }}>
            {user
              ? 'Sıradaki seyahatini planlamaya hazır mısın?'
              : 'Kendi seyahat günlüğünü oluşturmaya başla'}
          </h3>
          <p style={{ color: '#94a3b8', fontSize: '0.92rem' }}>
            {user
              ? 'Hedef ülkeni seç, yapılacaklar listeni oluştur ve anılarını toplulukla paylaş.'
              : 'Ücretsiz kayıt olarak günlük ekleyebilir, yorum yapabilir ve seyahat planları oluşturabilirsin.'}
          </p>
        </div>
      </div>

      <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}>
        <button className="btn" onClick={() => onNavigate(user ? 'plans' : 'auth')}>
          {user ? 'Yeni Plan Oluştur →' : 'Ücretsiz Kayıt Ol →'}
        </button>
        <button className="btn btn-outline" onClick={() => onNavigate('journals')}>
          Günlükleri Gör
        </button>
      </div>
    </section>
  );
}