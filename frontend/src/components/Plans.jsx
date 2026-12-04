import { useState, useEffect, useCallback } from 'react';
import api from '../api';
import LocationModal from './LocationModal';
import { loadLocationLib } from '../utils/destinationService';

const getTurkishCountryName = (isoCode, fallback) => {
  try {
    const dn = new Intl.DisplayNames(['tr'], { type: 'region' });
    return dn.of(isoCode) || fallback;
  } catch {
    return fallback;
  }
};

export default function Plans({ user, prefillLocation, onClearPrefill }) {
  const [plans, setPlans] = useState([]);
  const [todosMap, setTodosMap] = useState({});
  const [todoInputs, setTodoInputs] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [prefillNotice, setPrefillNotice] = useState('');

  // Yeni plan form state'leri
  const [title, setTitle] = useState('');
  const [targetCountry, setTargetCountry] = useState('');
  const [plannedDate, setPlannedDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 14);
    return d.toISOString().slice(0, 10);
  });

  // Ülke seçim modalı (lazy-load)
  const [isCountryModalOpen, setIsCountryModalOpen] = useState(false);
  const [countryItems, setCountryItems] = useState([]);

  const fetchTodosForPlan = useCallback(async (planId) => {
    try {
      const res = await api.get(`/todos/plan/${planId}`);
      setTodosMap((prev) => ({
        ...prev,
        [planId]: Array.isArray(res.data) ? res.data : [],
      }));
    } catch {
      setTodosMap((prev) => ({ ...prev, [planId]: prev[planId] || [] }));
    }
  }, []);

  const fetchPlans = useCallback(async () => {
    if (!user?.id) return;
    setLoading(true);
    setError('');
    try {
      const res = await api.get(`/plans/user/${user.id}`);
      const list = Array.isArray(res.data) ? res.data : [];
      setPlans(list);
      await Promise.all(list.map((p) => fetchTodosForPlan(p.id)));
    } catch {
      setError('Seyahat planları yüklenirken bir hata oluştu.');
    } finally {
      setLoading(false);
    }
  }, [user?.id, fetchTodosForPlan]);

  useEffect(() => {
    fetchPlans();
  }, [fetchPlans]);

  // Şehir/ülke detay sayfasından gelen rotayı plan formuna otomatik doldur
  useEffect(() => {
    if (!prefillLocation) return;
    const country = prefillLocation.countryName || '';
    const city = prefillLocation.city || '';

    setTargetCountry(country);
    setTitle(`${city || country} Seyahat Planı`);
    setPrefillNotice(
      `${[city, country].filter(Boolean).join(', ')} rotası plan formuna aktarıldı.`
    );

    if (onClearPrefill) onClearPrefill();
  }, [prefillLocation, onClearPrefill]);

  const openCountryModal = async () => {
    setIsCountryModalOpen(true);
    if (countryItems.length > 0) return;

    const { Country } = await loadLocationLib();
    const list = Country.getAllCountries()
      .map((c) => ({
        id: c.isoCode,
        label: getTurkishCountryName(c.isoCode, c.name),
      }))
      .sort((a, b) => a.label.localeCompare(b.label, 'tr-TR'));
    setCountryItems(list);
  };

  const handleCreatePlan = async (e) => {
    e.preventDefault();
    if (!user?.id) return;
    setError('');
    try {
      await api.post(`/plans?userId=${user.id}`, {
        title: title.trim(),
        targetCountry: targetCountry.trim(),
        plannedDate,
      });
      setTitle('');
      setTargetCountry('');
      setPrefillNotice('');
      await fetchPlans();
    } catch {
      setError('Plan oluşturulamadı.');
    }
  };

  const handleDeletePlan = async (planId) => {
    try {
      await api.delete(`/plans/${planId}`);
      await fetchPlans();
    } catch {
      setError('Plan silinemedi.');
    }
  };

  const handleAddTodo = async (e, planId) => {
    e.preventDefault();
    const task = (todoInputs[planId] || '').trim();
    if (!task) return;
    try {
      await api.post(`/todos?planId=${planId}`, { task });
      setTodoInputs((prev) => ({ ...prev, [planId]: '' }));
      await fetchTodosForPlan(planId);
    } catch {
      setError('Yapılacak maddesi eklenemedi.');
    }
  };

  const handleToggleTodo = async (planId, todoId) => {
    try {
      await api.put(`/todos/${todoId}/toggle`);
      await fetchTodosForPlan(planId);
    } catch {
      setError('Madde durumu güncellenemedi.');
    }
  };

  const handleDeleteTodo = async (planId, todoId) => {
    try {
      await api.delete(`/todos/${todoId}`);
      await fetchTodosForPlan(planId);
    } catch {
      setError('Madde silinemedi.');
    }
  };

  if (!user) {
    return (
      <div className="card">
        <h2>Seyahat Planlarım & Checklist</h2>
        <p style={{ color: 'var(--text-secondary)', marginTop: '0.35rem' }}>
          Kişisel rota planları ve hazırlık listeleri oluşturmak için üst menüden giriş yapmalısın.
        </p>
      </div>
    );
  }

  return (
    <div>
      {/* Yeni Seyahat Planı Oluşturma */}
      <div className="card">
        <h2 style={{ marginBottom: '0.35rem' }}>Yeni Seyahat Planı Oluştur</h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginBottom: '1rem' }}>
          Gideceğin ülkeyi ve tarihi seç, altına adım adım hazırlık ve gezi maddelerini ekle.
        </p>

        {prefillNotice && (
          <div
            style={{
              background: '#fff7ed',
              border: '1px solid #fed7aa',
              color: '#c2410c',
              borderRadius: '12px',
              padding: '0.65rem 0.95rem',
              fontSize: '0.86rem',
              fontWeight: 600,
              marginBottom: '0.9rem',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <span>✈️ {prefillNotice}</span>
            <button
              type="button"
              onClick={() => setPrefillNotice('')}
              style={{
                background: 'none',
                border: 'none',
                color: '#c2410c',
                cursor: 'pointer',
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
              background: '#fef2f2',
              border: '1px solid #fecaca',
              color: '#b91c1c',
              borderRadius: '12px',
              padding: '0.65rem 0.95rem',
              fontSize: '0.88rem',
              marginBottom: '0.9rem',
            }}
          >
            {error}
          </div>
        )}

        <form onSubmit={handleCreatePlan}>
          <input
            type="text"
            placeholder="Plan Başlığı (örn: İtalya Bahar Rotası)"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />

          <div style={{ display: 'grid', gridTemplateColumns: '1.3fr 1fr', gap: '0.75rem' }}>
            <input
              type="text"
              placeholder="Hedef Ülke seçin..."
              value={targetCountry}
              onChange={(e) => setTargetCountry(e.target.value)}
              onClick={openCountryModal}
              required
            />
            <input
              type="date"
              value={plannedDate}
              onChange={(e) => setPlannedDate(e.target.value)}
              required
            />
          </div>

          <button type="submit" className="btn">
            + Planı Oluştur
          </button>
        </form>
      </div>

      {/* Kayıtlı Planlar ve Checklist'ler */}
      {loading ? (
        <div className="card">Planlar yükleniyor...</div>
      ) : plans.length === 0 ? (
        <div className="card">Henüz oluşturulmuş bir seyahat planın yok.</div>
      ) : (
        plans.map((plan) => {
          const items = todosMap[plan.id] || [];
          const completedCount = items.filter((i) => i.completed).length;
          const percent = items.length > 0 ? Math.round((completedCount / items.length) * 100) : 0;

          return (
            <div key={plan.id} className="card">
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  gap: '1rem',
                  flexWrap: 'wrap',
                  marginBottom: '0.85rem',
                }}
              >
                <div>
                  <span
                    style={{
                      display: 'inline-block',
                      background: '#fff7ed',
                      color: '#c2410c',
                      border: '1px solid #fed7aa',
                      borderRadius: '999px',
                      padding: '0.18rem 0.65rem',
                      fontSize: '0.78rem',
                      fontWeight: 700,
                      marginBottom: '0.35rem',
                    }}
                  >
                    📍 {plan.targetCountry} • 📅 {String(plan.plannedDate || '').slice(0, 10)}
                  </span>
                  <h3 style={{ fontSize: '1.22rem' }}>{plan.title}</h3>
                </div>

                <button
                  type="button"
                  className="btn btn-danger"
                  style={{ padding: '0.4rem 0.85rem', fontSize: '0.82rem' }}
                  onClick={() => handleDeletePlan(plan.id)}
                >
                  Planı Sil
                </button>
              </div>

              {/* Hazırlık İlerleme Çubuğu */}
              {items.length > 0 && (
                <div style={{ marginBottom: '1rem' }}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      fontSize: '0.8rem',
                      color: 'var(--text-muted)',
                      marginBottom: '0.3rem',
                    }}
                  >
                    <span>Hazırlık İlerlemesi</span>
                    <strong>
                      {completedCount}/{items.length} tamamlandı (%{percent})
                    </strong>
                  </div>
                  <div
                    style={{
                      height: '7px',
                      borderRadius: '999px',
                      background: '#e2e8f0',
                      overflow: 'hidden',
                    }}
                  >
                    <div
                      style={{
                        width: `${percent}%`,
                        height: '100%',
                        background: 'linear-gradient(90deg, #ff5b24, #10b981)',
                        transition: 'width 0.25s ease',
                      }}
                    />
                  </div>
                </div>
              )}

              {/* Yapılacaklar Maddeleri */}
              <div style={{ borderTop: '1px solid #e2e8f0', paddingTop: '0.9rem' }}>
                {items.length === 0 ? (
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.86rem', marginBottom: '0.75rem' }}>
                    Bu plan için henüz yapılacak maddesi eklenmemiş.
                  </p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem', marginBottom: '0.85rem' }}>
                    {items.map((item) => (
                      <div
                        key={item.id}
                        style={{
                          background: '#f8fafc',
                          border: '1px solid #e2e8f0',
                          borderRadius: '12px',
                          padding: '0.6rem 0.85rem',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '0.75rem',
                        }}
                      >
                        <label
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.6rem',
                            cursor: 'pointer',
                            flex: 1,
                            color: item.completed ? '#94a3b8' : '#0f172a',
                            textDecoration: item.completed ? 'line-through' : 'none',
                            fontSize: '0.92rem',
                          }}
                        >
                          <input
                            type="checkbox"
                            checked={Boolean(item.completed)}
                            onChange={() => handleToggleTodo(plan.id, item.id)}
                            style={{ width: 'auto', marginBottom: 0 }}
                          />
                          {item.task}
                        </label>

                        <button
                          type="button"
                          className="btn btn-danger"
                          style={{ padding: '0.24rem 0.58rem', fontSize: '0.75rem' }}
                          onClick={() => handleDeleteTodo(plan.id, item.id)}
                        >
                          Sil
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <form
                  onSubmit={(e) => handleAddTodo(e, plan.id)}
                  style={{ display: 'flex', gap: '0.5rem' }}
                >
                  <input
                    type="text"
                    placeholder="Yeni madde ekle (örn: Pasaport kontrolü, müze bileti al)..."
                    value={todoInputs[plan.id] || ''}
                    onChange={(e) =>
                      setTodoInputs((prev) => ({ ...prev, [plan.id]: e.target.value }))
                    }
                    style={{ marginBottom: 0 }}
                    required
                  />
                  <button type="submit" className="btn">
                    Ekle
                  </button>
                </form>
              </div>
            </div>
          );
        })
      )}

      <LocationModal
        isOpen={isCountryModalOpen}
        title="Hedef Ülke Seç"
        items={countryItems}
        onSelect={(item) => {
          setTargetCountry(item.label);
          setIsCountryModalOpen(false);
        }}
        onClose={() => setIsCountryModalOpen(false)}
      />
    </div>
  );
}