import { useState, useEffect, useCallback } from 'react';
import api from '../api';
import ScrollReveal from './ScrollReveal';

const normalizeText = (value) =>
  (value || '')
    .toLocaleLowerCase('tr-TR')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ı/g, 'i')
    .trim();

const matchesAnyTarget = (fieldValue, targets) => {
  const normField = normalizeText(fieldValue);
  if (!normField) return false;
  return targets.some((t) => {
    const normTarget = normalizeText(t);
    return (
      normTarget &&
      (normField === normTarget ||
        normField.includes(normTarget) ||
        normTarget.includes(normField))
    );
  });
};

export default function DestinationJournals({ destination, user, onNavigate }) {
  const { type, cityName, englishName, countryName, countryAltName } = destination;
  const placeTitle = type === 'city' ? cityName : countryName;

  const [journals, setJournals] = useState([]);
  const [showingCountryFallback, setShowingCountryFallback] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [commentsByJournal, setCommentsByJournal] = useState({});
  const [commentInputs, setCommentInputs] = useState({});
  const [submittingId, setSubmittingId] = useState(null);

  const fetchCommentsForJournal = useCallback(async (journalId) => {
    try {
      const res = await api.get(`/comments/journal/${journalId}`);
      setCommentsByJournal((prev) => ({
        ...prev,
        [journalId]: Array.isArray(res.data) ? res.data : [],
      }));
    } catch {
      setCommentsByJournal((prev) => ({
        ...prev,
        [journalId]: prev[journalId] || [],
      }));
    }
  }, []);

  useEffect(() => {
    let active = true;

    const loadJournals = async () => {
      setLoading(true);
      setError('');
      setShowingCountryFallback(false);

      try {
        const requests = [api.get('/journals/public')];
        if (user?.id) {
          requests.push(api.get(`/journals/user/${user.id}`));
        }

        const results = await Promise.allSettled(requests);
        const mergedMap = new Map();

        results.forEach((res) => {
          if (res.status === 'fulfilled' && Array.isArray(res.value?.data)) {
            res.value.data.forEach((j) => {
              if (j?.id != null) mergedMap.set(j.id, j);
            });
          }
        });

        const allJournals = Array.from(mergedMap.values()).sort((a, b) => (b.id || 0) - (a.id || 0));

        const cityTargets = [cityName, englishName].filter(Boolean);
        const countryTargets = [countryName, countryAltName].filter(Boolean);

        let filtered = [];
        let fallbackUsed = false;

        if (type === 'city') {
          filtered = allJournals.filter((j) => matchesAnyTarget(j.city, cityTargets));
          if (filtered.length === 0 && countryTargets.length > 0) {
            const countryMatches = allJournals.filter((j) =>
              matchesAnyTarget(j.countryName, countryTargets)
            );
            if (countryMatches.length > 0) {
              filtered = countryMatches;
              fallbackUsed = true;
            }
          }
        } else {
          filtered = allJournals.filter((j) =>
            matchesAnyTarget(j.countryName, countryTargets)
          );
        }

        if (!active) return;
        setJournals(filtered);
        setShowingCountryFallback(fallbackUsed);

        // Listelenen günlüklerin yorumlarını paralel çek
        await Promise.all(filtered.map((j) => fetchCommentsForJournal(j.id)));
      } catch {
        if (active) setError('Günlükler yüklenirken bir sorun oluştu.');
      } finally {
        if (active) setLoading(false);
      }
    };

    loadJournals();
    return () => {
      active = false;
    };
  }, [type, cityName, englishName, countryName, countryAltName, user?.id, fetchCommentsForJournal]);

  const handleAddComment = async (e, journalId) => {
    e.preventDefault();
    if (!user?.id) return;

    const text = (commentInputs[journalId] || '').trim();
    if (!text) return;

    setSubmittingId(journalId);
    setError('');
    try {
      await api.post(`/comments?userId=${user.id}&journalId=${journalId}`, {
        content: text,
      });
      setCommentInputs((prev) => ({ ...prev, [journalId]: '' }));
      await fetchCommentsForJournal(journalId);
    } catch {
      setError('Yorum gönderilemedi. Backend bağlantısını kontrol et.');
    } finally {
      setSubmittingId(null);
    }
  };

  const handleDeleteComment = async (journalId, commentId) => {
    try {
      await api.delete(`/comments/${commentId}`);
      await fetchCommentsForJournal(journalId);
    } catch {
      setError('Yorum silinemedi.');
    }
  };

  return (
    <section id="bolum-gunlukler" className="apple-section">
      <ScrollReveal>
        <div className="apple-gallery-header">
          <div>
            <span className="section-eyebrow">TOPLULUK DENEYİMLERİ & YORUMLAR</span>
            <h2 className="apple-section-title">{placeTitle} gezgin günlükleri.</h2>
            <p style={{ color: 'var(--text-secondary)', marginTop: '0.35rem', maxWidth: '640px' }}>
              {showingCountryFallback
                ? `${cityName} için henüz günlük paylaşılmamış; ${countryName} genelindeki gezgin notlarını inceleyip yorum bırakabilirsin.`
                : `${placeTitle} rotasını ziyaret eden gezginlerin notlarını oku, sorularını ve yorumlarını paylaş.`}
            </p>
          </div>
          <button
            type="button"
            className="btn"
            style={{ borderRadius: '999px' }}
            onClick={() => onNavigate('journals')}
          >
            + Yeni Günlük Paylaş
          </button>
        </div>
      </ScrollReveal>

      {error && (
        <div className="card" style={{ background: '#fef2f2', color: '#b91c1c', borderColor: '#fecaca' }}>
          {error}
        </div>
      )}

      {loading ? (
        <div className="card">Gezgin günlükleri ve yorumlar yükleniyor...</div>
      ) : journals.length === 0 ? (
        <ScrollReveal>
          <div className="dest-journal-empty">
            <div>
              <h3>{placeTitle} için henüz günlük yazılmamış</h3>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.94rem', marginTop: '0.3rem' }}>
                Bu rotaya gittiysen ilk gezi notunu ve fotoğraflarını paylaşarak diğer gezginlere rehber ol.
              </p>
            </div>
            <button
              type="button"
              className="btn"
              onClick={() => onNavigate(user ? 'journals' : 'auth')}
            >
              {user ? 'İlk Günlüğü Sen Yaz →' : 'Giriş Yap ve Günlük Yaz →'}
            </button>
          </div>
        </ScrollReveal>
      ) : (
        <div className="dest-journal-list">
          {journals.map((journal, idx) => {
            const comments = commentsByJournal[journal.id] || [];
            const isPublic = journal.isPublic ?? journal.public ?? true;

            return (
              <ScrollReveal key={journal.id} delay={idx * 70} variant="up">
                <article className="dest-journal-card">
                  {journal.photoUrl && (
                    <div className="dest-journal-media">
                      <img src={journal.photoUrl} alt={journal.title} loading="lazy" />
                    </div>
                  )}

                  <div className="dest-journal-body">
                    <div className="dest-journal-meta">
                      <span className="dest-journal-loc">
                        📍 {[journal.city, journal.countryName].filter(Boolean).join(', ')}
                      </span>
                      {journal.visitDate && (
                        <span>• {String(journal.visitDate).slice(0, 10)}</span>
                      )}
                      {journal.user?.username && (
                        <span className="dest-journal-author">@{journal.user.username}</span>
                      )}
                      {!isPublic && <span className="dest-journal-private">Özel Günlük</span>}
                    </div>

                    <h3 className="dest-journal-title">{journal.title}</h3>
                    <p className="dest-journal-notes">{journal.notes}</p>

                    {/* Yorumlar Alanı */}
                    <div className="dest-comments-box">
                      <div className="dest-comments-header">
                        <strong>Yorumlar ({comments.length})</strong>
                      </div>

                      {comments.length === 0 ? (
                        <p style={{ color: 'var(--text-muted)', fontSize: '0.86rem', marginBottom: '0.75rem' }}>
                          Henüz yorum yok. İlk yorumu sen bırak.
                        </p>
                      ) : (
                        <div className="dest-comments-list">
                          {comments.map((c) => {
                            const isOwner = user?.id && c.user?.id === user.id;
                            return (
                              <div key={c.id} className="dest-comment-item">
                                <div style={{ flex: 1 }}>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.15rem' }}>
                                    <strong style={{ fontSize: '0.85rem', color: 'var(--accent-primary)' }}>
                                      @{c.user?.username || 'gezgin'}
                                    </strong>
                                    {c.createdAt && (
                                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                                        {String(c.createdAt).slice(0, 10)}
                                      </span>
                                    )}
                                  </div>
                                  <p style={{ fontSize: '0.9rem', color: 'var(--text-primary)' }}>
                                    {c.content}
                                  </p>
                                </div>

                                {isOwner && (
                                  <button
                                    type="button"
                                    className="btn btn-danger"
                                    style={{ padding: '0.25rem 0.6rem', fontSize: '0.76rem' }}
                                    onClick={() => handleDeleteComment(journal.id, c.id)}
                                  >
                                    Sil
                                  </button>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {user ? (
                        <form
                          onSubmit={(e) => handleAddComment(e, journal.id)}
                          className="dest-comment-form"
                        >
                          <input
                            type="text"
                            placeholder="Bu günlük hakkında yorum yaz..."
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
                            disabled={submittingId === journal.id}
                          >
                            {submittingId === journal.id ? '...' : 'Gönder'}
                          </button>
                        </form>
                      ) : (
                        <div className="dest-comment-login">
                          <span>Yorum yazmak için giriş yapmalısın.</span>
                          <button
                            type="button"
                            className="btn btn-outline"
                            style={{ padding: '0.35rem 0.8rem', fontSize: '0.82rem' }}
                            onClick={() => onNavigate('auth')}
                          >
                            Giriş Yap
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </article>
              </ScrollReveal>
            );
          })}
        </div>
      )}
    </section>
  );
}