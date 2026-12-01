import { useState, useEffect, useMemo } from 'react';
import { Country, State, City } from 'country-state-city';
import api from '../api';
import LocationModal from './LocationModal';

const getTurkishCountryName = (isoCode, fallback) => {
  try {
    const displayNames = new Intl.DisplayNames(['tr'], { type: 'region' });
    return displayNames.of(isoCode) || fallback;
  } catch {
    return fallback;
  }
};

export default function Journals({ user }) {
  const [journals, setJournals] = useState([]);
  const [viewMode, setViewMode] = useState('public');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');

  const [title, setTitle] = useState('');
  const [countryName, setCountryName] = useState('');
  const [countryCode, setCountryCode] = useState('');
  const [city, setCity] = useState('');
  const [visitDate, setVisitDate] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [notes, setNotes] = useState('');
  const [isPublic, setIsPublic] = useState(true);
  const [editingId, setEditingId] = useState(null);

  const [modalType, setModalType] = useState(null);

  const [openComments, setOpenComments] = useState({});
  const [commentsByJournal, setCommentsByJournal] = useState({});
  const [commentInputs, setCommentInputs] = useState({});

  const countryItems = useMemo(() => {
    return Country.getAllCountries()
      .map((c) => ({
        id: c.isoCode,
        label: getTurkishCountryName(c.isoCode, c.name),
        altLabel: c.name,
        code: c.isoCode,
      }))
      .sort((a, b) => a.label.localeCompare(b.label, 'tr-TR'));
  }, []);

  const cityItems = useMemo(() => {
    if (!countryCode) return [];
    const uniqueNames = new Set();

    State.getStatesOfCountry(countryCode).forEach((s) => {
      if (s.name) uniqueNames.add(s.name);
    });
    City.getCitiesOfCountry(countryCode).forEach((c) => {
      if (c.name) uniqueNames.add(c.name);
    });

    return Array.from(uniqueNames)
      .sort((a, b) => a.localeCompare(b, 'tr-TR'))
      .map((name) => ({ id: `${countryCode}-${name}`, label: name }));
  }, [countryCode]);

  const fetchJournals = async (mode = viewMode) => {
    setLoading(true);
    setError('');
    try {
      const endpoint =
        mode === 'mine' && user
          ? `/journals/user/${user.id}`
          : '/journals/public';
      const res = await api.get(endpoint);
      setJournals(Array.isArray(res.data) ? res.data : []);
    } catch {
      setError('Günlükler yüklenemedi. Backend sunucusunun çalıştığından emin olun.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (viewMode === 'mine' && !user) {
      setViewMode('public');
      return;
    }
    fetchJournals(viewMode);
  }, [viewMode, user]);

  const resetForm = () => {
    setTitle('');
    setCountryName('');
    setCountryCode('');
    setCity('');
    setVisitDate('');
    setPhotoUrl('');
    setNotes('');
    setIsPublic(true);
    setEditingId(null);
  };

  const handleSelectCountry = (item) => {
    if (item.label !== countryName) {
      setCountryName(item.label);
      setCountryCode(item.code || '');
      setCity('');
    }
    setModalType(null);
  };

  const handleSelectCity = (item) => {
    setCity(item.label);
    setModalType(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!user) return;
    if (!countryName || !city) {
      setError('Lütfen ülke ve şehir seçin.');
      return;
    }
    setError('');

    const payload = {
      title,
      countryName,
      city,
      visitDate: visitDate || null,
      photoUrl: photoUrl.trim() || null,
      notes,
      public: isPublic,
      isPublic,
    };

    try {
      if (editingId) {
        await api.put(`/journals/${editingId}`, payload);
      } else {
        await api.post(`/journals?userId=${user.id}`, payload);
      }
      resetForm();
      fetchJournals(viewMode);
    } catch (err) {
      setError(err.response?.data?.error || 'Günlük kaydedilirken hata oluştu.');
    }
  };

  const handleEdit = (journal) => {
    setEditingId(journal.id);
    setTitle(journal.title || '');
    const cName = journal.countryName || '';
    setCountryName(cName);
    const matched = countryItems.find(
      (c) =>
        c.label.toLocaleLowerCase('tr-TR') === cName.toLocaleLowerCase('tr-TR') ||
        c.altLabel.toLocaleLowerCase('en-US') === cName.toLocaleLowerCase('en-US')
    );
    setCountryCode(matched?.code || '');
    setCity(journal.city || '');
    setVisitDate(journal.visitDate ? String(journal.visitDate).slice(0, 10) : '');
    setPhotoUrl(journal.photoUrl || '');
    setNotes(journal.notes || '');
    setIsPublic(journal.public ?? journal.isPublic ?? true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Bu günlüğü silmek istediğine emin misin?')) return;
    try {
      await api.delete(`/journals/${id}`);
      fetchJournals(viewMode);
    } catch {
      setError('Günlük silinemedi.');
    }
  };

  const fetchComments = async (journalId) => {
    try {
      const res = await api.get(`/comments/journal/${journalId}`);
      setCommentsByJournal((prev) => ({
        ...prev,
        [journalId]: Array.isArray(res.data) ? res.data : [],
      }));
    } catch {
      setError('Yorumlar yüklenemedi.');
    }
  };

  const toggleComments = (journalId) => {
    const willOpen = !openComments[journalId];
    setOpenComments((prev) => ({ ...prev, [journalId]: willOpen }));
    if (willOpen) {
      fetchComments(journalId);
    }
  };

  const handleAddComment = async (e, journalId) => {
    e.preventDefault();
    const text = (commentInputs[journalId] || '').trim();
    if (!text || !user) return;

    try {
      await api.post(`/comments?userId=${user.id}&journalId=${journalId}`, {
        content: text,
      });
      setCommentInputs((prev) => ({ ...prev, [journalId]: '' }));
      fetchComments(journalId);
    } catch {
      setError('Yorum eklenemedi.');
    }
  };

  const handleDeleteComment = async (journalId, commentId) => {
    try {
      await api.delete(`/comments/${commentId}`);
      fetchComments(journalId);
    } catch {
      setError('Yorum silinemedi.');
    }
  };

  const filteredJournals = journals.filter((j) => {
    const q = search.toLocaleLowerCase('tr-TR');
    return (
      (j.title || '').toLocaleLowerCase('tr-TR').includes(q) ||
      (j.countryName || '').toLocaleLowerCase('tr-TR').includes(q) ||
      (j.city || '').toLocaleLowerCase('tr-TR').includes(q) ||
      (j.notes || '').toLocaleLowerCase('tr-TR').includes(q)
    );
  });

  return (
    <div>
      {user ? (
        <div className="card">
          <h2 style={{ marginBottom: '0.75rem' }}>
            {editingId ? 'Günlüğü Düzenle' : 'Yeni Seyahat Günlüğü Ekle'}
          </h2>
          <form onSubmit={handleSubmit}>
            <input
              type="text"
              placeholder="Başlık (ör: Roma'da 3 Gün)"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.75rem' }}>
              <input
                type="text"
                placeholder="Ülke seçin..."
                value={countryName}
                readOnly
                onClick={() => setModalType('country')}
                style={{ cursor: 'pointer' }}
              />
              <input
                type="text"
                placeholder={countryName ? `${countryName} şehri seçin...` : 'Önce ülke seçin'}
                value={city}
                readOnly
                onClick={() => setModalType(countryName ? 'city' : 'country')}
                style={{ cursor: 'pointer', opacity: countryName ? 1 : 0.6 }}
              />
              <input
                type="date"
                value={visitDate}
                onChange={(e) => setVisitDate(e.target.value)}
              />
            </div>
            <input
              type="url"
              placeholder="Fotoğraf URL (opsiyonel)"
              value={photoUrl}
              onChange={(e) => setPhotoUrl(e.target.value)}
            />
            <textarea
              rows="4"
              placeholder="Gezi notlarını, deneyimlerini ve önerilerini yaz..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              required
            />
            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                marginBottom: '1rem',
                cursor: 'pointer',
              }}
            >
              <input
                type="checkbox"
                checked={isPublic}
                onChange={(e) => setIsPublic(e.target.checked)}
                style={{ width: 'auto', marginBottom: 0 }}
              />
              Herkese açık olarak yayınla
            </label>
            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <button type="submit" className="btn">
                {editingId ? 'Değişiklikleri Kaydet' : 'Günlüğü Yayınla'}
              </button>
              {editingId && (
                <button type="button" className="btn btn-outline" onClick={resetForm}>
                  İptal
                </button>
              )}
            </div>
          </form>
        </div>
      ) : (
        <div className="card" style={{ borderColor: '#38bdf8' }}>
          Yeni seyahat günlüğü eklemek ve yorum yapmak için sağ üstten <strong>Giriş / Kayıt</strong> yapmalısın.
        </div>
      )}

      <div className="card" style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button
            className={`btn ${viewMode === 'public' ? '' : 'btn-outline'}`}
            onClick={() => setViewMode('public')}
          >
            Herkese Açık
          </button>
          {user && (
            <button
              className={`btn ${viewMode === 'mine' ? '' : 'btn-outline'}`}
              onClick={() => setViewMode('mine')}
            >
              Benim Günlüklerim
            </button>
          )}
        </div>
        <input
          type="text"
          placeholder="Günlüklerde ara (başlık, ülke, şehir)..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ marginBottom: 0, flex: 1, minWidth: '220px' }}
        />
      </div>

      {error && (
        <div className="card" style={{ background: '#7f1d1d', borderColor: '#ef4444' }}>
          {error}
        </div>
      )}

      {loading ? (
        <div className="card">Yükleniyor...</div>
      ) : filteredJournals.length === 0 ? (
        <div className="card">Henüz seyahat günlüğü bulunmuyor.</div>
      ) : (
        filteredJournals.map((j) => {
          const canManage = user && (!j.user?.id || j.user.id === user.id);
          const comments = commentsByJournal[j.id] || [];
          const journalPublic = j.public ?? j.isPublic ?? true;

          return (
            <div key={j.id} className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem' }}>
                <div>
                  <h3>
                    {j.title}{' '}
                    {!journalPublic && (
                      <span style={{ fontSize: '0.75rem', color: '#facc15', fontWeight: 500 }}>
                        (Sadece Ben)
                      </span>
                    )}
                  </h3>
                  <p style={{ color: '#94a3b8', fontSize: '0.9rem', marginBottom: '0.75rem' }}>
                    {[j.city, j.countryName].filter(Boolean).join(', ')}
                    {j.visitDate ? ` • ${String(j.visitDate).slice(0, 10)}` : ''}
                    {j.user?.username ? ` • Yazar: ${j.user.username}` : ''}
                  </p>
                </div>
                {canManage && (
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <button className="btn btn-outline" onClick={() => handleEdit(j)}>
                      Düzenle
                    </button>
                    <button className="btn btn-danger" onClick={() => handleDelete(j.id)}>
                      Sil
                    </button>
                  </div>
                )}
              </div>

              {j.photoUrl && (
                <img
                  src={j.photoUrl}
                  alt={j.title}
                  style={{
                    width: '100%',
                    maxHeight: '320px',
                    objectFit: 'cover',
                    borderRadius: '8px',
                    marginBottom: '0.75rem',
                  }}
                />
              )}

              <p style={{ whiteSpace: 'pre-line', marginBottom: '1rem' }}>{j.notes}</p>

              <button className="btn btn-outline" onClick={() => toggleComments(j.id)}>
                {openComments[j.id] ? 'Yorumları Gizle' : 'Yorumları Göster'}
              </button>

              {openComments[j.id] && (
                <div style={{ marginTop: '1rem', paddingTop: '1rem', borderTop: '1px solid #334155' }}>
                  {comments.length === 0 ? (
                    <p style={{ color: '#94a3b8', marginBottom: '0.75rem' }}>Henüz yorum yapılmamış.</p>
                  ) : (
                    comments.map((c) => (
                      <div
                        key={c.id}
                        style={{
                          background: '#0f172a',
                          padding: '0.75rem',
                          borderRadius: '8px',
                          marginBottom: '0.5rem',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: '0.75rem',
                        }}
                      >
                        <div>
                          <strong style={{ color: '#38bdf8', fontSize: '0.9rem' }}>
                            {c.user?.username || 'Kullanıcı'}
                          </strong>
                          <p>{c.content}</p>
                        </div>
                        {user && (!c.user?.id || c.user.id === user.id) && (
                          <button
                            className="btn btn-danger"
                            style={{ padding: '0.3rem 0.65rem', fontSize: '0.8rem' }}
                            onClick={() => handleDeleteComment(j.id, c.id)}
                          >
                            Sil
                          </button>
                        )}
                      </div>
                    ))
                  )}

                  {user && (
                    <form
                      onSubmit={(e) => handleAddComment(e, j.id)}
                      style={{ display: 'flex', gap: '0.5rem', marginTop: '0.75rem' }}
                    >
                      <input
                        type="text"
                        placeholder="Yorum yaz..."
                        value={commentInputs[j.id] || ''}
                        onChange={(e) =>
                          setCommentInputs((prev) => ({ ...prev, [j.id]: e.target.value }))
                        }
                        style={{ marginBottom: 0 }}
                        required
                      />
                      <button type="submit" className="btn">
                        Gönder
                      </button>
                    </form>
                  )}
                </div>
              )}
            </div>
          );
        })
      )}

      <LocationModal
        isOpen={modalType === 'country'}
        title="Ülke Seç"
        items={countryItems}
        onSelect={handleSelectCountry}
        onClose={() => setModalType(null)}
      />

      <LocationModal
        isOpen={modalType === 'city'}
        title={`${countryName} - Şehir Seç`}
        items={cityItems}
        onSelect={handleSelectCity}
        onClose={() => setModalType(null)}
      />
    </div>
  );
}