import { useState, useMemo, useEffect, useCallback, lazy, Suspense } from 'react';
import LocationModal from './LocationModal';
// Detay sayfası (harita kütüphanesiyle birlikte) ilk kez bir rota açıldığında indirilir
const loadDestinationDetail = () => import('./DestinationDetail');
const DestinationDetail = lazy(loadDestinationDetail);
import {
  loadLocationLib,
  getCountryCitiesOnly,
  getDistrictsOfCity,
  prefetchDestination,
  searchCitiesOnline,
} from '../utils/destinationService';
import { HOME_CITIES, shuffle, toDestination, fetchWikiCards } from '../data/homeCities';

const getTurkishCountryName = (isoCode, fallback) => {
  try {
    const displayNames = new Intl.DisplayNames(['tr'], { type: 'region' });
    return displayNames.of(isoCode) || fallback;
  } catch {
    return fallback;
  }
};

export default function CountryGuide({
  user,
  selectedDestination,
  onSelectDestination,
  onNavigate,
  onQuickAction,
}) {
  // Sayfa boşa çıkınca detay sayfasının kodunu arka planda indir; ilk tıklamada bekleme olmasın
  useEffect(() => {
    const idle = window.requestIdleCallback || ((cb) => setTimeout(cb, 1500));
    const cancel = window.cancelIdleCallback || clearTimeout;
    const handle = idle(() => {
      loadDestinationDetail().catch(() => {});
    });
    return () => cancel(handle);
  }, []);

  const [countryName, setCountryName] = useState('');
  const [countryAltName, setCountryAltName] = useState('');
  const [countryCode, setCountryCode] = useState('');

  const [city, setCity] = useState('');
  const [selectedCityObj, setSelectedCityObj] = useState(null);
  const [district, setDistrict] = useState('');
  const [selectedDistrictObj, setSelectedDistrictObj] = useState(null);

  const [modalType, setModalType] = useState(null);

  // "Popüler şehirler": her açılışta havuzdan rastgele 6 şehir, fotoğraflar Wikipedia'dan
  const [featuredCities] = useState(() => shuffle(HOME_CITIES).slice(0, 6));
  const [featuredImages, setFeaturedImages] = useState({});
  useEffect(() => {
    let cancelled = false;
    fetchWikiCards(featuredCities.map((c) => c.cityName), 800)
      .then((cards) => {
        if (cancelled) return;
        setFeaturedImages(
          Object.fromEntries(Object.entries(cards).map(([title, card]) => [title, card.image]))
        );
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [featuredCities]);
  const [countryItems, setCountryItems] = useState([]);
  const [cityItems, setCityItems] = useState([]);
  const [districtItems, setDistrictItems] = useState([]);
  const [districtLoading, setDistrictLoading] = useState(true);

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

  // Şehir listesinde olmayan yerler için arama kutusundan çevrimiçi arama
  const searchCityRemote = useCallback(
    (q) => searchCitiesOnline(countryCode, q),
    [countryCode]
  );

  const openDistrictModal = async () => {
    if (!countryCode || !selectedCityObj) {
      openCityModal();
      return;
    }
    setModalType('district');
    setDistrictLoading(true);
    try {
      const { districts } = await getDistrictsOfCity(
        countryCode,
        selectedCityObj.stateCode,
        selectedCityObj.label,
        selectedCityObj.rawName
      );
      setDistrictItems(districts);
    } finally {
      setDistrictLoading(false);
    }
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
      <Suspense
        fallback={
          <div style={{ padding: '4rem 1rem', textAlign: 'center', color: 'var(--text-muted)' }}>Yükleniyor…</div>
        }
      >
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
      </Suspense>
    );
  }

  const goButtonLabel = district
    ? `${district} →`
    : city
    ? `${city} →`
    : countryName
    ? `${countryName} →`
    : 'Keşfet →';

  return (
    <div>
      {/* YÜZEN CAM KAPSÜL ARAMA BARI */}
      <div className="berry-search-shell">
        <div className="berry-capsule" role="search" aria-label="Ülke, şehir ve ilçe seçimi">
          <button
            type="button"
            className="berry-capsule-segment"
            onClick={openCountryModal}
          >
            <span className="berry-capsule-label">01 · Ülke</span>
            <span className={`berry-capsule-value ${countryName ? '' : 'placeholder'}`}>
              {countryName || '250+ ülke seç'}
            </span>
          </button>

          <span className="berry-capsule-divider" aria-hidden="true" />

          <button
            type="button"
            className={`berry-capsule-segment ${countryName ? '' : 'muted'}`}
            onClick={() => openCityModal()}
          >
            <span className="berry-capsule-label">02 · Şehir</span>
            <span className={`berry-capsule-value ${city ? '' : 'placeholder'}`}>
              {city || (countryName ? `${countryName} şehri` : 'Önce ülke seç')}
            </span>
          </button>

          <span className="berry-capsule-divider" aria-hidden="true" />

          <button
            type="button"
            className={`berry-capsule-segment ${city ? '' : 'muted'}`}
            onClick={openDistrictModal}
          >
            <span className="berry-capsule-label">03 · İlçe</span>
            <span className={`berry-capsule-value ${district ? '' : 'placeholder'}`}>
              {district || (city ? `${city} ilçesi` : 'İsteğe bağlı')}
            </span>
          </button>

          <div className="berry-capsule-actions">
            {countryName && (
              <button
                type="button"
                className="berry-capsule-clear"
                title="Seçimi temizle"
                aria-label="Seçimi temizle"
                onClick={handleClearSelection}
              >
                ×
              </button>
            )}

            <button
              type="button"
              className="berry-capsule-go"
              disabled={!countryName}
              onMouseEnter={() => pendingDestination && prefetchDestination(pendingDestination)}
              onClick={handleGo}
            >
              {goButtonLabel}
            </button>
          </div>
        </div>

        <p className="berry-search-hint">
          Ülke, dilersen şehir ve ilçe seç — ardından tek tıkla harita, mutfak ve hava durumunu aç.
        </p>
      </div>

      {/* ORGANİK POPÜLER ŞEHİRLER */}
      <div>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'baseline',
            flexWrap: 'wrap',
            gap: '0.5rem',
            marginBottom: '1.15rem',
          }}
        >
          <div>
            <span className="berry-kicker" style={{ marginBottom: '0.2rem' }}>
              Hızlı Başlangıç
            </span>
            <h3 style={{ fontSize: '1.55rem', color: 'var(--text-primary)' }}>
              Popüler şehirler
            </h3>
            <p style={{ margin: '0.3rem 0 0', fontSize: '0.92rem', color: 'var(--text-muted)' }}>
              Nereye gideceğine karar veremediysen buradan başla. Her sayfayı açtığında farklı
              şehirler önerilir.
            </p>
          </div>
        </div>

        <div className="berry-popular-organic">
          {featuredCities.map((item) => {
            const payload = toDestination(item);
            const image = featuredImages[item.cityName];
            return (
              <div
                key={item.cityName}
                className="popular-route-card"
                style={{
                  backgroundColor: '#3f4a40',
                  backgroundImage: image ? `url("${image}")` : undefined,
                }}
                onMouseEnter={() => prefetchDestination(payload)}
                onClick={() => onSelectDestination(payload)}
              >
                <span className="popular-route-glass-tag">{item.countryName}</span>
                <h3 style={{ fontSize: '1.38rem', color: '#faf8f3' }}>{item.cityName}</h3>
                {item.blurb && (
                  <p
                    style={{
                      margin: '0.15rem 0 0.35rem',
                      fontSize: '0.86rem',
                      lineHeight: 1.45,
                      color: 'rgba(250, 248, 243, 0.92)',
                      textShadow: '0 1px 3px rgba(0, 0, 0, 0.55)',
                    }}
                  >
                    {item.blurb}
                  </p>
                )}
                <span style={{ fontSize: '0.82rem', color: 'rgba(244, 241, 234, 0.85)' }}>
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
        searchRemote={searchCityRemote}
        onSelect={handleSelectCity}
        onClose={() => setModalType(null)}
      />

      <LocationModal
        isOpen={modalType === 'district'}
        title={`${city} — İlçe Seç`}
        items={districtItems}
        loading={districtLoading}
        emptyText="Bu şehir için ilçe bilgisi yok. Şehri seçip doğrudan keşfedebilirsin."
        onSelect={handleSelectDistrict}
        onClose={() => setModalType(null)}
      />
    </div>
  );
}