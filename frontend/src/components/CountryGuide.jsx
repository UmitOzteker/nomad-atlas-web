import { useState } from 'react';
import LocationModal from './LocationModal';
import DestinationDetail from './DestinationDetail';
import { loadLocationLib, prefetchDestination } from '../utils/destinationService';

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
    englishName: 'Istanbul',
    countryName: 'Türkiye',
    countryAltName: 'Turkey',
    countryCode: 'TR',
    lat: 41.0082,
    lon: 28.9784,
    image: 'https://images.unsplash.com/photo-1524231757912-21f4fe3a7200?auto=format&fit=crop&w=700&q=80',
  },
  {
    cityName: 'Roma',
    englishName: 'Rome',
    countryName: 'İtalya',
    countryAltName: 'Italy',
    countryCode: 'IT',
    lat: 41.9028,
    lon: 12.4964,
    image: 'https://images.unsplash.com/photo-1552832230-c0197dd311b5?auto=format&fit=crop&w=700&q=80',
  },
  {
    cityName: 'Tokyo',
    englishName: 'Tokyo',
    countryName: 'Japonya',
    countryAltName: 'Japan',
    countryCode: 'JP',
    lat: 35.6762,
    lon: 139.6503,
    image: 'https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?auto=format&fit=crop&w=700&q=80',
  },
  {
    cityName: 'Paris',
    englishName: 'Paris',
    countryName: 'Fransa',
    countryAltName: 'France',
    countryCode: 'FR',
    lat: 48.8566,
    lon: 2.3522,
    image: 'https://images.unsplash.com/photo-1502602898657-3e91760cbb34?auto=format&fit=crop&w=700&q=80',
  },
  {
    cityName: 'Barselona',
    englishName: 'Barcelona',
    countryName: 'İspanya',
    countryAltName: 'Spain',
    countryCode: 'ES',
    lat: 41.3874,
    lon: 2.1686,
    image: 'https://images.unsplash.com/photo-1583422409516-2895a77efded?auto=format&fit=crop&w=700&q=80',
  },
  {
    cityName: 'Zürih',
    englishName: 'Zurich',
    countryName: 'İsviçre',
    countryAltName: 'Switzerland',
    countryCode: 'CH',
    lat: 47.3769,
    lon: 8.5417,
    image: 'https://images.unsplash.com/photo-1515488764276-beab7607c1e6?auto=format&fit=crop&w=700&q=80',
  },
];

export default function CountryGuide({
  user,
  selectedDestination,
  onSelectDestination,
  onNavigate,
  onQuickAction,
}) {
  const [countryName, setCountryName] = useState('');
  const [countryAltName, setCountryAltName] = useState('');
  const [countryCode, setCountryCode] = useState('');
  const [city, setCity] = useState('');
  const [modalType, setModalType] = useState(null);

  const [countryItems, setCountryItems] = useState([]);
  const [cityItems, setCityItems] = useState([]);

  const openCountryModal = async () => {
    setModalType('country');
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

  const openCityModal = async (codeOverride = countryCode) => {
    if (!codeOverride) {
      openCountryModal();
      return;
    }
    setModalType('city');
    const { State, City } = await loadLocationLib();
    const map = new Map();

    State.getStatesOfCountry(codeOverride).forEach((s) => {
      if (s.name && !map.has(s.name)) {
        map.set(s.name, {
          id: `${codeOverride}-s-${s.name}`,
          label: s.name,
          lat: s.latitude ? Number(s.latitude) : null,
          lon: s.longitude ? Number(s.longitude) : null,
        });
      }
    });
    City.getCitiesOfCountry(codeOverride).forEach((c) => {
      if (c.name && !map.has(c.name)) {
        map.set(c.name, {
          id: `${codeOverride}-c-${c.name}`,
          label: c.name,
          lat: c.latitude ? Number(c.latitude) : null,
          lon: c.longitude ? Number(c.longitude) : null,
        });
      }
    });

    setCityItems(
      Array.from(map.values()).sort((a, b) => a.label.localeCompare(b.label, 'tr-TR'))
    );
  };

  const handleSelectCountry = (item) => {
    setCountryName(item.label);
    setCountryAltName(item.altLabel || item.label);
    setCountryCode(item.code || '');
    setCity('');
    setCityItems([]);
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
      englishName: item.label,
      lat: item.lat ?? null,
      lon: item.lon ?? null,
    });
  };

  if (selectedDestination) {
    return (
      <DestinationDetail
        user={user}
        destination={selectedDestination}
        onBack={() => onSelectDestination(null)}
        onSelectCity={(chosen) => {
          const isObj = typeof chosen === 'object' && chosen !== null;
          const label = isObj ? chosen.label : chosen;
          onSelectDestination({
            ...selectedDestination,
            type: 'city',
            cityName: label,
            englishName: label,
            lat: isObj ? chosen.lat ?? null : null,
            lon: isObj ? chosen.lon ?? null : null,
          });
        }}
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
        onQuickAction={onQuickAction}
      />
    );
  }

  return (
    <div>
      <div className="card">
        <h2 style={{ marginBottom: '0.35rem' }}>Ülke ve Şehir Rehberi</h2>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem', marginBottom: '1rem' }}>
          Bir ülke veya şehir seçerek canlı hava durumunu, interaktif haritayı, fotoğraflı gezilecek
          yerleri, yöresel lezzetleri ve uçak bileti fiyatlarını keşfet.
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
          <input
            type="text"
            placeholder="Ülke seçin (250+ ülke)..."
            value={countryName}
            readOnly
            onClick={openCountryModal}
            style={{ marginBottom: 0, cursor: 'pointer' }}
          />
          <input
            type="text"
            placeholder={countryName ? `${countryName} şehri seçin...` : 'Önce ülke seçin'}
            value={city}
            readOnly
            onClick={() => openCityModal()}
            style={{ marginBottom: 0, cursor: 'pointer', opacity: countryName ? 1 : 0.65 }}
          />
        </div>
      </div>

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
          {FEATURED_CITIES.map((item) => {
            const payload = {
              type: 'city',
              countryName: item.countryName,
              countryAltName: item.countryAltName,
              countryCode: item.countryCode,
              cityName: item.cityName,
              englishName: item.englishName,
              lat: item.lat,
              lon: item.lon,
            };
            return (
              <div
                key={item.cityName}
                className="popular-route-card"
                style={{ backgroundImage: `url("${item.image}")` }}
                onMouseEnter={() => prefetchDestination(payload)}
                onClick={() => onSelectDestination(payload)}
              >
                <span style={{ fontSize: '0.78rem', color: '#fed7aa', fontWeight: 600 }}>
                  {item.countryName}
                </span>
                <h3 style={{ fontSize: '1.25rem' }}>{item.cityName}</h3>
                <span style={{ fontSize: '0.82rem', color: '#e2e8f0' }}>
                  Harita, yemekler & uçuşlar →
                </span>
              </div>
            );
          })}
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