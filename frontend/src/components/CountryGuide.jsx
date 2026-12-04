import { useState, useMemo } from 'react';
import LocationModal from './LocationModal';
import DestinationDetail from './DestinationDetail';
import {
  loadLocationLib,
  getCountryCitiesOnly,
  getDistrictsOfCity,
  prefetchDestination,
} from '../utils/destinationService';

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
    stateCode: '34',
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
  const [selectedCityObj, setSelectedCityObj] = useState(null);
  const [district, setDistrict] = useState('');
  const [selectedDistrictObj, setSelectedDistrictObj] = useState(null);

  const [modalType, setModalType] = useState(null);
  const [countryItems, setCountryItems] = useState([]);
  const [cityItems, setCityItems] = useState([]);
  const [districtItems, setDistrictItems] = useState([]);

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
    const cities = await getCountryCitiesOnly(codeOverride);
    setCityItems(cities);
  };

  const openDistrictModal = async () => {
    if (!countryCode || !selectedCityObj) {
      openCityModal();
      return;
    }
    setModalType('district');
    const { districts } = await getDistrictsOfCity(
      countryCode,
      selectedCityObj.stateCode,
      selectedCityObj.label,
      selectedCityObj.rawName
    );
    setDistrictItems(districts);
  };

  const handleSelectCountry = (item) => {
    setCountryName(item.label);
    setCountryAltName(item.altLabel || item.label);
    setCountryCode(item.code || '');
    setCity('');
    setSelectedCityObj(null);
    setDistrict('');
    setSelectedDistrictObj(null);
    setCityItems([]);
    setDistrictItems([]);
    setModalType(null);
  };

  const handleSelectCity = (item) => {
    setCity(item.label);
    setSelectedCityObj(item);
    setDistrict('');
    setSelectedDistrictObj(null);
    setDistrictItems([]);
    setModalType(null);
  };

  const handleSelectDistrict = (item) => {
    setDistrict(item.label);
    setSelectedDistrictObj(item);
    setModalType(null);
  };

  const handleClearSelection = () => {
    setCountryName('');
    setCountryAltName('');
    setCountryCode('');
    setCity('');
    setSelectedCityObj(null);
    setDistrict('');
    setSelectedDistrictObj(null);
    setCityItems([]);
    setDistrictItems([]);
  };

  // Seçili en derin seviyeye göre hedef rotayı oluştur
  const pendingDestination = useMemo(() => {
    if (!countryName) return null;

    if (selectedDistrictObj) {
      return {
        type: 'city',
        isDistrict: true,
        countryName,
        countryAltName,
        countryCode,
        cityName: selectedDistrictObj.label,
        englishName: selectedDistrictObj.rawName || selectedDistrictObj.label,
        stateCode: selectedDistrictObj.stateCode || selectedCityObj?.stateCode || null,
        parentCityName: selectedCityObj?.label || city,
        parentCityEnName: selectedCityObj?.rawName || city,
        parentCityLat: selectedCityObj?.lat ?? null,
        parentCityLon: selectedCityObj?.lon ?? null,
        lat: selectedDistrictObj.lat ?? null,
        lon: selectedDistrictObj.lon ?? null,
      };
    }

    if (selectedCityObj) {
      return {
        type: 'city',
        isDistrict: false,
        countryName,
        countryAltName,
        countryCode,
        cityName: selectedCityObj.label,
        englishName: selectedCityObj.rawName || selectedCityObj.label,
        stateCode: selectedCityObj.stateCode || null,
        lat: selectedCityObj.lat ?? null,
        lon: selectedCityObj.lon ?? null,
      };
    }

    return {
      type: 'country',
      countryName,
      countryAltName,
      countryCode,
      cityName: '',
    };
  }, [
    countryName,
    countryAltName,
    countryCode,
    city,
    selectedCityObj,
    selectedDistrictObj,
  ]);

  const handleGo = () => {
    if (!pendingDestination) {
      openCountryModal();
      return;
    }
    onSelectDestination(pendingDestination);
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
          const nextStateCode = isObj ? chosen.stateCode || null : null;
          setCity(label);
          setSelectedCityObj(isObj ? chosen : { label, stateCode: nextStateCode });
          setDistrict('');
          setSelectedDistrictObj(null);
          onSelectDestination({
            type: 'city',
            isDistrict: false,
            countryName: selectedDestination.countryName,
            countryAltName: selectedDestination.countryAltName,
            countryCode: selectedDestination.countryCode,
            cityName: label,
            englishName: isObj ? chosen.rawName || label : label,
            stateCode: nextStateCode,
            lat: isObj ? chosen.lat ?? null : null,
            lon: isObj ? chosen.lon ?? null : null,
          });
        }}
        onSelectDistrict={(chosen, parentInfo) => {
          setDistrict(chosen.label);
          setSelectedDistrictObj(chosen);
          onSelectDestination({
            type: 'city',
            isDistrict: true,
            countryName: selectedDestination.countryName,
            countryAltName: selectedDestination.countryAltName,
            countryCode: selectedDestination.countryCode,
            cityName: chosen.label,
            englishName: chosen.rawName || chosen.label,
            stateCode: chosen.stateCode || parentInfo.stateCode || null,
            parentCityName: parentInfo.cityName,
            parentCityEnName: parentInfo.englishName || parentInfo.cityName,
            parentCityLat: parentInfo.lat ?? null,
            parentCityLon: parentInfo.lon ?? null,
            lat: chosen.lat ?? null,
            lon: chosen.lon ?? null,
          });
        }}
        onSelectCountry={(countryInfo) => {
          setCity('');
          setSelectedCityObj(null);
          setDistrict('');
          setSelectedDistrictObj(null);
          onSelectDestination({
            type: 'country',
            countryName: countryInfo.countryName,
            countryAltName: countryInfo.countryAltName,
            countryCode: countryInfo.countryCode,
            cityName: '',
          });
        }}
        onNavigate={onNavigate}
        onQuickAction={onQuickAction}
      />
    );
  }

  return (
    <div>
      <div className="card">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '0.5rem',
            marginBottom: '0.35rem',
          }}
        >
          <h2>Ülke, Şehir ve İlçe Rehberi</h2>
          {countryName && (
            <button
              type="button"
              onClick={handleClearSelection}
              style={{
                background: 'none',
                border: 'none',
                color: 'var(--text-muted)',
                fontSize: '0.82rem',
                fontWeight: 600,
                cursor: 'pointer',
                textDecoration: 'underline',
              }}
            >
              Seçimi Temizle
            </button>
          )}
        </div>

        <p style={{ color: 'var(--text-secondary)', fontSize: '0.92rem', marginBottom: '1rem' }}>
          Ülke, dilersen şehir ve ilçe seçimini yaptıktan sonra <strong>Git</strong> butonuna
          basarak rehberi aç.
        </p>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(185px, 1fr))',
            gap: '0.75rem',
            alignItems: 'stretch',
          }}
        >
          <input
            type="text"
            placeholder="1. Ülke seçin (250+ ülke)..."
            value={countryName}
            readOnly
            onClick={openCountryModal}
            style={{ marginBottom: 0, cursor: 'pointer' }}
          />
          <input
            type="text"
            placeholder={countryName ? `2. ${countryName} şehri (isteğe bağlı)` : '2. Önce ülke seçin'}
            value={city}
            readOnly
            onClick={() => openCityModal()}
            style={{ marginBottom: 0, cursor: 'pointer', opacity: countryName ? 1 : 0.65 }}
          />
          <input
            type="text"
            placeholder={city ? `3. ${city} ilçesi (isteğe bağlı)` : '3. Önce şehir seçin'}
            value={district}
            readOnly
            onClick={openDistrictModal}
            style={{ marginBottom: 0, cursor: 'pointer', opacity: city ? 1 : 0.6 }}
          />
          <button
            type="button"
            className="btn"
            disabled={!countryName}
            onMouseEnter={() => pendingDestination && prefetchDestination(pendingDestination)}
            onClick={handleGo}
            style={{ minHeight: '44px', whiteSpace: 'nowrap' }}
          >
            {district ? `${district} — Git →` : city ? `${city} — Git →` : countryName ? `${countryName} — Git →` : 'Git →'}
          </button>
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
              isDistrict: false,
              countryName: item.countryName,
              countryAltName: item.countryAltName,
              countryCode: item.countryCode,
              stateCode: item.stateCode || null,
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
                <span style={{ fontSize: '0.78rem', color: '#cfe0e8', fontWeight: 600 }}>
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
        title={`${countryName} — Şehir Seç`}
        items={cityItems}
        onSelect={handleSelectCity}
        onClose={() => setModalType(null)}
      />

      <LocationModal
        isOpen={modalType === 'district'}
        title={`${city} — İlçe Seç`}
        items={districtItems}
        onSelect={handleSelectDistrict}
        onClose={() => setModalType(null)}
      />
    </div>
  );
}