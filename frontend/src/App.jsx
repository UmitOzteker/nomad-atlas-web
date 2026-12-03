import { useState, useEffect } from 'react';
import Auth from './components/Auth';
import CountryGuide from './components/CountryGuide';
import Journals from './components/Journals';
import Plans from './components/Plans';
import Hero from './components/Hero';
import CtaBanner from './components/CtaBanner';
import Footer from './components/Footer';

export default function App() {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('user');
    return saved ? JSON.parse(saved) : null;
  });
  const [activeTab, setActiveTab] = useState('countries');
  const [selectedDestination, setSelectedDestination] = useState(null);

  useEffect(() => {
    const elements = document.querySelectorAll('.reveal-block, .card');
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
          }
        });
      },
      { threshold: 0.06 }
    );

    elements.forEach((el) => {
      el.classList.add('reveal-block');
      observer.observe(el);
    });

    return () => observer.disconnect();
  }, [activeTab, selectedDestination]);

  const handleLoginSuccess = (userData) => {
    setUser(userData);
    localStorage.setItem('user', JSON.stringify(userData));
    setActiveTab('journals');
  };

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem('user');
    setActiveTab('auth');
  };

  const navigateTo = (tab) => {
    setActiveTab(tab);
    if (tab === 'countries') {
      setSelectedDestination(null);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <header className="thatch-header">
        <nav className="thatch-nav">
          <div className="thatch-left">
            <div className="thatch-brand" onClick={() => navigateTo('countries')}>
              <div className="thatch-brand-mark">S</div>
              <span className="thatch-brand-title">Seyahat Günlüğü</span>
            </div>

            <div className="thatch-links">
              <button
                className={`thatch-link ${activeTab === 'countries' ? 'active' : ''}`}
                onClick={() => navigateTo('countries')}
              >
                Ülke Rehberi
              </button>
              <button
                className={`thatch-link ${activeTab === 'journals' ? 'active' : ''}`}
                onClick={() => navigateTo('journals')}
              >
                Günlükler
              </button>
              <button
                className={`thatch-link ${activeTab === 'plans' ? 'active' : ''}`}
                onClick={() => navigateTo('plans')}
              >
                Planlarım
              </button>
              <a
                href="http://localhost:8081"
                target="_blank"
                rel="noreferrer"
                className="thatch-link"
              >
                Thymeleaf SSR ↗
              </a>
            </div>
          </div>

          <div className="thatch-actions">
            {user ? (
              <>
                <span className="thatch-user-chip">
                  <span className="thatch-user-dot" />
                  @{user.username}
                </span>
                <button
                  className="btn btn-danger"
                  style={{ padding: '0.45rem 0.95rem', borderRadius: '999px' }}
                  onClick={handleLogout}
                >
                  Çıkış
                </button>
              </>
            ) : (
              <>
                <button className="thatch-link" onClick={() => navigateTo('auth')}>
                  Giriş Yap
                </button>
                <button className="thatch-cta-btn" onClick={() => navigateTo('auth')}>
                  Başla →
                </button>
              </>
            )}
          </div>
        </nav>
      </header>

      <main className="container" style={{ flex: 1 }}>
        {activeTab === 'countries' && !selectedDestination && (
          <Hero
            user={user}
            onNavigate={navigateTo}
            onQuickCountry={(dest) => setSelectedDestination(dest)}
          />
        )}

        <div>
          {activeTab === 'countries' && (
            <CountryGuide
              selectedDestination={selectedDestination}
              onSelectDestination={setSelectedDestination}
              onNavigate={navigateTo}
            />
          )}
          {activeTab === 'auth' && <Auth onLoginSuccess={handleLoginSuccess} />}
          {activeTab === 'journals' && <Journals user={user} />}
          {activeTab === 'plans' && <Plans user={user} />}
        </div>

        {activeTab !== 'auth' && <CtaBanner user={user} onNavigate={navigateTo} />}
      </main>

      <Footer onNavigate={navigateTo} />
    </div>
  );
}