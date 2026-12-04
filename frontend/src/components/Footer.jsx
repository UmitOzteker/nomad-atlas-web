export default function Footer({ onNavigate }) {
  return (
    <footer className="unify-footer reveal-block">
      <div className="unify-footer-grid">
        <div className="unify-col">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.75rem' }}>
            <div className="thatch-brand-mark" style={{ width: 28, height: 28, fontSize: '0.85rem' }}>
              N
            </div>
            <strong style={{ fontSize: '1rem' }}>NomadAtlas</strong>
          </div>
          <p style={{ color: '#475569', fontSize: '0.88rem', maxWidth: '300px', lineHeight: 1.6 }}>
            Gezginler için tasarlanmış modern ülke rehberi, interaktif keşif haritası, topluluk
            günlüğü ve akıllı rota planlama platformu.
          </p>
        </div>

        <div className="unify-col">
          <h4>Platform</h4>
          <button onClick={() => onNavigate('countries')}>Ülke ve Şehir Rehberi</button>
          <button onClick={() => onNavigate('journals')}>Seyahat Günlükleri</button>
          <button onClick={() => onNavigate('plans')}>Planlarım & Checklist</button>
        </div>

        <div className="unify-col">
          <h4>Hesap</h4>
          <button onClick={() => onNavigate('auth')}>Giriş Yap / Kayıt Ol</button>
          <button onClick={() => onNavigate('journals')}>Yeni Günlük Yaz</button>
          <button onClick={() => onNavigate('plans')}>Rota Planla</button>
        </div>

        <div className="unify-col">
          <h4>Geliştirici & SSR</h4>
          <a href="http://localhost:8081" target="_blank" rel="noreferrer">
            Thymeleaf SSR Sayfası ↗
          </a>
          <a href="http://localhost:8081/api/journals/public" target="_blank" rel="noreferrer">
            Public REST API ↗
          </a>
        </div>
      </div>

      <div className="unify-wordmark">NOMADATLAS</div>

      <div className="unify-bottom">
        <span>© {new Date().getFullYear()} NomadAtlas • Tüm hakları saklıdır.</span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
          <span className="thatch-user-dot" /> Spring Boot 3.3.5 + React + MySQL
        </span>
      </div>
    </footer>
  );
}