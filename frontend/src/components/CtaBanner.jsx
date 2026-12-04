import ScrollReveal from './ScrollReveal';

export default function CtaBanner({ user, onNavigate }) {
  return (
    <div className="berry-wrap">
      <ScrollReveal>
        <section className="berry-cta">
          <div>
            <span className="berry-kicker" style={{ color: '#a9cbb2' }}>
              Sıradaki Durağın
            </span>
            <h2>Bir sonraki rotanı bugün çiz.</h2>
            <p>
              Ülke, şehir veya ilçe seç; seyahat planını oluşturup kendi gezgin pasaportunu
              doldurmaya başla.
            </p>
          </div>
          <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="forest-btn-primary"
              onClick={() => onNavigate('plans')}
            >
              Seyahat Planı Oluştur →
            </button>
            <button
              type="button"
              className="forest-btn-glass"
              onClick={() => onNavigate(user ? 'journals' : 'auth')}
            >
              {user ? 'Günlük Yaz' : 'Giriş Yap'}
            </button>
          </div>
        </section>
      </ScrollReveal>
    </div>
  );
}