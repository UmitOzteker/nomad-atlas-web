import { BACKEND_ORIGIN } from '../api';

export default function Footer({ onNavigate }) {
  return (
    <footer className="berry-footer">
      <div className="berry-footer-grid">
        <div>
          <div className="berry-brand" style={{ cursor: 'default', padding: 0 }}>
            <span className="berry-brand-dot" />
            NomadAtlas
          </div>
          <p
            style={{
              fontSize: '0.84rem',
              color: 'var(--text-muted)',
              marginTop: '0.65rem',
              maxWidth: '240px',
            }}
          >
            Haritalar, yöresel mutfaklar ve gerçek gezgin günlükleri için sakin bir keşif defteri.
          </p>
        </div>

        <div>
          <h4>Keşfet</h4>
          <ul>
            <li>
              <button type="button" onClick={() => onNavigate('countries')}>
                Ülke &amp; Şehir Rehberi
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate('journals')}>
                Gezi Günlükleri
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
          <h4>Araçlar</h4>
          <ul>
            <li>
              <button type="button" onClick={() => onNavigate('countries')}>
                İnteraktif Harita
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate('countries')}>
                Yöresel Mutfak
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate('countries')}>
                Uçuş &amp; Hava Tahmini
              </button>
            </li>
          </ul>
        </div>

        <div>
          <h4>Sistem</h4>
          <ul>
            <li>
              <a href={`${BACKEND_ORIGIN}/vitrin`} target="_blank" rel="noreferrer">
                Thymeleaf SSR Vitrini ↗
              </a>
            </li>
            <li>
              <a href={`${BACKEND_ORIGIN}/api/journals/public`} target="_blank" rel="noreferrer">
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

      <div className="berry-footer-bottom">
        <span>© {new Date().getFullYear()} NomadAtlas</span>
        <span>Spring Boot · Thymeleaf · React · MySQL</span>
      </div>
    </footer>
  );
}