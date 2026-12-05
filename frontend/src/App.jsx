import { useState, useEffect, useCallback, lazy, Suspense } from 'react';
import Hero, { EpicEditorialSections } from './components/Hero';
import CountryGuide from './components/CountryGuide';
import { loadSession, saveSession, clearSession } from './api';
// Ana sayfada gerekmeyen sayfalar ancak açıldıklarında indirilir
const Journals = lazy(() => import('./components/Journals'));
const Plans = lazy(() => import('./components/Plans'));
const Auth = lazy(() => import('./components/Auth'));

const PageFallback = () => (
  <div style={{ padding: '4rem 1rem', textAlign: 'center', color: 'var(--text-muted)' }}>Yükleniyor…</div>
);
import CtaBanner from './components/CtaBanner';
import Footer from './components/Footer';

const TONES = [
  { id: 'paper', label: 'Kağıt' },
  { id: 'dusk', label: 'Loş' },
  { id: 'ink', label: 'Mürekkep' },
];

export default function App() {
  // Oturum yalnızca geçerli bir JWT varsa açılır (bkz. api.js)
  const [user, setUser] = useState(loadSession);

  const [tone, setTone] = useState(() => localStorage.getItem('na_tone') || 'paper');
  const [activeTab, setActiveTab] = useState('countries');
  const [selectedDestination, setSelectedDestination] = useState(null);
  const [prefillLocation, setPrefillLocation] = useState(null);
  const [navScrolled, setNavScrolled] = useState(false);

  const isLandingHome = activeTab === 'countries' && !selectedDestination;

  useEffect(() => {
    document.documentElement.dataset.tone = tone;
    localStorage.setItem('na_tone', tone);
  }, [tone]);

  useEffect(() => {
    const onScroll = () => setNavScrolled(window.scrollY > 48);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    // Sayfa içi "#bölüm" bağlantıları geçmişe kayıt eklemesin; sadece kaydırsın.
    // Aksi halde hash değişimi state'siz bir popstate tetikliyor ve ana sayfaya dönülüyordu.
    const handleAnchorClick = (e) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
      const link = e.target.closest?.('a[href^="#"]');
      if (!link) return;
      const id = decodeURIComponent(link.getAttribute('href').slice(1));
      const target = id && document.getElementById(id);
      if (!target) return;
      e.preventDefault();
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };
    document.addEventListener('click', handleAnchorClick);

    const handlePopState = (e) => {
      const st = e.state;
      // Yalnızca hash değişen girişler (eski #bölüm kayıtları) sayfayı değiştirmesin
      if (!st && window.location.hash) return;
      if (st?.tab) {
        setActiveTab(st.tab);
        setSelectedDestination(st.destination || null);
      } else {
        setActiveTab('countries');
        setSelectedDestination(null);
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => {
      document.removeEventListener('click', handleAnchorClick);
      window.removeEventListener('popstate', handlePopState);
    };
  }, []);

  const navigateTo = useCallback((tab, destination = null) => {
    setActiveTab(tab);
    setSelectedDestination(destination);
    window.history.pushState({ tab, destination }, '', '');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleSelectDestination = useCallback((dest) => {
    setActiveTab('countries');
    setSelectedDestination(dest);
    window.history.pushState({ tab: 'countries', destination: dest }, '', '');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleQuickAction = useCallback((targetTab, locationData) => {
    setPrefillLocation(locationData || null);
    setSelectedDestination(null);
    setActiveTab(targetTab);
    window.history.pushState({ tab: targetTab, destination: null }, '', '');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  // Backend { token, user } döner; token sonraki her isteğe api.js tarafından eklenir
  const handleLogin = (session) => {
    saveSession(session);
    setUser(session.user);
    navigateTo('countries', null);
  };

  const handleLogout = () => {
    clearSession();
    setUser(null);
    navigateTo('countries', null);
  };

  // Token süresi dolarsa (backend 401 döner) oturumu kapatıp giriş sayfasını aç
  useEffect(() => {
    const onExpired = () => {
      setUser(null);
      navigateTo('auth', null);
    };
    window.addEventListener('auth:expired', onExpired);
    return () => window.removeEventListener('auth:expired', onExpired);
  }, [navigateTo]);

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <header
        className={`berry-header ${isLandingHome ? 'over-hero' : ''} ${
          navScrolled ? 'scrolled' : ''
        }`}
      >
        <nav className="berry-nav">
          <button
            type="button"
            className="berry-brand"
            onClick={() => navigateTo('countries', null)}
          >
            <span className="berry-brand-dot" />
            NomadAtlas
          </button>

          <div className="berry-nav-links">
            <button
              type="button"
              className={`berry-nav-link ${activeTab === 'countries' ? 'active' : ''}`}
              onClick={() => navigateTo('countries', null)}
            >
              Keşfet
            </button>
            <button
              type="button"
              className={`berry-nav-link ${activeTab === 'journals' ? 'active' : ''}`}
              onClick={() => navigateTo('journals', null)}
            >
              Günlükler
            </button>
            <button
              type="button"
              className={`berry-nav-link ${activeTab === 'plans' ? 'active' : ''}`}
              onClick={() => navigateTo('plans', null)}
            >
              Planlarım
            </button>
            <a
              href="http://localhost:8081"
              target="_blank"
              rel="noreferrer"
              className="berry-nav-link"
            >
              SSR Vitrin
            </a>

            <div className="tone-switcher" role="group" aria-label="Sayfa tonu">
              {TONES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  className={`tone-btn ${tone === t.id ? 'active' : ''}`}
                  onClick={() => setTone(t.id)}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {user ? (
              <>
                <span className="berry-nav-link" style={{ cursor: 'default', opacity: 0.85 }}>
                  @{user.username}
                </span>
                <button type="button" className="berry-nav-link" onClick={handleLogout}>
                  Çıkış
                </button>
              </>
            ) : (
              <button
                type="button"
                className={`berry-nav-link ${activeTab === 'auth' ? 'active' : ''}`}
                onClick={() => navigateTo('auth', null)}
              >
                Giriş Yap
              </button>
            )}
          </div>
        </nav>
      </header>

      <div style={{ flex: 1 }}>
        {isLandingHome && <Hero user={user} onNavigate={navigateTo} />}

        <main
          id="rehber-arama"
          className="container"
          style={isLandingHome ? { paddingTop: '2.5rem', paddingBottom: '1rem' } : undefined}
        >
          {activeTab === 'countries' && (
            <CountryGuide
              user={user}
              selectedDestination={selectedDestination}
              onSelectDestination={handleSelectDestination}
              onNavigate={navigateTo}
              onQuickAction={handleQuickAction}
            />
          )}

          <Suspense fallback={<PageFallback />}>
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

          {activeTab === 'auth' && <Auth onLogin={handleLogin} />}
          </Suspense>
        </main>

        {isLandingHome && (
          <>
            <EpicEditorialSections
              onSelectDestination={handleSelectDestination}
              onNavigate={navigateTo}
            />
            <CtaBanner user={user} onNavigate={navigateTo} />
          </>
        )}
      </div>

      <Footer onNavigate={navigateTo} />
    </div>
  );
}