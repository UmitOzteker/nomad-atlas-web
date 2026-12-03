import { useState, useEffect, useMemo } from 'react';
import { Country } from 'country-state-city';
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

export default function Plans({ user }) {
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [title, setTitle] = useState('');
  const [targetCountry, setTargetCountry] = useState('');
  const [plannedDate, setPlannedDate] = useState('');
  const [isCountryModalOpen, setIsCountryModalOpen] = useState(false);

  const [openTodos, setOpenTodos] = useState({});
  const [todosByPlan, setTodosByPlan] = useState({});
  const [todoInputs, setTodoInputs] = useState({});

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

  const fetchPlans = async () => {
    if (!user) return;
    setLoading(true);
    setError('');
    try {
      const res = await api.get(`/plans/user/${user.id}`);
      const list = Array.isArray(res.data) ? res.data : [];
      setPlans(list);
    } catch {
      setError('Seyahat planları yüklenemedi.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      fetchPlans();
    } else {
      setPlans([]);
    }
  }, [user]);

  const handleCreatePlan = async (e) => {
    e.preventDefault();
    if (!user) return;
    if (!targetCountry) {
      setError('Lütfen hedef ülke seçin.');
      return;
    }
    setError('');

    try {
      await api.post(`/plans?userId=${user.id}`, {
        title,
        targetCountry,
        plannedDate: plannedDate || null,
      });
      setTitle('');
      setTargetCountry('');
      setPlannedDate('');
      fetchPlans();
    } catch (err) {
      setError(err.response?.data?.error || 'Seyahat planı oluşturulurken hata oluştu.');
    }
  };

  const handleDeletePlan = async (planId) => {
    if (!window.confirm('Bu seyahat planını silmek istediğine emin misin?')) return;
    try {
      await api.delete(`/plans/${planId}`);
      fetchPlans();
    } catch {
      setError('Plan silinemedi. Önce içindeki yapılacak maddeleri silmeyi deneyin.');
    }
  };

  const fetchTodos = async (planId) => {
    try {
      const res = await api.get(`/todos/plan/${planId}`);
      setTodosByPlan((prev) => ({
        ...prev,
        [planId]: Array.isArray(res.data) ? res.data : [],
      }));
    } catch {
      setError('Yapılacaklar listesi yüklenemedi.');
    }
  };

  const toggleTodosPanel = (planId) => {
    const willOpen = !openTodos[planId];
    setOpenTodos((prev) => ({ ...prev, [planId]: willOpen }));
    if (willOpen) {
      fetchTodos(planId);
    }
  };

  const handleAddTodo = async (e, planId) => {
    e.preventDefault();
    const task = (todoInputs[planId] || '').trim();
    if (!task) return;

    try {
      await api.post(`/todos?planId=${planId}`, { task });
      setTodoInputs((prev) => ({ ...prev, [planId]: '' }));
      fetchTodos(planId);
    } catch {
      setError('Madde eklenemedi.');
    }
  };

  const handleToggleTodo = async (planId, todoId) => {
    try {
      await api.put(`/todos/${todoId}/toggle`);
      fetchTodos(planId);
    } catch {
      setError('Durum güncellenemedi.');
    }
  };

  const handleDeleteTodo = async (planId, todoId) => {
    try {
      await api.delete(`/todos/${todoId}`);
      fetchTodos(planId);
    } catch {
      setError('Madde silinemedi.');
    }
  };

  if (!user) {
    return (
      <div className="card" style={{ borderColor: '#38bdf8' }}>
        Kişisel seyahat planlarını ve yapılacaklar listeni yönetmek için sağ üstten{' '}
        <strong>Giriş / Kayıt</strong> yapmalısın.
      </div>
    );
  }

  return (
    <div>
      <div className="card">
        <h2 style={{ marginBottom: '0.75rem' }}>Yeni Seyahat Planı Oluştur</h2>
        <form onSubmit={handleCreatePlan}>
          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: '0.75rem' }}>
            <input
              type="text"
              placeholder="Plan Başlığı (ör: Yaz Tatili - İtalya Turu)"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
            <input
              type="text"
              placeholder="Hedef ülke seçin..."
              value={targetCountry}
              readOnly
              onClick={() => setIsCountryModalOpen(true)}
              style={{ cursor: 'pointer' }}
            />
            <input
              type="date"
              value={plannedDate}
              onChange={(e) => setPlannedDate(e.target.value)}
            />
          </div>
          <button type="submit" className="btn">
            Planı Kaydet
          </button>
        </form>
      </div>

      {error && (
        <div className="card" style={{ background: '#7f1d1d', borderColor: '#ef4444' }}>
          {error}
        </div>
      )}

      {loading ? (
        <div className="card">Yükleniyor...</div>
      ) : plans.length === 0 ? (
        <div className="card">Henüz oluşturulmuş bir seyahat planın yok.</div>
      ) : (
        plans.map((plan) => {
          const todos = todosByPlan[plan.id] || [];
          const completedCount = todos.filter((t) => t.completed).length;

          return (
            <div key={plan.id} className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem' }}>
                <div>
                  <h3>{plan.title}</h3>
                  <p style={{ color: '#94a3b8', fontSize: '0.9rem', marginBottom: '0.75rem' }}>
                    Hedef: <strong>{plan.targetCountry}</strong>
                    {plan.plannedDate ? ` • Tarih: ${String(plan.plannedDate).slice(0, 10)}` : ''}
                  </p>
                </div>
                <button className="btn btn-danger" onClick={() => handleDeletePlan(plan.id)}>
                  Planı Sil
                </button>
              </div>

              <button className="btn btn-outline" onClick={() => toggleTodosPanel(plan.id)}>
                {openTodos[plan.id]
                  ? `Yapılacaklar Listesini Gizle (${completedCount}/${todos.length})`
                  : 'Yapılacaklar Listesini Aç'}
              </button>

              {openTodos[plan.id] && (
                <div style={{ marginTop: '1rem', paddingTop: '1rem', borderTop: '1px solid #334155' }}>
                  {todos.length === 0 ? (
                    <p style={{ color: '#94a3b8', marginBottom: '0.75rem' }}>
                      Bu plan için henüz yapılacak madde eklenmemiş.
                    </p>
                  ) : (
                    todos.map((item) => (
                      <div
                        key={item.id}
                        style={{
                          background: '#0f172a',
                          padding: '0.65rem 0.85rem',
                          borderRadius: '8px',
                          marginBottom: '0.5rem',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: '0.75rem',
                        }}
                      >
                        <label
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.65rem',
                            cursor: 'pointer',
                            flex: 1,
                          }}
                        >
                          <input
                            type="checkbox"
                            checked={Boolean(item.completed)}
                            onChange={() => handleToggleTodo(plan.id, item.id)}
                            style={{ width: 'auto', marginBottom: 0 }}
                          />
                          <span
                            style={{
                              textDecoration: item.completed ? 'line-through' : 'none',
                              color: item.completed ? '#64748b' : '#f1f5f9',
                            }}
                          >
                            {item.task}
                          </span>
                        </label>
                        <button
                          className="btn btn-danger"
                          style={{ padding: '0.25rem 0.6rem', fontSize: '0.8rem' }}
                          onClick={() => handleDeleteTodo(plan.id, item.id)}
                        >
                          Sil
                        </button>
                      </div>
                    ))
                  )}

                  <form
                    onSubmit={(e) => handleAddTodo(e, plan.id)}
                    style={{ display: 'flex', gap: '0.5rem', marginTop: '0.75rem' }}
                  >
                    <input
                      type="text"
                      placeholder="Yapılacak ekle (ör: Pasaport kontrolü, Uçak bileti)..."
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
              )}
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