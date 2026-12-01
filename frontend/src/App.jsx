import { useState } from 'react';
import Auth from './components/Auth';
import CountryGuide from './components/CountryGuide';

export default function App() {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('user');
    return saved ? JSON.parse(saved) : null;
  });
  const [activeTab, setActiveTab] = useState('countries');

  const handleLoginSuccess = (userData) => {
    setUser(userData);
    localStorage.setItem('user', JSON.stringify(userData));
    setActiveTab('countries');
  };

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem('user');
    setActiveTab('auth');
  };

  return (
    <div>
      <nav className="navbar">
        <h2>Seyahat Günlüğü</h2>
        <div className="nav-links">
          <button
            className={`btn ${activeTab === 'countries' ? '' : 'btn-outline'}`}
            onClick={() => setActiveTab('countries')}
          >
            Ülke Rehberi
          </button>
          <button
            className={`btn ${activeTab === 'journals' ? '' : 'btn-outline'}`}
            onClick={() => setActiveTab('journals')}
          >
            Günlükler
          </button>
          <button
            className={`btn ${activeTab === 'plans' ? '' : 'btn-outline'}`}
            onClick={() => setActiveTab('plans')}
          >
            Planlarım
          </button>
          <a
            href="http://localhost:8081"
            target="_blank"
            rel="noreferrer"
            className="btn btn-outline"
            style={{ textDecoration: 'none' }}
          >
            Thymeleaf SSR
          </a>
          {user ? (
            <>
              <span style={{ color: '#38bdf8', fontWeight: 600 }}>{user.username}</span>
              <button className="btn btn-danger" onClick={handleLogout}>Çıkış</button>
            </>
          ) : (
            <button
              className={`btn ${activeTab === 'auth' ? '' : 'btn-outline'}`}
              onClick={() => setActiveTab('auth')}
            >
              Giriş / Kayıt
            </button>
          )}
        </div>
      </nav>

      <main className="container">
        {activeTab === 'countries' && <CountryGuide />}
        {activeTab === 'auth' && <Auth onLoginSuccess={handleLoginSuccess} />}
        {activeTab === 'journals' && (
          <div className="card">Seyahat Günlükleri ve Yorumlar bir sonraki aşamada eklenecek.</div>
        )}
        {activeTab === 'plans' && (
          <div className="card">Seyahat Planları ve Yapılacaklar Listesi sonraki aşamada eklenecek.</div>
        )}
      </main>
    </div>
  );
}