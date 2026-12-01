import { useState, useEffect } from 'react';

const MAX_VISIBLE = 100;

export default function LocationModal({ isOpen, title, items, onSelect, onClose }) {
  const [search, setSearch] = useState('');

  useEffect(() => {
    if (isOpen) setSearch('');
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const query = search.trim().toLocaleLowerCase('tr-TR');
  const filtered = query
    ? items.filter(
        (item) =>
          item.label.toLocaleLowerCase('tr-TR').includes(query) ||
          (item.altLabel && item.altLabel.toLocaleLowerCase('en-US').includes(query))
      )
    : items;

  const visibleItems = filtered.slice(0, MAX_VISIBLE);
  const exactMatch = items.some(
    (item) => item.label.toLocaleLowerCase('tr-TR') === query
  );

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(2, 6, 23, 0.78)',
        backdropFilter: 'blur(3px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1rem',
        zIndex: 1000,
      }}
    >
      <div
        className="card"
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: '560px',
          maxHeight: '80vh',
          display: 'flex',
          flexDirection: 'column',
          marginBottom: 0,
          border: '1px solid #334155',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '0.75rem',
          }}
        >
          <h3>
            {title}{' '}
            <span style={{ fontSize: '0.85rem', color: '#94a3b8', fontWeight: 400 }}>
              ({filtered.length})
            </span>
          </h3>
          <button
            type="button"
            className="btn btn-outline"
            onClick={onClose}
            style={{ padding: '0.3rem 0.7rem' }}
          >
            Kapat
          </button>
        </div>

        <input
          type="text"
          placeholder="Ara veya yeni ad yaz..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          autoFocus
        />

        <div
          style={{
            overflowY: 'auto',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(155px, 1fr))',
            gap: '0.5rem',
            paddingRight: '0.25rem',
          }}
        >
          {visibleItems.map((item) => (
            <button
              key={item.id || item.label}
              type="button"
              className="btn btn-outline"
              onClick={() => onSelect(item)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                justifyContent: 'flex-start',
                textAlign: 'left',
                padding: '0.6rem 0.75rem',
              }}
            >
              {item.code && (
                <img
                  src={`https://flagcdn.com/w40/${item.code.toLowerCase()}.png`}
                  alt={item.label}
                  loading="lazy"
                  style={{
                    width: '22px',
                    height: '15px',
                    objectFit: 'cover',
                    borderRadius: '2px',
                    flexShrink: 0,
                  }}
                />
              )}
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {item.label}
              </span>
            </button>
          ))}
        </div>

        {filtered.length > MAX_VISIBLE && (
          <p style={{ color: '#94a3b8', fontSize: '0.8rem', marginTop: '0.5rem', textAlign: 'center' }}>
            İlk {MAX_VISIBLE} sonuç gösteriliyor. Kalanları görmek için yukarıdan arama yap.
          </p>
        )}

        {filtered.length === 0 && !search.trim() && (
          <p style={{ color: '#94a3b8', textAlign: 'center', margin: '1rem 0' }}>
            Kayıtlı seçenek yok, yukarıya yazıp ekleyebilirsin.
          </p>
        )}

        {search.trim() && !exactMatch && (
          <button
            type="button"
            className="btn"
            style={{ marginTop: '0.75rem', width: '100%' }}
            onClick={() => onSelect({ label: search.trim(), code: '' })}
          >
            "{search.trim()}" olarak seç
          </button>
        )}
      </div>
    </div>
  );
}