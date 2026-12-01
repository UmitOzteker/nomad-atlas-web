import { useState } from 'react';
import api from '../api';

export default function CountryGuide() {
  const [query, setQuery] = useState('');
  const [places, setPlaces] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!query.trim()) return;
    setLoading(true);
    setError('');
    try {
      const res = await api.get(`/countries/${encodeURIComponent(query.trim())}`);
      const results = res.data?.results || [];
      if (results.length === 0) {
        setPlaces([]);
        setError('Sonuç bulunamadı. Başka bir şehir veya ülke adı deneyin.');
      } else {
        setPlaces(results);
      }
    } catch {
      setPlaces([]);
      setError('Arama sırasında sunucu hatası oluştu.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div className="card">
        <h2 style={{ marginBottom: '0.75rem' }}>Ülke ve Şehir Rehberi</h2>
        <form onSubmit={handleSearch} style={{ display: 'flex', gap: '0.75rem' }}>
          <input
            type="text"
            placeholder="Şehir ara (ör: İstanbul, Tokyo, Roma, Paris)..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            style={{ marginBottom: 0 }}
          />
          <button type="submit" className="btn" disabled={loading}>
            {loading ? 'Aranıyor...' : 'Ara'}
          </button>
        </form>
        {error && <p style={{ color: '#f87171', marginTop: '0.75rem' }}>{error}</p>}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '1rem' }}>
        {places.map((p) => (
          <div key={p.id} className="card" style={{ marginBottom: 0 }}>
            {p.country_code && (
              <img
                src={`https://flagcdn.com/w320/${p.country_code.toLowerCase()}.png`}
                alt={p.country || p.name}
                style={{ width: '100%', height: '150px', objectFit: 'cover', borderRadius: '8px', marginBottom: '0.75rem' }}
              />
            )}
            <h3>{p.name}</h3>
            <p style={{ color: '#94a3b8', fontSize: '0.9rem', marginBottom: '0.5rem' }}>
              {p.country || '-'} {p.admin1 ? `• ${p.admin1}` : ''}
            </p>
            <p><strong>Ülke Kodu:</strong> {p.country_code || '-'}</p>
            <p><strong>Nüfus:</strong> {p.population ? p.population.toLocaleString('tr-TR') : '-'}</p>
            <p><strong>Saat Dilimi:</strong> {p.timezone || '-'}</p>
            <p><strong>Koordinat:</strong> {p.latitude?.toFixed(2)}, {p.longitude?.toFixed(2)}</p>
          </div>
        ))}
      </div>
    </div>
  );
}