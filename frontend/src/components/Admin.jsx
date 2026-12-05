import { useState, useEffect, useCallback } from 'react';
import api from '../api';

const TABS = [
  { id: 'users', label: 'Kullanıcılar' },
  { id: 'journals', label: 'Günlükler' },
  { id: 'comments', label: 'Yorumlar' },
];

const STAT_LABELS = [
  ['users', 'kullanıcı'],
  ['journals', 'günlük'],
  ['publicJournals', 'herkese açık'],
  ['comments', 'yorum'],
  ['likes', 'beğeni'],
  ['plans', 'plan'],
];

const formatDate = (value) => (value ? String(value).slice(0, 10) : '—');

/**
 * Yönetim paneli. Sayfayı sadece ADMIN rolündekiler görür; asıl koruma backend'de:
 * /api/admin/** adreslerine diğer kullanıcılar 403 alır (bu durumda aşağıdaki uyarı gösterilir).
 */
export default function Admin({ user }) {
  const [tab, setTab] = useState('users');
  const [stats, setStats] = useState(null);
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [forbidden, setForbidden] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [query, setQuery] = useState('');

  const loadStats = useCallback(async () => {
    try {
      const res = await api.get('/admin/stats');
      setStats(res.data);
    } catch (err) {
      if (err.response?.status === 403) setForbidden(true);
    }
  }, []);

  const loadRows = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get(`/admin/${tab}`);
      setRows(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      if (err.response?.status === 403) setForbidden(true);
      else setError('Liste yüklenemedi.');
    } finally {
      setLoading(false);
    }
  }, [tab]);

  useEffect(() => {
    if (user?.role === 'ADMIN') loadStats();
  }, [user?.role, loadStats]);

  useEffect(() => {
    if (user?.role === 'ADMIN') loadRows();
  }, [user?.role, loadRows]);

  const run = async (id, action, confirmText) => {
    if (confirmText && !window.confirm(confirmText)) return;
    setBusyId(id);
    setError('');
    try {
      await action();
      await Promise.all([loadRows(), loadStats()]);
    } catch (err) {
      setError(err.response?.data?.error || 'İşlem başarısız oldu.');
    } finally {
      setBusyId(null);
    }
  };

  if (!user || user.role !== 'ADMIN' || forbidden) {
    return (
      <div className="berry-empty-glass" style={{ marginTop: '1.5rem' }}>
        <span className="berry-kicker">Erişim Kontrolü</span>
        <h2 style={{ fontSize: '1.7rem' }}>Bu sayfa sadece yöneticilere açık</h2>
        <p style={{ color: 'var(--text-secondary)', maxWidth: '460px', fontSize: '0.94rem' }}>
          Yönetim paneli API'si (<code>/api/admin/**</code>) yalnızca ADMIN rolündeki hesaplara yanıt
          verir; diğer kullanıcılar sunucudan 403 alır.
        </p>
      </div>
    );
  }

  const q = query.trim().toLocaleLowerCase('tr-TR');
  const match = (...values) =>
    !q || values.some((v) => v && String(v).toLocaleLowerCase('tr-TR').includes(q));
  const visible = rows.filter((r) =>
    tab === 'users'
      ? match(r.username, r.email, r.role)
      : tab === 'journals'
      ? match(r.title, r.countryName, r.city, r.user?.username)
      : match(r.content, r.user?.username, r.journal?.title)
  );

  return (
    <div>
      <div className="berry-page-head">
        <div>
          <span className="berry-kicker">Yönetim Paneli</span>
          <h1 className="berry-page-title">Topluluğu Yönet</h1>
          <p className="berry-page-sub">
            Kullanıcıları ve rollerini düzenle, kurallara uymayan günlük ve yorumları kaldır. Bir
            kullanıcıyı silmek; günlüklerini, planlarını, yorumlarını ve beğenilerini de siler.
          </p>
        </div>
      </div>

      {stats && (
        <div className="admin-stats">
          {STAT_LABELS.map(([key, label]) => (
            <div key={key} className="admin-stat">
              <strong>{stats[key] ?? 0}</strong>
              <span>{label}</span>
            </div>
          ))}
        </div>
      )}

      {error && <div className="berry-alert">{error}</div>}

      <div className="berry-toolbar">
        <div className="berry-segmented" role="tablist">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              className={`berry-seg-btn ${tab === t.id ? 'active' : ''}`}
              onClick={() => {
                setTab(t.id);
                setRows([]);
                setQuery('');
              }}
            >
              {t.label}
            </button>
          ))}
        </div>
        <input
          type="search"
          className="berry-search-pill"
          placeholder="Listede ara..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>

      {loading ? (
        <div className="skeleton-box" style={{ height: '220px' }} />
      ) : visible.length === 0 ? (
        <div className="berry-empty-glass">
          <p style={{ color: 'var(--text-secondary)' }}>Gösterilecek kayıt yok.</p>
        </div>
      ) : (
        <div className="admin-table-wrap">
          <table className={`admin-table admin-table-${tab}`}>
            {tab === 'users' && (
              <>
                <thead>
                  <tr>
                    <th>Kullanıcı</th>
                    <th>E-posta</th>
                    <th>Rol</th>
                    <th>Günlük</th>
                    <th>Plan</th>
                    <th>Yorum</th>
                    <th aria-label="İşlemler" />
                  </tr>
                </thead>
                <tbody>
                  {visible.map((u) => {
                    const isMe = u.id === user.id;
                    return (
                      <tr key={u.id}>
                        <td>
                          <strong>@{u.username}</strong>
                          {isMe && <span className="admin-you">sen</span>}
                        </td>
                        <td>{u.email}</td>
                        <td>
                          <span className={`admin-role ${u.role === 'ADMIN' ? 'is-admin' : ''}`}>
                            {u.role}
                          </span>
                        </td>
                        <td>{u.journalCount}</td>
                        <td>{u.planCount}</td>
                        <td>{u.commentCount}</td>
                        <td className="admin-actions-cell">
                          <div className="admin-actions">
                          {!isMe && (
                            <>
                              <button
                                type="button"
                                className="btn btn-outline"
                                disabled={busyId === u.id}
                                onClick={() =>
                                  run(u.id, () =>
                                    api.put(`/admin/users/${u.id}/role`, {
                                      role: u.role === 'ADMIN' ? 'USER' : 'ADMIN',
                                    })
                                  )
                                }
                              >
                                {u.role === 'ADMIN' ? 'Yetkiyi Al' : 'Yönetici Yap'}
                              </button>
                              <button
                                type="button"
                                className="btn btn-danger"
                                disabled={busyId === u.id}
                                onClick={() =>
                                  run(
                                    u.id,
                                    () => api.delete(`/admin/users/${u.id}`),
                                    `@${u.username} ve tüm içerikleri kalıcı olarak silinsin mi?`
                                  )
                                }
                              >
                                Sil
                              </button>
                            </>
                          )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </>
            )}

            {tab === 'journals' && (
              <>
                <thead>
                  <tr>
                    <th>Başlık</th>
                    <th>Konum</th>
                    <th>Yazar</th>
                    <th>Görünürlük</th>
                    <th>♥</th>
                    <th>💬</th>
                    <th aria-label="İşlemler" />
                  </tr>
                </thead>
                <tbody>
                  {visible.map((j) => {
                    const isPublic = j.isPublic ?? j.public ?? true;
                    return (
                      <tr key={j.id}>
                        <td>
                          <strong>{j.title}</strong>
                        </td>
                        <td>{[j.city, j.countryName].filter(Boolean).join(', ')}</td>
                        <td>@{j.user?.username}</td>
                        <td>{isPublic ? 'Herkese açık' : 'Özel'}</td>
                        <td>{j.likeCount}</td>
                        <td>{j.commentCount}</td>
                        <td className="admin-actions-cell">
                          <div className="admin-actions">
                          <button
                            type="button"
                            className="btn btn-danger"
                            disabled={busyId === j.id}
                            onClick={() =>
                              run(
                                j.id,
                                () => api.delete(`/admin/journals/${j.id}`),
                                `"${j.title}" günlüğü yorumları ve beğenileriyle silinsin mi?`
                              )
                            }
                          >
                            Sil
                          </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </>
            )}

            {tab === 'comments' && (
              <>
                <thead>
                  <tr>
                    <th>Yorum</th>
                    <th>Yazan</th>
                    <th>Günlük</th>
                    <th>Tarih</th>
                    <th aria-label="İşlemler" />
                  </tr>
                </thead>
                <tbody>
                  {visible.map((c) => (
                    <tr key={c.id}>
                      <td className="admin-comment">{c.content}</td>
                      <td>@{c.user?.username}</td>
                      <td>{c.journal?.title}</td>
                      <td>{formatDate(c.createdAt)}</td>
                      <td className="admin-actions-cell">
                          <div className="admin-actions">
                        <button
                          type="button"
                          className="btn btn-danger"
                          disabled={busyId === c.id}
                          onClick={() =>
                            run(c.id, () => api.delete(`/admin/comments/${c.id}`), 'Bu yorum silinsin mi?')
                          }
                        >
                          Sil
                        </button>
                        </div>
                        </td>
                    </tr>
                  ))}
                </tbody>
              </>
            )}
          </table>
        </div>
      )}
    </div>
  );
}
