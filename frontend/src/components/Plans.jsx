import { useState, useEffect, useMemo, useCallback } from 'react';
import api from '../api';
import LocationModal from './LocationModal';
import { loadLocationLib } from '../utils/destinationService';

const QUICK_TASKS = ['Pasaport & Vize', 'Uçak Bileti', 'Konaklama', 'Şehir İçi Ulaşım', 'Powerbank'];

const getTurkishCountryName = (isoCode, fallback) => {
  try {
    const dn = new Intl.DisplayNames(['tr'], { type: 'region' });
    return dn.of(isoCode) || fallback;
  } catch {
    return fallback;
  }
};

const getCountdownBadge = (dateStr) => {
  if (!dateStr) return null;
  const target = new Date(String(dateStr).slice(0, 10) + 'T00:00:00');
  if (Number.isNaN(target.getTime())) return null;
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffDays = Math.round((target - today) / (1000 * 60 * 60 * 24));

  if (diffDays === 0) return 'Bugün yola çıkış!';
  if (diffDays === 1) return 'Yarın';
  if (diffDays > 1) return `${diffDays} gün kaldı`;
  return 'Geçmiş rota';
};

export default function Plans({ user, prefillLocation, onClearPrefill }) {
  const [plans, setPlans] = useState([]);
  const [todosByPlan, setTodosByPlan] = useState({});
  const [todoInputs, setTodoInputs] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Yeni plan kapsülü
  const [title, setTitle] = useState('');
  const [targetCountry, setTargetCountry] = useState('');
  const [plannedDate, setPlannedDate] = useState('');
  const [creating, setCreating] = useState(false);

  // Düzenleme modu: aynı anda tek plan kartı düzenlenir
  const [editingId, setEditingId] = useState(null);
  const [editDraft, setEditDraft] = useState({ title: '', targetCountry: '', plannedDate: '' });
  const [saving, setSaving] = useState(false);

  // Ülke modalı (yeni plan formu ya da düzenlenen kart için)
  const [isCountryOpen, setIsCountryOpen] = useState(false);
  const [countryTarget, setCountryTarget] = useState('new');
  const [countryItems, setCountryItems] = useState([]);

  const fetchTodosForPlan = useCallback(async (planId) => {
    try {
      const res = await api.get(`/todos/plan/${planId}`);
      setTodosByPlan((prev) => ({
        ...prev,
        [planId]: Array.isArray(res.data) ? res.data : [],
      }));
    } catch {
      setTodosByPlan((prev) => ({
        ...prev,
        [planId]: prev[planId] || [],
      }));
    }
  }, []);

  const fetchPlans = useCallback(async () => {
    if (!user?.id) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/plans/me');
      const list = Array.isArray(res.data) ? res.data : [];
      list.sort((a, b) => (b.id || 0) - (a.id || 0));
      setPlans(list);
      await Promise.all(list.map((p) => fetchTodosForPlan(p.id)));
    } catch {
      setError('Seyahat planları yüklenemedi. Backend bağlantısını kontrol et.');
    } finally {
      setLoading(false);
    }
  }, [user?.id, fetchTodosForPlan]);

  useEffect(() => {
    fetchPlans();
  }, [fetchPlans]);

  // Şehir detayından "Planlarıma Ekle →" ile gelindiyse formu doldur
  useEffect(() => {
    if (!prefillLocation) return;
    setTargetCountry(prefillLocation.countryName || '');
    setTitle(
      prefillLocation.city
        ? `${prefillLocation.city} Seyahati`
        : prefillLocation.countryName
        ? `${prefillLocation.countryName} Rotası`
        : ''
    );
    onClearPrefill?.();
  }, [prefillLocation, onClearPrefill]);

  const openCountryModal = async (target = 'new') => {
    setCountryTarget(target);
    setIsCountryOpen(true);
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

  const handleCreatePlan = async (e) => {
    e.preventDefault();
    if (!user?.id || !title.trim() || !targetCountry.trim()) return;

    setCreating(true);
    setError('');
    try {
      await api.post('/plans', {
        title: title.trim(),
        targetCountry: targetCountry.trim(),
        plannedDate: plannedDate || null,
      });
      setTitle('');
      setTargetCountry('');
      setPlannedDate('');
      await fetchPlans();
    } catch {
      setError('Plan oluşturulamadı. Sunucu bağlantısını kontrol et.');
    } finally {
      setCreating(false);
    }
  };

  const handleDeletePlan = async (planId) => {
    setError('');
    try {
      await api.delete(`/plans/${planId}`);
      setPlans((prev) => prev.filter((p) => p.id !== planId));
    } catch {
      setError('Plan silinemedi.');
    }
  };

  const startEdit = (plan) => {
    setEditingId(plan.id);
    setEditDraft({
      title: plan.title || '',
      targetCountry: plan.targetCountry || '',
      plannedDate: plan.plannedDate ? String(plan.plannedDate).slice(0, 10) : '',
    });
    setError('');
  };

  const cancelEdit = () => setEditingId(null);

  const handleUpdatePlan = async (e, planId) => {
    e.preventDefault();
    if (!editDraft.title.trim() || !editDraft.targetCountry.trim()) return;
    setSaving(true);
    setError('');
    try {
      const res = await api.put(`/plans/${planId}`, {
        title: editDraft.title.trim(),
        targetCountry: editDraft.targetCountry.trim(),
        plannedDate: editDraft.plannedDate || null,
      });
      setPlans((prev) => prev.map((p) => (p.id === planId ? { ...p, ...res.data } : p)));
      setEditingId(null);
    } catch (err) {
      setError(err.response?.data?.error || 'Plan güncellenemedi.');
    } finally {
      setSaving(false);
    }
  };

  const addTaskText = async (planId, rawText) => {
    const task = (rawText || '').trim();
    if (!task) return;
    setError('');
    try {
      await api.post(`/todos?planId=${planId}`, { task, completed: false });
      setTodoInputs((prev) => ({ ...prev, [planId]: '' }));
      await fetchTodosForPlan(planId);
    } catch {
      setError('Hazırlık maddesi eklenemedi.');
    }
  };

  const handleAddTodo = async (e, planId) => {
    e.preventDefault();
    await addTaskText(planId, todoInputs[planId]);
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

  const overallStats = useMemo(() => {
    const allTodos = Object.values(todosByPlan).flat();
    const doneCount = allTodos.filter((t) => t.completed).length;
    return {
      totalTasks: allTodos.length,
      doneTasks: doneCount,
    };
  }, [todosByPlan]);

  if (!user) {
    return (
      <div className="berry-empty-glass" style={{ marginTop: '1.5rem' }}>
        <span className="berry-kicker">Kişisel Rota & Hazırlık</span>
        <h2 style={{ fontSize: '1.85rem' }}>Seyahat planlarını yönetmek için giriş yap</h2>
        <p style={{ color: 'var(--text-secondary)', maxWidth: '460px', fontSize: '0.94rem' }}>
          Gideceğin ülkeleri planla, tarihine geri sayım tut ve her rota için kendi hazırlık
          listeni adım adım tamamla.
        </p>
      </div>
    );
  }

  return (
    <div>
      {/* EDİTORYAL BAŞLIK */}
      <div className="berry-page-head">
        <div>
          <span className="berry-kicker">Yolculuk Atölyesi</span>
          <h1 className="berry-page-title">Seyahat Planlarım</h1>
          <p className="berry-page-sub">
            Sıradaki rotalarını tek bir sakin ekranda topla, tarihlerini belirle ve hazırlık
            maddelerini tamamladıkça işaretle.
          </p>
        </div>

        <div className="berry-head-metrics">
          <span className="berry-metric-pill">
            <strong>{plans.length}</strong> aktif plan
          </span>
          <span className="berry-metric-pill">
            <strong>
              {overallStats.doneTasks} / {overallStats.totalTasks}
            </strong>{' '}
            hazırlık tamam
          </span>
        </div>
      </div>

      {error && <div className="berry-alert">{error}</div>}

      {/* YÜZEN CAM KAPSÜL PLAN OLUŞTURUCU */}
      <form className="berry-plan-capsule" onSubmit={handleCreatePlan}>
        <div className="berry-plan-field">
          <span className="berry-capsule-label">01 · Plan Adı</span>
          <input
            type="text"
            placeholder="örn. İsviçre Alpleri Kaçamağı"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />
        </div>

        <span className="berry-capsule-divider" aria-hidden="true" />

        <button
          type="button"
          className="berry-capsule-segment"
          onClick={() => openCountryModal('new')}
          style={{ flex: 0.9 }}
        >
          <span className="berry-capsule-label">02 · Hedef Ülke</span>
          <span className={`berry-capsule-value ${targetCountry ? '' : 'placeholder'}`}>
            {targetCountry || 'Ülke seçin'}
          </span>
        </button>

        <span className="berry-capsule-divider" aria-hidden="true" />

        <div className="berry-plan-field" style={{ flex: 0.78 }}>
          <span className="berry-capsule-label">03 · Hedef Tarih</span>
          <input
            type="date"
            value={plannedDate}
            onChange={(e) => setPlannedDate(e.target.value)}
          />
        </div>

        <button
          type="submit"
          className="berry-capsule-go"
          disabled={creating || !title.trim() || !targetCountry.trim()}
        >
          {creating ? 'Ekleniyor...' : '+ Plan Ekle →'}
        </button>
      </form>

      {/* PLAN KARTLARI */}
      {loading ? (
        <div className="berry-plans-grid">
          <div className="skeleton-box" style={{ height: '280px' }} />
          <div className="skeleton-box" style={{ height: '280px' }} />
        </div>
      ) : plans.length === 0 ? (
        <div className="berry-empty-glass">
          <h3 style={{ fontSize: '1.45rem' }}>Henüz bir seyahat planın yok</h3>
          <p style={{ color: 'var(--text-secondary)', maxWidth: '440px', fontSize: '0.92rem' }}>
            Yukarıdaki cam kapsülden yeni bir rota oluştur veya Keşfet sayfasındaki herhangi bir
            şehirden tek tıkla plan ekle.
          </p>
        </div>
      ) : (
        <div className="berry-plans-grid">
          {plans.map((plan) => {
            const todos = todosByPlan[plan.id] || [];
            const doneCount = todos.filter((t) => t.completed).length;
            const percent = todos.length > 0 ? Math.round((doneCount / todos.length) * 100) : 0;
            const countdown = getCountdownBadge(plan.plannedDate);

            const existingLower = new Set(
              todos.map((t) => (t.task || '').toLocaleLowerCase('tr-TR'))
            );
            const suggestions = QUICK_TASKS.filter(
              (s) => !existingLower.has(s.toLocaleLowerCase('tr-TR'))
            ).slice(0, 3);

            return (
              <article key={plan.id} className="berry-plan-card">
                {editingId === plan.id ? (
                  <form className="berry-plan-edit" onSubmit={(e) => handleUpdatePlan(e, plan.id)}>
                    <span className="berry-capsule-label">Planı Düzenle</span>
                    <input
                      type="text"
                      value={editDraft.title}
                      onChange={(e) => setEditDraft((d) => ({ ...d, title: e.target.value }))}
                      placeholder="Plan adı"
                      aria-label="Plan adı"
                      required
                      autoFocus
                    />
                    <div className="berry-plan-edit-row">
                      <button
                        type="button"
                        className="berry-plan-edit-country"
                        onClick={() => openCountryModal(plan.id)}
                      >
                        📍 {editDraft.targetCountry || 'Ülke seçin'}
                      </button>
                      <input
                        type="date"
                        value={editDraft.plannedDate}
                        onChange={(e) =>
                          setEditDraft((d) => ({ ...d, plannedDate: e.target.value }))
                        }
                        aria-label="Hedef tarih"
                      />
                    </div>
                    <div className="berry-plan-edit-actions">
                      <button
                        type="submit"
                        className="btn"
                        disabled={saving || !editDraft.title.trim() || !editDraft.targetCountry.trim()}
                      >
                        {saving ? 'Kaydediliyor...' : 'Kaydet'}
                      </button>
                      <button type="button" className="btn btn-outline" onClick={cancelEdit}>
                        Vazgeç
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="berry-plan-top">
                    <div>
                      <div className="berry-plan-badges">
                        <span className="dest-journal-author">📍 {plan.targetCountry}</span>
                        {plan.plannedDate && (
                          <span className="dest-journal-private">
                            {String(plan.plannedDate).slice(0, 10)}
                          </span>
                        )}
                        {countdown && <span className="berry-countdown-pill">{countdown}</span>}
                      </div>
                      <h3 style={{ fontSize: '1.42rem', color: 'var(--text-primary)' }}>
                        {plan.title}
                      </h3>
                    </div>

                    <div className="berry-plan-actions">
                      <button
                        type="button"
                        className="btn btn-outline"
                        style={{ padding: '0.38rem 0.85rem', fontSize: '0.78rem' }}
                        onClick={() => startEdit(plan)}
                      >
                        Düzenle
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger"
                        style={{ padding: '0.38rem 0.85rem', fontSize: '0.78rem' }}
                        onClick={() => handleDeletePlan(plan.id)}
                      >
                        Sil
                      </button>
                    </div>
                  </div>
                )}

                {/* HAZIRLIK İLERLEME ÇUBUĞU */}
                <div className="berry-progress-wrap">
                  <div className="berry-progress-meta">
                    <span>Hazırlık Durumu</span>
                    <strong>
                      {todos.length === 0
                        ? 'Henüz madde yok'
                        : `${doneCount} / ${todos.length} tamamlandı (%${percent})`}
                    </strong>
                  </div>
                  <div className="berry-progress-track">
                    <div className="berry-progress-fill" style={{ width: `${percent}%` }} />
                  </div>
                </div>

                {/* YAPILACAKLAR LİSTESİ */}
                {todos.length > 0 && (
                  <div className="berry-todo-list">
                    {todos.map((todo) => (
                      <div
                        key={todo.id}
                        className={`berry-todo-pill ${todo.completed ? 'done' : ''}`}
                      >
                        <button
                          type="button"
                          className="berry-todo-toggle"
                          onClick={() => handleToggleTodo(plan.id, todo.id)}
                        >
                          <span className="berry-check-circle">{todo.completed ? '✓' : ''}</span>
                          <span>{todo.task}</span>
                        </button>
                        <button
                          type="button"
                          className="berry-todo-del"
                          title="Maddeyi sil"
                          aria-label="Maddeyi sil"
                          onClick={() => handleDeleteTodo(plan.id, todo.id)}
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {/* HIZLI EKLEME ÖNERİLERİ */}
                {suggestions.length > 0 && (
                  <div className="berry-todo-suggestions">
                    {suggestions.map((item) => (
                      <button
                        key={item}
                        type="button"
                        className="berry-suggest-chip"
                        onClick={() => addTaskText(plan.id, item)}
                      >
                        + {item}
                      </button>
                    ))}
                  </div>
                )}

                {/* YENİ MADDE EKLEME KAPSÜLÜ */}
                <form
                  className="berry-todo-add-form"
                  onSubmit={(e) => handleAddTodo(e, plan.id)}
                >
                  <input
                    type="text"
                    placeholder="Yeni hazırlık maddesi ekle..."
                    value={todoInputs[plan.id] || ''}
                    onChange={(e) =>
                      setTodoInputs((prev) => ({ ...prev, [plan.id]: e.target.value }))
                    }
                    style={{ marginBottom: 0 }}
                    required
                  />
                  <button type="submit" className="btn" style={{ padding: '0.72rem 1.15rem' }}>
                    Ekle
                  </button>
                </form>
              </article>
            );
          })}
        </div>
      )}

      <LocationModal
        isOpen={isCountryOpen}
        title="Hedef Ülke Seç"
        items={countryItems}
        onSelect={(item) => {
          if (countryTarget === 'new') setTargetCountry(item.label);
          else setEditDraft((d) => ({ ...d, targetCountry: item.label }));
          setIsCountryOpen(false);
        }}
        onClose={() => setIsCountryOpen(false)}
      />
    </div>
  );
}