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
  const [prefillLocation, setPrefillLocation] = useState(null);

  // Tarayıcı Geri / İleri tuşlarıyla sekmeler ve şehir detayları arası geçiş
  useEffect(() => {
    const onPopState = (event) => {
      const state = event.state;
      if (state) {
        setActiveTab(state.tab || 'countries');
        setSelectedDestination(state.destination || null);
      } else {
        setActiveTab('countries');
        setSelectedDestination(null);
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const pushHistoryState = (tab, destination) => {
    try {
      const slug = destination
        ? `?kesfet=${encodeURIComponent(destination.cityName || destination.countryName)}`
        : tab === 'countries'
        ? '/'
        : `?sekme=${tab}`;
      window.history.pushState({ tab, destination }, '', slug);
    } catch {
      // History API kısıtlıysa sessizce devam et
    }
  };

  const handleSelectDestination = (dest) => {
    setSelectedDestination(dest);
    pushHistoryState('countries', dest);
  };

  const handleLoginSuccess = (userData) => {
    setUser(userData);
    localStorage.setItem('user', JSON.stringify(userData));
    setActiveTab('journals');
    pushHistoryState('journals', null);
  };

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem('user');
    setActiveTab('auth');
    pushHistoryState('auth', null);
  };

  const navigateTo = (tab) => {
    setActiveTab(tab);
    if (tab === 'countries') {
      setSelectedDestination(null);
    }
    pushHistoryState(tab, null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleQuickAction = (targetTab, locationData) => {
    setPrefillLocation(locationData);
    setActiveTab(targetTab);
    pushHistoryState(targetTab, null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <header className="thatch-header">
        <nav className="thatch-nav">
          <div className="thatch-left">
            <div className="thatch-brand" onClick={() => navigateTo('countries')}>
              <div className="thatch-brand-mark">N</div>
              <span className="thatch-brand-title">NomadAtlas</span>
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
            onQuickCountry={(dest) => handleSelectDestination(dest)}
          />
        )}

        <div>
          {activeTab === 'countries' && (
            <CountryGuide
              user={user}
              selectedDestination={selectedDestination}
              onSelectDestination={handleSelectDestination}
              onNavigate={navigateTo}
              onQuickAction={handleQuickAction}
            />
          )}
          {activeTab === 'auth' && <Auth onLoginSuccess={handleLoginSuccess} />}
          {activeTab === 'journals' && (
            <Journals
              user={user}
              prefillLocation={prefillLocation}
              onClearPrefill={() => setPrefillLocation(null)}
            />
          )}
          {activeTab === 'plans' && (
            <Plans
              user={user}
              prefillLocation={prefillLocation}
              onClearPrefill={() => setPrefillLocation(null)}
            />
          )}
        </div>

        {activeTab !== 'auth' && <CtaBanner user={user} onNavigate={navigateTo} />}
      </main>

      <Footer onNavigate={navigateTo} />
    </div>
  );
}