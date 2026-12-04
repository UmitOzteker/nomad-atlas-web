import { useState, useEffect, useMemo, useRef } from 'react';

const normalizeSearch = (val) =>
  (val || '')
    .toLocaleLowerCase('tr-TR')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ı/g, 'i')
    .trim();

export default function LocationModal({
  isOpen,
  title,
  items,
  onSelect,
  onClose,
  loading,
  emptyText = 'Sonuç bulunamadı.',
  searchRemote,
}) {
  const [query, setQuery] = useState('');
  const inputRef = useRef(null);
  // Çevrimiçi arama sonuçları, hangi sorguya ait olduklarıyla birlikte tutulur
  const [remote, setRemote] = useState({ q: '', items: [], pending: false });

  useEffect(() => {
    const q = query.trim();
    if (!isOpen || !searchRemote || q.length < 2) return undefined;
    let cancelled = false;
    const timer = setTimeout(() => {
      setRemote({ q, items: [], pending: true });
      searchRemote(q)
        .then((found) => {
          if (!cancelled) setRemote({ q, items: found || [], pending: false });
        })
        .catch(() => {
          if (!cancelled) setRemote({ q, items: [], pending: false });
        });
    }, 350);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, isOpen, searchRemote]);

  useEffect(() => {
    if (!isOpen) return;
    setQuery('');
    const focusTimer = setTimeout(() => inputRef.current?.focus(), 40);

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      clearTimeout(focusTimer);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  const filtered = useMemo(() => {
    const list = items || [];
    const q = normalizeSearch(query);
    if (!q) return list;
    const local = list.filter((item) => {
      const labelMatch = normalizeSearch(item.label).includes(q);
      const altMatch = item.altLabel ? normalizeSearch(item.altLabel).includes(q) : false;
      const rawMatch = item.rawName ? normalizeSearch(item.rawName).includes(q) : false;
      return labelMatch || altMatch || rawMatch;
    });
    // Çevrimiçi sonuçlardan listede zaten olmayanları sona ekle
    if (remote.q !== query.trim()) return local;
    const known = new Set(local.map((i) => normalizeSearch(i.label)));
    const extra = remote.items.filter((i) => !known.has(normalizeSearch(i.label)));
    return [...local, ...extra];
  }, [items, query, remote]);

  const remoteSearching = Boolean(searchRemote) && query.trim().length >= 2 &&
    (remote.q !== query.trim() || remote.pending);

  if (!isOpen) return null;

  const handleInputKeyDown = (e) => {
    if (e.key === 'Enter' && filtered.length > 0) {
      e.preventDefault();
      onSelect(filtered[0]);
    }
  };

  return (
    <div className="berry-modal-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div className="berry-modal-glass" onClick={(e) => e.stopPropagation()}>
        <div className="berry-modal-head">
          <h3>{title}</h3>
          <button
            type="button"
            className="berry-modal-close"
            onClick={onClose}
            aria-label="Kapat"
          >
            ×
          </button>
        </div>

        <input
          ref={inputRef}
          type="text"
          placeholder="Ara... (Enter ile seç, ESC ile kapat)"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={handleInputKeyDown}
          style={{ marginBottom: '0.65rem' }}
        />

        <div className="berry-modal-list">
          {filtered.length === 0 ? (
            <p
              style={{
                textAlign: 'center',
                padding: '2rem 1rem',
                color: 'var(--text-muted)',
                fontSize: '0.9rem',
              }}
            >
              {remoteSearching
                ? 'İnternette aranıyor…'
                : (items || []).length === 0 && !query
                  ? loading === false
                    ? emptyText
                    : 'Liste hazırlanıyor...'
                  : 'Eşleşen sonuç bulunamadı.'}
            </p>
          ) : (
            filtered.slice(0, 120).map((item) => (
              <button
                key={item.id || item.label}
                type="button"
                className="berry-modal-item"
                onClick={() => onSelect(item)}
              >
                <span>{item.label}</span>
                {item.altLabel && item.altLabel !== item.label && (
                  <span className="berry-modal-sub">{item.altLabel}</span>
                )}
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}