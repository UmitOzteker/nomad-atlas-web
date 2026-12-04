export default function Footer({ onNavigate }) {
  return (
    <footer className="epic-footer">
      <div className="epic-footer-grid">
        <div>
          <div className="epic-brand" style={{ cursor: 'default', padding: 0 }}>
            nomad<span>.atlas</span>
          </div>
          <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: '0.65rem', maxWidth: '230px' }}>
            Ülke, şehir ve ilçe bazlı modern seyahat rehberi ve topluluk gezi günlüğü.
          </p>
          <div className="epic-footer-socials" aria-label="Sosyal bağlantılar">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <circle cx="12" cy="12" r="10" />
              <path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
            </svg>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <rect x="2" y="2" width="20" height="20" rx="5" />
              <circle cx="12" cy="12" r="4" />
            </svg>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
              <circle cx="12" cy="10" r="3" />
            </svg>
          </div>
        </div>

        <div>
          <h4>Keşfet</h4>
          <ul>
            <li>
              <button type="button" onClick={() => onNavigate('countries')}>
                Ülke & Şehir Rehberi
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate('journals')}>
                Topluluk Günlükleri
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate('plans')}>
                Seyahat Planlarım
              </button>
            </li>
          </ul>
        </div>

        <div>
          <h4>Özellikler</h4>
          <ul>
            <li>
              <button type="button" onClick={() => onNavigate('countries')}>
                İnteraktif Keşif Haritası
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate('countries')}>
                Yöresel Mutfak Vitrini
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate('countries')}>
                Canlı Hava & Uçuş Tahmini
              </button>
            </li>
          </ul>
        </div>

        <div>
          <h4>Platform</h4>
          <ul>
            <li>
              <a href="http://localhost:8081" target="_blank" rel="noreferrer">
                Thymeleaf SSR Vitrini ↗
              </a>
            </li>
            <li>
              <a href="http://localhost:8081/api/journals/public" target="_blank" rel="noreferrer">
                Public JSON API ↗
              </a>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate('auth')}>
                Gezgin Hesabı
              </button>
            </li>
          </ul>
        </div>
      </div>

      <div className="epic-footer-bottom">
        © {new Date().getFullYear()} NomadAtlas • Spring Boot, Thymeleaf, React & MySQL
      </div>
    </footer>
  );
}