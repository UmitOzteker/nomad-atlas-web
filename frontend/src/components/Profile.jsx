import { useState, useEffect } from 'react';
import api from '../api';

const STAT_CARDS = [
  ['journals', 'günlük yazdın'],
  ['countries', 'ülke gezdin'],
  ['cities', 'şehir gördün'],
  ['plans', 'plan yaptın'],
  ['likesReceived', 'beğeni aldın'],
  ['commentsWritten', 'yorum yazdın'],
];

const daysUntil = (dateStr) => {
  const target = new Date(`${dateStr}T00:00:00`);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((target - today) / 86400000);
};

export default function Profile({ user, onNavigate }) {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [pw, setPw] = useState({ current: '', next: '', repeat: '' });
  const [pwSaving, setPwSaving] = useState(false);
  const [pwMessage, setPwMessage] = useState(null); // { type: 'ok' | 'error', text }

  useEffect(() => {
    if (!user?.id) return;
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const res = await api.get('/profile/me');
        if (!cancelled) setProfile(res.data);
      } catch {
        if (!cancelled) setError('Profil bilgileri yüklenemedi.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setPwMessage(null);
    if (pw.next.length < 6) {
      setPwMessage({ type: 'error', text: 'Yeni şifre en az 6 karakter olmalı.' });
      return;
    }
    if (pw.next !== pw.repeat) {
      setPwMessage({ type: 'error', text: 'Yeni şifreler birbiriyle aynı değil.' });
      return;
    }
    setPwSaving(true);
    try {
      await api.put('/profile/password', { currentPassword: pw.current, newPassword: pw.next });
      setPw({ current: '', next: '', repeat: '' });
      setPwMessage({ type: 'ok', text: 'Şifren güncellendi.' });
    } catch (err) {
      setPwMessage({ type: 'error', text: err.response?.data?.error || 'Şifre değiştirilemedi.' });
    } finally {
      setPwSaving(false);
    }
  };

  if (!user) {
    return (
      <div className="berry-empty-glass" style={{ marginTop: '1.5rem' }}>
        <h2 style={{ fontSize: '1.7rem' }}>Profilini görmek için giriş yap</h2>
      </div>
    );
  }

  const stats = profile?.stats || {};
  const todosTotal = stats.todosTotal || 0;
  const todoPercent = todosTotal ? Math.round(((stats.todosDone || 0) / todosTotal) * 100) : 0;
  const next = profile?.nextTrip;

  return (
    <div>
      <div className="berry-page-head">
        <div>
          <span className="berry-kicker">Gezgin Pasaportu</span>
          <h1 className="berry-page-title">@{user.username}</h1>
          <p className="berry-page-sub">
            {profile?.user?.email}
            {user.role === 'ADMIN' && <span className="admin-role is-admin" style={{ marginLeft: '0.6rem' }}>ADMIN</span>}
          </p>
        </div>
      </div>

      {error && <div className="berry-alert">{error}</div>}

      {loading ? (
        <div className="skeleton-box" style={{ height: '220px' }} />
      ) : (
        profile && (
          <>
            <div className="profile-stats">
              {STAT_CARDS.map(([key, label]) => (
                <div key={key} className="profile-stat">
                  <strong>{stats[key] ?? 0}</strong>
                  <span>{label}</span>
                </div>
              ))}
            </div>

            <div className="profile-grid">
              <section className="profile-card">
                <span className="berry-kicker">Gezdiğin Ülkeler</span>
                {profile.countries.length === 0 ? (
                  <p className="profile-muted">
                    Henüz günlük yazmadın. İlk günlüğünü yazınca gezdiğin ülkeler burada birikir.
                  </p>
                ) : (
                  <div className="profile-chips">
                    {profile.countries.map((c) => (
                      <span key={c.name} className="profile-chip">
                        {c.name}
                        <small>{c.journals}</small>
                      </span>
                    ))}
                  </div>
                )}
                <button
                  type="button"
                  className="btn btn-outline"
                  style={{ marginTop: '1rem' }}
                  onClick={() => onNavigate('journals')}
                >
                  Günlüklerime git →
                </button>
              </section>

              <section className="profile-card">
                <span className="berry-kicker">Sıradaki Yolculuk</span>
                {next ? (
                  <>
                    <h3 className="profile-next-title">{next.title}</h3>
                    <p className="profile-muted">
                      📍 {next.targetCountry} · {next.plannedDate}
                      {' · '}
                      {daysUntil(next.plannedDate) === 0 ? 'bugün!' : `${daysUntil(next.plannedDate)} gün kaldı`}
                    </p>
                  </>
                ) : (
                  <p className="profile-muted">Tarihi gelecekte olan bir planın yok.</p>
                )}
                <div className="berry-progress-wrap" style={{ marginTop: '1rem' }}>
                  <div className="berry-progress-meta">
                    <span>Tüm hazırlık maddeleri</span>
                    <strong>
                      {stats.todosDone || 0} / {todosTotal} (%{todoPercent})
                    </strong>
                  </div>
                  <div className="berry-progress-track">
                    <div className="berry-progress-fill" style={{ width: `${todoPercent}%` }} />
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn-outline"
                  style={{ marginTop: '1rem' }}
                  onClick={() => onNavigate('plans')}
                >
                  Planlarıma git →
                </button>
              </section>

              <section className="profile-card">
                <span className="berry-kicker">Güvenlik</span>
                <h3 className="profile-next-title">Şifreni değiştir</h3>
                <form onSubmit={handlePasswordChange} className="profile-pw-form">
                  <input
                    type="password"
                    placeholder="Mevcut şifre"
                    autoComplete="current-password"
                    value={pw.current}
                    onChange={(e) => setPw((p) => ({ ...p, current: e.target.value }))}
                    required
                  />
                  <input
                    type="password"
                    placeholder="Yeni şifre (en az 6 karakter)"
                    autoComplete="new-password"
                    value={pw.next}
                    onChange={(e) => setPw((p) => ({ ...p, next: e.target.value }))}
                    required
                  />
                  <input
                    type="password"
                    placeholder="Yeni şifre (tekrar)"
                    autoComplete="new-password"
                    value={pw.repeat}
                    onChange={(e) => setPw((p) => ({ ...p, repeat: e.target.value }))}
                    required
                  />
                  {pwMessage && (
                    <p className={`profile-pw-msg ${pwMessage.type}`} role="status">
                      {pwMessage.text}
                    </p>
                  )}
                  <button type="submit" className="btn" disabled={pwSaving}>
                    {pwSaving ? 'Kaydediliyor...' : 'Şifreyi Güncelle'}
                  </button>
                </form>
              </section>
            </div>
          </>
        )
      )}
    </div>
  );
}
