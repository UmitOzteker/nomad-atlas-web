import { useState, useMemo } from 'react';
import { Country, State, City } from 'country-state-city';
import LocationModal from './LocationModal';
import DestinationDetail from './DestinationDetail';

const getTurkishCountryName = (isoCode, fallback) => {
  try {
    const displayNames = new Intl.DisplayNames(['tr'], { type: 'region' });
    return displayNames.of(isoCode) || fallback;
  } catch {
    return fallback;
  }
};

const FEATURED_CITIES = [
  {
    cityName: 'İstanbul',
    countryName: 'Türkiye',
    countryAltName: 'Turkey',
    countryCode: 'TR',
    image: 'https://images.unsplash.com/photo-1524231757912-21f4fe3a7200?auto=format&fit=crop&w=800&q=80',
  },
  {
    cityName: 'Roma',
    countryName: 'İtalya',
    countryAltName: 'Italy',
    countryCode: 'IT',
    image: 'https://images.unsplash.com/photo-1552832230-c0197dd311b5?auto=format&fit=crop&w=800&q=80',
  },
  {
    cityName: 'Tokyo',
    countryName: 'Japonya',
    countryAltName: 'Japan',
    countryCode: 'JP',
    image: 'https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?auto=format&fit=crop&w=800&q=80',
  },
  {
    cityName: 'Paris',
    countryName: 'Fransa',
    countryAltName: 'France',
    countryCode: 'FR',
    image: 'https://images.unsplash.com/photo-1502602898657-3e91760cbb34?auto=format&fit=crop&w=800&q=80',
  },
  {
    cityName: 'Barselona',
    countryName: 'İspanya',
    countryAltName: 'Spain',
    countryCode: 'ES',
    image: 'https://images.unsplash.com/photo-1583422409516-2895a77efded?auto=format&fit=crop&w=800&q=80',
  },
  {
    cityName: 'Zürih',
    countryName: 'İsviçre',
    countryAltName: 'Switzerland',
    countryCode: 'CH',
    image: 'https://images.unsplash.com/photo-1515488764276-beab7607c1e6?auto=format&fit=crop&w=800&q=80',
  },
];

export default function CountryGuide({
  selectedDestination,
  onSelectDestination,
  onNavigate,
}) {
  const [countryName, setCountryName] = useState('');
  const [countryAltName, setCountryAltName] = useState('');
  const [countryCode, setCountryCode] = useState('');
  const [city, setCity] = useState('');
  const [modalType, setModalType] = useState(null);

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

  const handleSelectCountry = (item) => {
    setCountryName(item.label);
    setCountryAltName(item.altLabel || item.label);
    setCountryCode(item.code || '');
    setCity('');
    setModalType(null);
    onSelectDestination({
      type: 'country',
      countryName: item.label,
      countryAltName: item.altLabel || item.label,
      countryCode: item.code || '',
      cityName: '',
    });
  };

  const handleSelectCity = (item) => {
    setCity(item.label);
    setModalType(null);
    onSelectDestination({
      type: 'city',
      countryName,
      countryAltName,
      countryCode,
      cityName: item.label,
    });
  };

  // Ülke veya şehir seçildiyse detay sayfasını göster
  if (selectedDestination) {
    return (
      <DestinationDetail
        destination={selectedDestination}
        onBack={() => onSelectDestination(null)}
        onSelectCity={(chosenCity) =>
          onSelectDestination({
            ...selectedDestination,
            type: 'city',
            cityName: chosenCity,
          })
        }
        onSelectCountry={(countryInfo) =>
          onSelectDestination({
            type: 'country',
            countryName: countryInfo.countryName,
            countryAltName: countryInfo.countryAltName,
            countryCode: countryInfo.countryCode,
            cityName: '',
          })
        }
        onNavigate={onNavigate}
      />
    );
  }

  return (
    <div>
      <div className="card">
        <h2 style={{ marginBottom: '0.35rem' }}>Ülke ve Şehir Rehberi</h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem', marginBottom: '1rem' }}>
          Bir ülke veya şehir seçerek detaylı rehber sayfasını, canlı hava durumunu ve fotoğraflı
          gezilecek yerleri açabilirsin.
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
          <input
            type="text"
            placeholder="Ülke seçin (250+ ülke)..."
            value={countryName}
            readOnly
            onClick={() => setModalType('country')}
            style={{ marginBottom: 0, cursor: 'pointer' }}
          />
          <input
            type="text"
            placeholder={countryName ? `${countryName} şehri seçin...` : 'Önce ülke seçin'}
            value={city}
            readOnly
            onClick={() => setModalType(countryName ? 'city' : 'country')}
            style={{ marginBottom: 0, cursor: 'pointer', opacity: countryName ? 1 : 0.65 }}
          />
        </div>
      </div>

      {/* Fotoğraflı Popüler Şehirler Vitrini */}
      <div style={{ marginTop: '1.5rem' }}>
        <h3 style={{ marginBottom: '0.9rem', fontSize: '1.2rem' }}>
          Hemen Keşfet — Popüler Şehirler
        </h3>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
            gap: '1rem',
          }}
        >
          {FEATURED_CITIES.map((item) => (
            <div
              key={item.cityName}
              className="popular-route-card"
              style={{ backgroundImage: `url("${item.image}")` }}
              onClick={() =>
                onSelectDestination({
                  type: 'city',
                  countryName: item.countryName,
                  countryAltName: item.countryAltName,
                  countryCode: item.countryCode,
                  cityName: item.cityName,
                })
              }
            >
              <span style={{ fontSize: '0.78rem', color: '#fed7aa', fontWeight: 600 }}>
                {item.countryName}
              </span>
              <h3 style={{ fontSize: '1.25rem' }}>{item.cityName}</h3>
              <span style={{ fontSize: '0.82rem', color: '#e2e8f0' }}>
                Gezilecek yerleri gör →
              </span>
            </div>
          ))}
        </div>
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