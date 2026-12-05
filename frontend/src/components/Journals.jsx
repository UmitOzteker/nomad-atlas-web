import { useState, useEffect, useMemo, useCallback } from 'react';
import api, { BACKEND_ORIGIN } from '../api';
import LocationModal from './LocationModal';
import { loadLocationLib, getCountryCitiesOnly } from '../utils/destinationService';

const getTurkishCountryName = (isoCode, fallback) => {
  try {
    const dn = new Intl.DisplayNames(['tr'], { type: 'region' });
    return dn.of(isoCode) || fallback;
  } catch {
    return fallback;
  }
};

const EMPTY_FORM = {
  title: '',
  countryName: '',
  city: '',
  visitDate: '',
  photoUrl: '',
  notes: '',
  isPublic: true,
};

export default function Journals({ user, prefillLocation, onClearPrefill }) {
  const [viewMode, setViewMode] = useState('public');
  const [journals, setJournals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortMode, setSortMode] = useState('new'); // 'new' | 'liked'
  const [likePendingId, setLikePendingId] = useState(null);

  // Yazma / Düzenleme stüdyosu
  const [composerOpen, setComposerOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [countryCode, setCountryCode] = useState('');
  const [saving, setSaving] = useState(false);

  // Konum modalı
  const [modalType, setModalType] = useState(null);
  const [countryItems, setCountryItems] = useState([]);
  const [cityItems, setCityItems] = useState([]);

  // Yorumlar
  const [openCommentsId, setOpenCommentsId] = useState(null);
  const [commentsByJournal, setCommentsByJournal] = useState({});
  const [commentInputs, setCommentInputs] = useState({});
  const [commentSavingId, setCommentSavingId] = useState(null);

  const fetchJournals = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const endpoint =
        viewMode === 'mine' && user?.id ? '/journals/me' : '/journals/public';
      const res = await api.get(endpoint);
      const list = Array.isArray(res.data) ? res.data : [];
      list.sort((a, b) => (b.id || 0) - (a.id || 0));
      setJournals(list);
    } catch {
      setError('Günlükler yüklenemedi. Backend bağlantısını kontrol et.');
    } finally {
      setLoading(false);
    }
  }, [viewMode, user?.id]);

  useEffect(() => {
    fetchJournals();
  }, [fetchJournals]);

  // Şehir detayından "Günlük Yaz" ile gelindiyse formu otomatik doldurup aç
  useEffect(() => {
    if (!prefillLocation) return;
    setEditingId(null);
    setForm((prev) => ({
      ...EMPTY_FORM,
      ...prev,
      countryName: prefillLocation.countryName || '',
      city: prefillLocation.city || '',
      title: prefillLocation.city
        ? `${prefillLocation.city} Gezi Notlarım`
        : prefillLocation.countryName
        ? `${prefillLocation.countryName} Yolculuğum`
        : '',
    }));
    setCountryCode(prefillLocation.countryCode || '');
    if (user?.id) setComposerOpen(true);
    onClearPrefill?.();
  }, [prefillLocation, onClearPrefill, user?.id]);

  const openCountryModal = async () => {
    setModalType('country');
    if (countryItems.length > 0) return;
    const { Country } = await loadLocationLib();
    const list = Country.getAllCountries()
      .map((c) => ({
        id: c.isoCode,
        label: getTurkishCountryName(c.isoCode, c.name),
        altLabel: c.name,
        code: c.isoCode,
      }))
      .sort((a, b) => a.label.localeCompare(b.label, 'tr-TR'));
    setCountryItems(list);
  };

  const openCityModal = async () => {
    if (!countryCode) {
      openCountryModal();
      return;
    }
    setModalType('city');
    const cities = await getCountryCitiesOnly(countryCode);
    setCityItems(cities);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!user?.id) return;

    setSaving(true);
    setError('');
    try {
      const payload = {
        title: form.title.trim(),
        countryName: form.countryName.trim(),
        city: form.city.trim(),
        visitDate: form.visitDate || null,
        photoUrl: form.photoUrl.trim(),
        notes: form.notes.trim(),
        isPublic: form.isPublic,
      };

      if (editingId) {
        await api.put(`/journals/${editingId}`, payload);
      } else {
        await api.post('/journals', payload);
      }

      setForm(EMPTY_FORM);
      setCountryCode('');
      setEditingId(null);
      setComposerOpen(false);
      await fetchJournals();
    } catch {
      setError('Günlük kaydedilemedi. Alanları ve sunucu bağlantısını kontrol et.');
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (journal) => {
    setEditingId(journal.id);
    setForm({
      title: journal.title || '',
      countryName: journal.countryName || '',
      city: journal.city || '',
      visitDate: journal.visitDate ? String(journal.visitDate).slice(0, 10) : '',
      photoUrl: journal.photoUrl || '',
      notes: journal.notes || '',
      isPublic: journal.isPublic ?? journal.public ?? true,
    });
    setComposerOpen(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (id) => {
    setError('');
    try {
      await api.delete(`/journals/${id}`);
      setJournals((prev) => prev.filter((j) => j.id !== id));
    } catch {
      setError('Günlük silinemedi.');
    }
  };

  const loadComments = async (journalId) => {
    try {
      const res = await api.get(`/comments/journal/${journalId}`);
      const list = Array.isArray(res.data) ? res.data : [];
      setCommentsByJournal((prev) => ({ ...prev, [journalId]: list }));
      setJournals((prev) =>
        prev.map((j) => (j.id === journalId ? { ...j, commentCount: list.length } : j))
      );
    } catch {
      setCommentsByJournal((prev) => ({
        ...prev,
        [journalId]: prev[journalId] || [],
      }));
    }
  };

  const toggleComments = async (journalId) => {
    if (openCommentsId === journalId) {
      setOpenCommentsId(null);
      return;
    }
    setOpenCommentsId(journalId);
    await loadComments(journalId);
  };

  const handleAddComment = async (e, journalId) => {
    e.preventDefault();
    if (!user?.id) return;
    const text = (commentInputs[journalId] || '').trim();
    if (!text) return;

    setCommentSavingId(journalId);
    setError('');
    try {
      await api.post(`/comments?journalId=${journalId}`, { content: text });
      setCommentInputs((prev) => ({ ...prev, [journalId]: '' }));
      await loadComments(journalId);
    } catch {
      setError('Yorum gönderilemedi.');
    } finally {
      setCommentSavingId(null);
    }
  };

  const handleDeleteComment = async (journalId, commentId) => {
    try {
      await api.delete(`/comments/${commentId}`);
      await loadComments(journalId);
    } catch {
      setError('Yorum silinemedi.');
    }
  };

  // Beğen / beğeniyi geri al: sunucunun döndürdüğü sayıyla kartı günceller
  const handleToggleLike = async (journalId) => {
    if (!user?.id) {
      setError('Günlükleri beğenmek için giriş yapmalısın.');
      return;
    }
    setLikePendingId(journalId);
    try {
      const res = await api.post(`/journals/${journalId}/like`);
      setJournals((prev) =>
        prev.map((j) =>
          j.id === journalId
            ? { ...j, likedByMe: res.data.liked, likeCount: res.data.likeCount }
            : j
        )
      );
    } catch {
      setError('Beğeni kaydedilemedi.');
    } finally {
      setLikePendingId(null);
    }
  };

  const filteredJournals = useMemo(() => {
    const q = searchQuery.trim().toLocaleLowerCase('tr-TR');
    const list = !q
      ? [...journals]
      : journals.filter((j) =>
          [j.title, j.city, j.countryName, j.notes, j.user?.username]
            .filter(Boolean)
            .some((val) => String(val).toLocaleLowerCase('tr-TR').includes(q))
        );
    if (sortMode === 'liked') {
      list.sort((a, b) => (b.likeCount || 0) - (a.likeCount || 0) || (b.id || 0) - (a.id || 0));
    }
    return list;
  }, [journals, searchQuery, sortMode]);

  const uniqueCountryCount = useMemo(
    () => new Set(journals.map((j) => j.countryName).filter(Boolean)).size,
    [journals]
  );

  return (
    <div>
      {/* EDİTORYAL BAŞLIK */}
      <div className="berry-page-head">
        <div>
          <span className="berry-kicker">Gezgin Defteri</span>
          <h1 className="berry-page-title">Seyahat Günlükleri</h1>
          <p className="berry-page-sub">
            Gittiğin şehirlerden fotoğraflı anılarını sakla, toplulukla paylaş ve diğer gezginlerin
            rotalarına yorum bırak.
          </p>
        </div>

        <div className="berry-head-metrics">
          <span className="berry-metric-pill">
            <strong>{journals.length}</strong> günlük
          </span>
          <span className="berry-metric-pill">
            <strong>{uniqueCountryCount}</strong> ülke
          </span>
          {user && (
            <button
              type="button"
              className="btn"
              onClick={() => {
                if (composerOpen && editingId) {
                  setEditingId(null);
                  setForm(EMPTY_FORM);
                }
                setComposerOpen((prev) => !prev);
              }}
            >
              {composerOpen ? 'Kapat ×' : '+ Yeni Günlük Yaz'}
            </button>
          )}
        </div>
      </div>

      {error && <div className="berry-alert">{error}</div>}

      {/* AÇILIR-KAPANIR BERRY CAM YAZMA STÜDYOSU */}
      {user && composerOpen && (
        <form className="berry-composer" onSubmit={handleSubmit}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '0.75rem',
              marginBottom: '1.25rem',
              flexWrap: 'wrap',
            }}
          >
            <div>
              <span className="berry-kicker" style={{ marginBottom: '0.15rem' }}>
                {editingId ? 'Günlüğü Güncelle' : 'Yeni Anı'}
              </span>
              <h2 style={{ fontSize: '1.55rem' }}>
                {editingId ? 'Notlarını düzenle' : 'Yolculuğunu kaleme al'}
              </h2>
            </div>

            {editingId && (
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => {
                  setEditingId(null);
                  setForm(EMPTY_FORM);
                  setComposerOpen(false);
                }}
              >
                Düzenlemeyi İptal Et
              </button>
            )}
          </div>

          <input
            type="text"
            placeholder="Başlık (örn. Zürih Gölü Kıyısında Bir Sabah)"
            value={form.title}
            onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
            required
          />

          <div className="berry-composer-grid">
            <input
              type="text"
              placeholder="Ülke seçin..."
              value={form.countryName}
              readOnly
              onClick={openCountryModal}
              style={{ cursor: 'pointer', marginBottom: 0 }}
              required
            />
            <input
              type="text"
              placeholder={form.countryName ? `${form.countryName} şehri seçin...` : 'Şehir seçin...'}
              value={form.city}
              onChange={(e) => setForm((p) => ({ ...p, city: e.target.value }))}
              onClick={() => countryCode && openCityModal()}
              style={{ marginBottom: 0 }}
              required
            />
            <input
              type="date"
              value={form.visitDate}
              onChange={(e) => setForm((p) => ({ ...p, visitDate: e.target.value }))}
              style={{ marginBottom: 0 }}
            />
          </div>

          <input
            type="url"
            placeholder="Kapak fotoğrafı URL'si (isteğe bağlı — yapıştırınca önizleme açılır)"
            value={form.photoUrl}
            onChange={(e) => setForm((p) => ({ ...p, photoUrl: e.target.value }))}
            style={{ marginTop: '0.85rem' }}
          />

          {form.photoUrl.trim() && (
            <div className="berry-composer-preview">
              <img src={form.photoUrl.trim()} alt="Kapak önizleme" />
              <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                <strong style={{ color: 'var(--text-primary)', display: 'block', marginBottom: '0.2rem' }}>
                  Kapak Önizlemesi
                </strong>
                Fotoğrafın günlük akışında organik çerçeveyle bu şekilde görünecek.
              </div>
            </div>
          )}

          <textarea
            rows={4}
            placeholder="Gördüğün yerler, denediğin yemekler, bir dahaki sefere unutmak istemediğin küçük ipuçları..."
            value={form.notes}
            onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
            required
          />

          <div className="berry-composer-footer">
            <div className="berry-segmented" role="group" aria-label="Görünürlük">
              <button
                type="button"
                className={`berry-seg-btn ${form.isPublic ? 'active' : ''}`}
                onClick={() => setForm((p) => ({ ...p, isPublic: true }))}
              >
                Herkese Açık
              </button>
              <button
                type="button"
                className={`berry-seg-btn ${!form.isPublic ? 'active' : ''}`}
                onClick={() => setForm((p) => ({ ...p, isPublic: false }))}
              >
                Sadece Bana Özel
              </button>
            </div>

            <button type="submit" className="btn" disabled={saving}>
              {saving ? 'Kaydediliyor...' : editingId ? 'Değişiklikleri Kaydet' : 'Günlüğü Yayınla →'}
            </button>
          </div>
        </form>
      )}

      {/* SEKMELER & CANLI ARAMA KAPSÜLÜ */}
      <div className="berry-toolbar">
        <div className="berry-segmented" role="tablist">
          <button
            type="button"
            className={`berry-seg-btn ${viewMode === 'public' ? 'active' : ''}`}
            onClick={() => setViewMode('public')}
          >
            Topluluk Akışı
          </button>
          {user && (
            <button
              type="button"
              className={`berry-seg-btn ${viewMode === 'mine' ? 'active' : ''}`}
              onClick={() => setViewMode('mine')}
            >
              Benim Günlüklerim
            </button>
          )}
        </div>

        <div className="berry-segmented" role="group" aria-label="Sıralama">
          <button
            type="button"
            className={`berry-seg-btn ${sortMode === 'new' ? 'active' : ''}`}
            onClick={() => setSortMode('new')}
          >
            En Yeni
          </button>
          <button
            type="button"
            className={`berry-seg-btn ${sortMode === 'liked' ? 'active' : ''}`}
            onClick={() => setSortMode('liked')}
          >
            ♥ En Beğenilen
          </button>
        </div>

        <input
          type="search"
          className="berry-search-pill"
          placeholder="Şehir, ülke veya başlık ara..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
      </div>

      {/* GÜNLÜK AKIŞI */}
      {loading ? (
        <div className="berry-journal-feed">
          <div className="skeleton-box" style={{ height: '240px' }} />
          <div className="skeleton-box" style={{ height: '240px' }} />
        </div>
      ) : filteredJournals.length === 0 ? (
        <div className="berry-empty-glass">
          <h3 style={{ fontSize: '1.45rem' }}>
            {searchQuery
              ? 'Aramana uygun günlük bulunamadı'
              : viewMode === 'mine'
              ? 'Henüz kendi günlüğünü eklemedin'
              : 'Henüz paylaşılmış günlük yok'}
          </h3>
          <p style={{ color: 'var(--text-secondary)', maxWidth: '420px', fontSize: '0.92rem' }}>
            {user
              ? 'İlk gezi notunu ekleyerek hem kendi pasaportunu oluştur hem de diğer gezginlere ilham ver.'
              : 'Kendi seyahat günlüklerini yazmak ve yorum yapmak için üst menüden giriş yapabilirsin.'}
          </p>
          {user && !composerOpen && (
            <button
              type="button"
              className="btn"
              style={{ marginTop: '0.5rem' }}
              onClick={() => setComposerOpen(true)}
            >
              + İlk Günlüğü Yaz
            </button>
          )}
        </div>
      ) : (
        <div className="berry-journal-feed">
          {filteredJournals.map((journal) => {
            const isOwner = user?.id && journal.user?.id === user.id;
            const isPublic = journal.isPublic ?? journal.public ?? true;
            const commentsOpen = openCommentsId === journal.id;
            const comments = commentsByJournal[journal.id] || [];

            return (
              <article key={journal.id} className="berry-journal-entry">
                <div className={`berry-journal-layout ${journal.photoUrl ? '' : 'no-photo'}`}>
                  {journal.photoUrl && (
                    <div className="berry-journal-photo-wrap">
                      <img src={journal.photoUrl} alt={journal.title} loading="lazy" />
                    </div>
                  )}

                  <div className="berry-journal-content">
                    <div className="dest-journal-meta">
                      <span className="dest-journal-loc">
                        📍 {[journal.city, journal.countryName].filter(Boolean).join(', ')}
                      </span>
                      {journal.visitDate && (
                        <span>· {String(journal.visitDate).slice(0, 10)}</span>
                      )}
                      {journal.user?.username && (
                        <span className="dest-journal-author">@{journal.user.username}</span>
                      )}
                      {!isPublic && <span className="dest-journal-private">Özel</span>}
                    </div>

                    <h3 className="dest-journal-title">{journal.title}</h3>
                    <p className="dest-journal-notes">{journal.notes}</p>

                    <div className="berry-journal-actions">
                      <div className="berry-journal-social">
                        <button
                          type="button"
                          className={`berry-like-btn ${journal.likedByMe ? 'liked' : ''}`}
                          aria-pressed={Boolean(journal.likedByMe)}
                          title={user ? (journal.likedByMe ? 'Beğeniyi geri al' : 'Beğen') : 'Beğenmek için giriş yap'}
                          disabled={likePendingId === journal.id}
                          onClick={() => handleToggleLike(journal.id)}
                        >
                          <span aria-hidden="true">{journal.likedByMe ? '♥' : '♡'}</span>
                          {journal.likeCount || 0}
                        </button>
                        <button
                          type="button"
                          className="btn btn-outline"
                          style={{ padding: '0.45rem 1.05rem', fontSize: '0.82rem' }}
                          onClick={() => toggleComments(journal.id)}
                        >
                          {commentsOpen
                            ? `Yorumları Gizle (${comments.length})`
                            : `Yorumlar (${journal.commentCount ?? comments.length})`}
                        </button>
                        {isPublic && (
                          <a
                            className="berry-share-link"
                            href={`${BACKEND_ORIGIN}/gunluk/${journal.id}`}
                            target="_blank"
                            rel="noreferrer"
                            title="Sunucu tarafında render edilen, paylaşılabilir sayfa"
                          >
                            Paylaşılabilir sayfa ↗
                          </a>
                        )}
                      </div>

                      {isOwner && (
                        <div style={{ display: 'flex', gap: '0.45rem' }}>
                          <button
                            type="button"
                            className="btn btn-outline"
                            style={{ padding: '0.42rem 0.95rem', fontSize: '0.8rem' }}
                            onClick={() => handleEdit(journal)}
                          >
                            Düzenle
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger"
                            style={{ padding: '0.42rem 0.95rem', fontSize: '0.8rem' }}
                            onClick={() => handleDelete(journal.id)}
                          >
                            Sil
                          </button>
                        </div>
                      )}
                    </div>

                    {commentsOpen && (
                      <div className="dest-comments-box" style={{ marginTop: '1rem' }}>
                        {comments.length === 0 ? (
                          <p
                            style={{
                              color: 'var(--text-muted)',
                              fontSize: '0.86rem',
                              marginBottom: '0.75rem',
                            }}
                          >
                            Henüz yorum yok. İlk yorumu sen bırakabilirsin.
                          </p>
                        ) : (
                          <div className="dest-comments-list">
                            {comments.map((c) => {
                              // Yorumu yazan, günlüğün sahibi ya da yönetici silebilir (backend de aynı kuralı uygular)
                              const canDelete =
                                user?.id && (c.user?.id === user.id || isOwner || user.role === 'ADMIN');
                              return (
                                <div key={c.id} className="dest-comment-item">
                                  <div style={{ flex: 1 }}>
                                    <div
                                      style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '0.5rem',
                                        marginBottom: '0.15rem',
                                      }}
                                    >
                                      <strong
                                        style={{ fontSize: '0.84rem', color: 'var(--accent-primary)' }}
                                      >
                                        @{c.user?.username || 'gezgin'}
                                      </strong>
                                      {c.createdAt && (
                                        <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                                          {String(c.createdAt).slice(0, 10)}
                                        </span>
                                      )}
                                    </div>
                                    <p style={{ fontSize: '0.89rem', color: 'var(--text-primary)' }}>
                                      {c.content}
                                    </p>
                                  </div>

                                  {canDelete && (
                                    <button
                                      type="button"
                                      className="berry-todo-del"
                                      title="Yorumu sil"
                                      onClick={() => handleDeleteComment(journal.id, c.id)}
                                    >
                                      ×
                                    </button>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}

                        {user ? (
                          <form
                            className="dest-comment-form"
                            onSubmit={(e) => handleAddComment(e, journal.id)}
                          >
                            <input
                              type="text"
                              placeholder="Bu günlük hakkında bir not bırak..."
                              value={commentInputs[journal.id] || ''}
                              onChange={(e) =>
                                setCommentInputs((prev) => ({
                                  ...prev,
                                  [journal.id]: e.target.value,
                                }))
                              }
                              style={{ marginBottom: 0 }}
                              required
                            />
                            <button
                              type="submit"
                              className="btn"
                              disabled={commentSavingId === journal.id}
                            >
                              {commentSavingId === journal.id ? '...' : 'Gönder'}
                            </button>
                          </form>
                        ) : (
                          <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                            Yorum eklemek için giriş yapmalısın.
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <LocationModal
        isOpen={modalType === 'country'}
        title="Ülke Seç"
        items={countryItems}
        onSelect={(item) => {
          setForm((p) => ({ ...p, countryName: item.label, city: '' }));
          setCountryCode(item.code || '');
          setCityItems([]);
          setModalType(null);
        }}
        onClose={() => setModalType(null)}
      />

      <LocationModal
        isOpen={modalType === 'city'}
        title={`${form.countryName} — Şehir Seç`}
        items={cityItems}
        onSelect={(item) => {
          setForm((p) => ({ ...p, city: item.label }));
          setModalType(null);
        }}
        onClose={() => setModalType(null)}
      />
    </div>
  );
}