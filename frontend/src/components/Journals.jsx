import { useState, useEffect, useMemo, useCallback } from "react";
import api from "../api";
import LocationModal from "./LocationModal";
import {
  loadLocationLib,
  getCountryCitiesOnly,
} from "../utils/destinationService";

const getTurkishCountryName = (isoCode, fallback) => {
  try {
    const dn = new Intl.DisplayNames(["tr"], { type: "region" });
    return dn.of(isoCode) || fallback;
  } catch {
    return fallback;
  }
};

export default function Journals({ user, prefillLocation, onClearPrefill }) {
  const [journals, setJournals] = useState([]);
  const [viewMode, setViewMode] = useState("all"); // 'all' | 'mine'
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [prefillNotice, setPrefillNotice] = useState("");

  // Form state'leri
  const [editingId, setEditingId] = useState(null);
  const [title, setTitle] = useState("");
  const [countryName, setCountryName] = useState("");
  const [countryCode, setCountryCode] = useState("");
  const [city, setCity] = useState("");
  const [visitDate, setVisitDate] = useState(() =>
    new Date().toISOString().slice(0, 10),
  );
  const [photoUrl, setPhotoUrl] = useState("");
  const [notes, setNotes] = useState("");
  const [isPublic, setIsPublic] = useState(true);
  const [saving, setSaving] = useState(false);

  // Konum modalı (lazy-load)
  const [modalType, setModalType] = useState(null);
  const [countryItems, setCountryItems] = useState([]);
  const [cityItems, setCityItems] = useState([]);

  // Yorum state'leri
  const [openCommentsId, setOpenCommentsId] = useState(null);
  const [commentsMap, setCommentsMap] = useState({});
  const [commentInputs, setCommentInputs] = useState({});

  const fetchJournals = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const requests = [api.get("/journals/public")];
      if (user?.id) {
        requests.push(api.get(`/journals/user/${user.id}`));
      }
      const results = await Promise.allSettled(requests);
      const merged = new Map();

      results.forEach((res) => {
        if (res.status === "fulfilled" && Array.isArray(res.value?.data)) {
          res.value.data.forEach((item) => {
            if (item?.id != null) merged.set(item.id, item);
          });
        }
      });

      const sorted = Array.from(merged.values()).sort(
        (a, b) => (b.id || 0) - (a.id || 0),
      );
      setJournals(sorted);
    } catch {
      setError("Günlükler yüklenirken bir hata oluştu.");
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    fetchJournals();
  }, [fetchJournals]);

  // Şehir/ülke detay sayfasından gelen konumu forma otomatik doldur
  useEffect(() => {
    if (!prefillLocation) return;
    const nextCountry = prefillLocation.countryName || "";
    const nextCity = prefillLocation.city || "";
    const nextCode = prefillLocation.countryCode || "";

    setEditingId(null);
    setCountryName(nextCountry);
    setCountryCode(nextCode);
    setCity(nextCity);
    setTitle((prev) =>
      prev.trim() ? prev : `${nextCity || nextCountry} Gezi Notlarım`,
    );
    setPrefillNotice(
      `${[nextCity, nextCountry].filter(Boolean).join(", ")} konumu rehberden otomatik aktarıldı.`,
    );

    if (onClearPrefill) onClearPrefill();
  }, [prefillLocation, onClearPrefill]);

  const openCountryModal = async () => {
    setModalType("country");
    if (countryItems.length > 0) return;

    const { Country } = await loadLocationLib();
    const list = Country.getAllCountries()
      .map((c) => ({
        id: c.isoCode,
        label: getTurkishCountryName(c.isoCode, c.name),
        code: c.isoCode,
      }))
      .sort((a, b) => a.label.localeCompare(b.label, "tr-TR"));
    setCountryItems(list);
  };

  const openCityModal = async () => {
    if (!countryCode) {
      openCountryModal();
      return;
    }
    setModalType("city");
    const cities = await getCountryCitiesOnly(countryCode);
    setCityItems(cities);
  };

  const resetForm = () => {
    setEditingId(null);
    setTitle("");
    setCountryName("");
    setCountryCode("");
    setCity("");
    setVisitDate(new Date().toISOString().slice(0, 10));
    setPhotoUrl("");
    setNotes("");
    setIsPublic(true);
    setPrefillNotice("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!user?.id) {
      setError("Günlük eklemek için giriş yapmalısın.");
      return;
    }
    setSaving(true);
    setError("");
    const payload = {
      title: title.trim(),
      countryName: countryName.trim(),
      city: city.trim(),
      visitDate,
      photoUrl: photoUrl.trim(),
      notes: notes.trim(),
      isPublic,
    };

    try {
      if (editingId) {
        await api.put(`/journals/${editingId}`, payload);
      } else {
        await api.post(`/journals?userId=${user.id}`, payload);
      }
      resetForm();
      await fetchJournals();
    } catch {
      setError("Günlük kaydedilemedi. Tüm alanları kontrol et.");
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (j) => {
    setEditingId(j.id);
    setTitle(j.title || "");
    setCountryName(j.countryName || "");
    setCountryCode("");
    setCity(j.city || "");
    setVisitDate(j.visitDate ? String(j.visitDate).slice(0, 10) : "");
    setPhotoUrl(j.photoUrl || "");
    setNotes(j.notes || "");
    setIsPublic(j.isPublic ?? j.public ?? true);
    setPrefillNotice("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/journals/${id}`);
      await fetchJournals();
    } catch {
      setError("Günlük silinemedi.");
    }
  };

  const fetchComments = async (journalId) => {
    try {
      const res = await api.get(`/comments/journal/${journalId}`);
      setCommentsMap((prev) => ({
        ...prev,
        [journalId]: Array.isArray(res.data) ? res.data : [],
      }));
    } catch {
      setError("Yorumlar yüklenemedi.");
    }
  };

  const toggleComments = (journalId) => {
    if (openCommentsId === journalId) {
      setOpenCommentsId(null);
    } else {
      setOpenCommentsId(journalId);
      fetchComments(journalId);
    }
  };

  const handleAddComment = async (e, journalId) => {
    e.preventDefault();
    if (!user?.id) return;
    const text = (commentInputs[journalId] || "").trim();
    if (!text) return;

    try {
      await api.post(`/comments?userId=${user.id}&journalId=${journalId}`, {
        content: text,
      });
      setCommentInputs((prev) => ({ ...prev, [journalId]: "" }));
      await fetchComments(journalId);
    } catch {
      setError("Yorum eklenemedi.");
    }
  };

  const handleDeleteComment = async (journalId, commentId) => {
    try {
      await api.delete(`/comments/${commentId}`);
      await fetchComments(journalId);
    } catch {
      setError("Yorum silinemedi.");
    }
  };

  // Giriş yapan kullanıcının Gezgin Pasaportu istatistikleri
  const passportStats = useMemo(() => {
    if (!user?.id) return null;
    const mine = journals.filter((j) => j.user?.id === user.id);
    const countries = new Set(
      mine
        .map((j) => (j.countryName || "").trim().toLocaleLowerCase("tr-TR"))
        .filter(Boolean),
    );
    const cities = new Set(
      mine
        .map((j) => (j.city || "").trim().toLocaleLowerCase("tr-TR"))
        .filter(Boolean),
    );
    return {
      total: mine.length,
      countries: countries.size,
      cities: cities.size,
    };
  }, [journals, user?.id]);

  const visibleJournals = useMemo(() => {
    if (viewMode === "mine" && user?.id) {
      return journals.filter((j) => j.user?.id === user.id);
    }
    return journals;
  }, [journals, viewMode, user?.id]);

  return (
    <div>
      {/* Gezgin Pasaportu İstatistikleri */}
      {user && passportStats && (
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-label">Gezgin Pasaportu</div>
            <div className="stat-value">@{user.username}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Gezilen Ülke</div>
            <div className="stat-value">{passportStats.countries} Ülke</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Keşfedilen Şehir</div>
            <div className="stat-value">{passportStats.cities} Şehir</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Paylaşılan Günlük</div>
            <div className="stat-value">{passportStats.total} Not</div>
          </div>
        </div>
      )}

      {/* Yeni Günlük / Düzenleme Formu */}
      {user ? (
        <div className="card">
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "0.5rem",
              marginBottom: "0.85rem",
            }}
          >
            <h2>
              {editingId ? "Günlüğü Düzenle" : "Yeni Seyahat Günlüğü Ekle"}
            </h2>
            {editingId && (
              <button
                type="button"
                className="btn btn-outline"
                onClick={resetForm}
              >
                İptal Et
              </button>
            )}
          </div>

          {prefillNotice && (
            <div
              style={{
                background: "#fff7ed",
                border: "1px solid #fed7aa",
                color: "#c2410c",
                borderRadius: "12px",
                padding: "0.65rem 0.95rem",
                fontSize: "0.86rem",
                fontWeight: 600,
                marginBottom: "0.9rem",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <span>📍 {prefillNotice}</span>
              <button
                type="button"
                onClick={() => setPrefillNotice("")}
                style={{
                  background: "none",
                  border: "none",
                  color: "#c2410c",
                  cursor: "pointer",
                  fontWeight: 700,
                }}
              >
                ✕
              </button>
            </div>
          )}

          {error && (
            <div
              style={{
                background: "#fef2f2",
                border: "1px solid #fecaca",
                color: "#b91c1c",
                borderRadius: "12px",
                padding: "0.65rem 0.95rem",
                fontSize: "0.88rem",
                marginBottom: "0.9rem",
              }}
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <input
              type="text"
              placeholder="Başlık (örn: Roma'da 3 Unutulmaz Gün)"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: "0.75rem",
              }}
            >
              <input
                type="text"
                placeholder="Ülke seçin veya yazın..."
                value={countryName}
                onChange={(e) => {
                  setCountryName(e.target.value);
                  setCountryCode("");
                }}
                onClick={openCountryModal}
                required
              />
              <input
                type="text"
                placeholder="Şehir seçin veya yazın..."
                value={city}
                onChange={(e) => setCity(e.target.value)}
                onClick={() => (countryCode ? openCityModal() : null)}
                required
              />
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1.6fr",
                gap: "0.75rem",
              }}
            >
              <input
                type="date"
                value={visitDate}
                onChange={(e) => setVisitDate(e.target.value)}
                required
              />
              <input
                type="url"
                placeholder="Fotoğraf URL (isteğe bağlı, https://...)"
                value={photoUrl}
                onChange={(e) => setPhotoUrl(e.target.value)}
              />
            </div>

            <textarea
              rows="4"
              placeholder="Gezi deneyimlerini, tavsiyelerini ve unutamadığın anları yaz..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              required
            />

            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: "0.75rem",
              }}
            >
              <label
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "0.5rem",
                  fontSize: "0.9rem",
                  color: "var(--text-secondary)",
                  cursor: "pointer",
                }}
              >
                <input
                  type="checkbox"
                  checked={isPublic}
                  onChange={(e) => setIsPublic(e.target.checked)}
                  style={{ width: "auto", marginBottom: 0 }}
                />
                Herkese açık olarak yayınla (şehir rehberinde ve SSR sayfasında
                görünür)
              </label>

              <button type="submit" className="btn" disabled={saving}>
                {saving
                  ? "Kaydediliyor..."
                  : editingId
                    ? "Değişiklikleri Kaydet"
                    : "Günlüğü Yayınla"}
              </button>
            </div>
          </form>
        </div>
      ) : (
        <div className="card">
          <h3>Topluluk Seyahat Günlükleri</h3>
          <p style={{ color: "var(--text-secondary)", fontSize: "0.92rem" }}>
            Kendi gezi günlüklerini paylaşmak ve yorum yazmak için üst menüden
            giriş yapabilirsin.
          </p>
        </div>
      )}

      {/* Filtre Sekmeleri */}
      {user && (
        <div style={{ display: "flex", gap: "0.5rem", marginBottom: "1rem" }}>
          <button
            type="button"
            className={`btn ${viewMode === "all" ? "" : "btn-outline"}`}
            onClick={() => setViewMode("all")}
          >
            Tüm Günlükler ({journals.length})
          </button>
          <button
            type="button"
            className={`btn ${viewMode === "mine" ? "" : "btn-outline"}`}
            onClick={() => setViewMode("mine")}
          >
            Benim Günlüklerim ({passportStats?.total || 0})
          </button>
        </div>
      )}

      {/* Günlük Listesi */}
      {loading ? (
        <div className="card">Günlükler yükleniyor...</div>
      ) : visibleJournals.length === 0 ? (
        <div className="card">
          Henüz görüntülenecek bir seyahat günlüğü yok.
        </div>
      ) : (
        visibleJournals.map((j) => {
          const isOwner = user?.id && j.user?.id === user.id;
          const pub = j.isPublic ?? j.public ?? true;
          const comments = commentsMap[j.id] || [];

          return (
            <article key={j.id} className="card">
              {j.photoUrl && (
                <img
                  src={j.photoUrl}
                  alt={j.title}
                  style={{
                    width: "100%",
                    maxHeight: "320px",
                    objectFit: "cover",
                    borderRadius: "12px",
                    marginBottom: "1rem",
                  }}
                />
              )}

              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "flex-start",
                  gap: "1rem",
                  flexWrap: "wrap",
                  marginBottom: "0.5rem",
                }}
              >
                <div>
                  <div
                    style={{
                      fontSize: "0.84rem",
                      color: "var(--text-muted)",
                      display: "flex",
                      gap: "0.5rem",
                      flexWrap: "wrap",
                      marginBottom: "0.25rem",
                    }}
                  >
                    <strong style={{ color: "var(--text-primary)" }}>
                      📍 {[j.city, j.countryName].filter(Boolean).join(", ")}
                    </strong>
                    {j.visitDate && (
                      <span>• {String(j.visitDate).slice(0, 10)}</span>
                    )}
                    {j.user?.username && (
                      <span
                        style={{
                          color: "var(--accent-primary)",
                          fontWeight: 600,
                        }}
                      >
                        @{j.user.username}
                      </span>
                    )}
                    {!pub && <span>• Özel</span>}
                  </div>
                  <h3 style={{ fontSize: "1.25rem" }}>{j.title}</h3>
                </div>

                {isOwner && (
                  <div style={{ display: "flex", gap: "0.45rem" }}>
                    <button
                      type="button"
                      className="btn btn-outline"
                      style={{ padding: "0.4rem 0.85rem", fontSize: "0.82rem" }}
                      onClick={() => handleEdit(j)}
                    >
                      Düzenle
                    </button>
                    <button
                      type="button"
                      className="btn btn-danger"
                      style={{ padding: "0.4rem 0.85rem", fontSize: "0.82rem" }}
                      onClick={() => handleDelete(j.id)}
                    >
                      Sil
                    </button>
                  </div>
                )}
              </div>

              <p
                style={{
                  color: "var(--text-secondary)",
                  whiteSpace: "pre-line",
                  marginBottom: "1rem",
                }}
              >
                {j.notes}
              </p>

              {/* Yorumlar Alanı */}
              <div
                style={{
                  borderTop: "1px solid #e2e8f0",
                  paddingTop: "0.85rem",
                }}
              >
                <button
                  type="button"
                  className="btn btn-outline"
                  style={{ padding: "0.38rem 0.85rem", fontSize: "0.84rem" }}
                  onClick={() => toggleComments(j.id)}
                >
                  {openCommentsId === j.id
                    ? "Yorumları Gizle"
                    : "Yorumları Gör / Yaz"}
                </button>

                {openCommentsId === j.id && (
                  <div style={{ marginTop: "0.9rem" }}>
                    {comments.length === 0 ? (
                      <p
                        style={{
                          color: "var(--text-muted)",
                          fontSize: "0.86rem",
                          marginBottom: "0.75rem",
                        }}
                      >
                        Henüz yorum yapılmamış.
                      </p>
                    ) : (
                      <div
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          gap: "0.5rem",
                          marginBottom: "0.85rem",
                        }}
                      >
                        {comments.map((c) => (
                          <div
                            key={c.id}
                            style={{
                              background: "#f8fafc",
                              border: "1px solid #e2e8f0",
                              borderRadius: "12px",
                              padding: "0.65rem 0.9rem",
                              display: "flex",
                              justifyContent: "space-between",
                              alignItems: "flex-start",
                              gap: "0.75rem",
                            }}
                          >
                            <div>
                              <strong
                                style={{
                                  color: "#ff5b24",
                                  fontSize: "0.84rem",
                                }}
                              >
                                @{c.user?.username || "gezgin"}
                              </strong>
                              <p
                                style={{
                                  fontSize: "0.9rem",
                                  color: "#0f172a",
                                  marginTop: "0.15rem",
                                }}
                              >
                                {c.content}
                              </p>
                            </div>
                            {user?.id && c.user?.id === user.id && (
                              <button
                                type="button"
                                className="btn btn-danger"
                                style={{
                                  padding: "0.25rem 0.6rem",
                                  fontSize: "0.76rem",
                                }}
                                onClick={() => handleDeleteComment(j.id, c.id)}
                              >
                                Sil
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    )}

                    {user && (
                      <form
                        onSubmit={(e) => handleAddComment(e, j.id)}
                        style={{ display: "flex", gap: "0.5rem" }}
                      >
                        <input
                          type="text"
                          placeholder="Yorumunu yaz..."
                          value={commentInputs[j.id] || ""}
                          onChange={(e) =>
                            setCommentInputs((prev) => ({
                              ...prev,
                              [j.id]: e.target.value,
                            }))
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
            </article>
          );
        })
      )}

      <LocationModal
        isOpen={modalType === "country"}
        title="Ülke Seç"
        items={countryItems}
        onSelect={(item) => {
          setCountryName(item.label);
          setCountryCode(item.code || "");
          setCity("");
          setCityItems([]);
          setModalType(null);
        }}
        onClose={() => setModalType(null)}
      />

      <LocationModal
        isOpen={modalType === "city"}
        title={`${countryName} - Şehir Seç`}
        items={cityItems}
        onSelect={(item) => {
          setCity(item.label);
          setModalType(null);
        }}
        onClose={() => setModalType(null)}
      />
    </div>
  );
}
