import { useState, useMemo } from 'react';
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

export default function CountryGuide() {
  const [countryName, setCountryName] = useState('');
  const [countryCode, setCountryCode] = useState('');
  const [city, setCity] = useState('');
  const [modalType, setModalType] = useState(null);

  const [places, setPlaces] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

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

  const fetchPlaceInfo = async (primaryQuery, fallbackQuery = '') => {
    if (!primaryQuery.trim()) return;
    setLoading(true);
    setError('');
    try {
      let res = await api.get(`/countries/${encodeURIComponent(primaryQuery.trim())}`);
      let results = res.data?.results || [];

      if (results.length === 0 && fallbackQuery && fallbackQuery !== primaryQuery) {
        res = await api.get(`/countries/${encodeURIComponent(fallbackQuery.trim())}`);
        results = res.data?.results || [];
      }

      if (results.length === 0) {
        setPlaces([]);
        setError('Bu konum için detay bilgisi bulunamadı.');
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

  const handleSelectCountry = (item) => {
    setCountryName(item.label);
    setCountryCode(item.code || '');
    setCity('');
    setModalType(null);
    fetchPlaceInfo(item.label, item.altLabel || '');
  };

  const handleSelectCity = (item) => {
    setCity(item.label);
    setModalType(null);
    fetchPlaceInfo(item.label);
  };

  const handleReset = () => {
    setCountryName('');
    setCountryCode('');
    setCity('');
    setPlaces([]);
    setError('');
  };

  return (
    <div>
      <div className="card">
        <h2 style={{ marginBottom: '0.75rem' }}>Ülke ve Şehir Rehberi</h2>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto', gap: '0.75rem' }}>
          <input
            type="text"
            placeholder="Ülke seçin..."
            value={countryName}
            readOnly
            onClick={() => setModalType('country')}
            style={{ marginBottom: 0, cursor: 'pointer' }}
          />
          <input
            type="text"
            placeholder={countryName ? `${countryName} şehri seçin (opsiyonel)...` : 'Önce ülke seçin'}
            value={city}
            readOnly
            onClick={() => setModalType(countryName ? 'city' : 'country')}
            style={{ marginBottom: 0, cursor: 'pointer', opacity: countryName ? 1 : 0.6 }}
          />
          {countryName && (
            <button type="button" className="btn btn-outline" onClick={handleReset}>
              Temizle
            </button>
          )}
        </div>
        {loading && <p style={{ color: '#38bdf8', marginTop: '0.75rem' }}>Konum bilgileri getiriliyor...</p>}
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