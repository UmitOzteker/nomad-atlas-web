import ScrollReveal from './ScrollReveal';

export default function CtaBanner({ user, onNavigate }) {
  return (
    <div className="epic-wrap">
      <ScrollReveal>
        <section className="epic-cta-split">
          <img
            src="https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=900&q=85"
            alt="Okyanus ve macera"
            className="epic-cta-photo"
            loading="lazy"
          />

          <div className="epic-cta-panel">
            <div className="epic-dash light" />
            <h2>Yolculuğa Atıl</h2>
            <p>
              Yeni rotalar keşfetmeye, kişisel seyahat planlarını oluşturmaya ve kendi gezgin
              pasaportunu doldurmaya hemen başla.
            </p>
            <div className="epic-cta-actions">
              <button
                type="button"
                className="epic-cta-btn-white"
                onClick={() => onNavigate('plans')}
              >
                Seyahat Planı Oluştur →
              </button>
              <button
                type="button"
                className="epic-cta-btn-ghost"
                onClick={() => onNavigate(user ? 'journals' : 'auth')}
              >
                {user ? 'Gezi Günlüğü Yaz' : 'Ücretsiz Kayıt Ol'}
              </button>
            </div>
          </div>
        </section>
      </ScrollReveal>
    </div>
  );
}