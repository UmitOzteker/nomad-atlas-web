// Anasayfadaki uçuş, yemek ve rota bölümleri bu havuzdan her açılışta rastgele seçilir.
// iata: Travelpayouts için şehir/havalimanı kodu (uçuşlar İstanbul'dan, IST).
// dish.wikiTitle: tr.wikipedia.org'daki makale başlığı (resim ve açıklama oradan gelir).
// Not: yalnızca Türkçe Wikipedia'da resmi olduğu doğrulanan yemekler eklendi.

export const FLIGHT_ORIGIN = { code: 'IST', englishName: 'Istanbul' };

export const HOME_CITIES = [
  // ── Yurt dışı ──────────────────────────────────────────────
  { cityName: 'Roma', englishName: 'Rome', countryName: 'İtalya', countryAltName: 'Italy', countryCode: 'IT', lat: 41.9028, lon: 12.4964, iata: 'ROM', category: 'international', blurb: 'Kolezyum, Vatikan ve trattoria’lar; kısa bir Avrupa kaçamağı için ideal.', dish: { name: 'Pizza', wikiTitle: 'Pizza' } },
  { cityName: 'Paris', englishName: 'Paris', countryName: 'Fransa', countryAltName: 'France', countryCode: 'FR', lat: 48.8566, lon: 2.3522, iata: 'PAR', category: 'international', blurb: 'Müzeler, Seine kıyısı ve kafeler; her mevsim gidilecek bir klasik.', dish: { name: 'Kruvasan', wikiTitle: 'Kruvasan' } },
  { cityName: 'Londra', englishName: 'London', countryName: 'Birleşik Krallık', countryAltName: 'United Kingdom', countryCode: 'GB', lat: 51.5074, lon: -0.1278, iata: 'LON', category: 'international', blurb: 'Müzeler, parklar ve pazarlar; adım başı başka bir semt.', dish: { name: 'Fish and Chips', wikiTitle: 'Fish and chips' } },
  { cityName: 'Barselona', englishName: 'Barcelona', countryName: 'İspanya', countryAltName: 'Spain', countryCode: 'ES', lat: 41.3874, lon: 2.1686, iata: 'BCN', category: 'international', blurb: 'Gaudí yapıları, sahil ve tapas barları.', dish: { name: 'Paella', wikiTitle: 'Paella' } },
  { cityName: 'Amsterdam', englishName: 'Amsterdam', countryName: 'Hollanda', countryAltName: 'Netherlands', countryCode: 'NL', lat: 52.3676, lon: 4.9041, iata: 'AMS', category: 'international', blurb: 'Kanallar, bisikletler ve dünyaca ünlü müzeler.', dish: { name: 'Stroopwafel', wikiTitle: 'Stroopwafel' } },
  { cityName: 'Berlin', englishName: 'Berlin', countryName: 'Almanya', countryAltName: 'Germany', countryCode: 'DE', lat: 52.52, lon: 13.405, iata: 'BER', category: 'international', blurb: 'Tarih, sanat ve gece hayatı bir arada.', dish: { name: 'Currywurst', wikiTitle: 'Currywurst' } },
  { cityName: 'Atina', englishName: 'Athens', countryName: 'Yunanistan', countryAltName: 'Greece', countryCode: 'GR', lat: 37.9838, lon: 23.7275, iata: 'ATH', category: 'international', blurb: 'Akropolis’in gölgesinde taverna sokakları.', dish: { name: 'Musakka', wikiTitle: 'Musakka' } },
  { cityName: 'Budapeşte', englishName: 'Budapest', countryName: 'Macaristan', countryAltName: 'Hungary', countryCode: 'HU', lat: 47.4979, lon: 19.0402, iata: 'BUD', category: 'international', blurb: 'Tuna’nın iki yakası, termal hamamlar ve köprüler.', dish: { name: 'Gulaş', wikiTitle: 'Gulaş' } },
  { cityName: 'Prag', englishName: 'Prague', countryName: 'Çekya', countryAltName: 'Czechia', countryCode: 'CZ', lat: 50.0755, lon: 14.4378, iata: 'PRG', category: 'international', blurb: 'Masalsı eski şehir ve Karlov Köprüsü.', dish: { name: 'Trdelník', wikiTitle: 'Trdelník' } },
  { cityName: 'Lizbon', englishName: 'Lisbon', countryName: 'Portekiz', countryAltName: 'Portugal', countryCode: 'PT', lat: 38.7223, lon: -9.1393, iata: 'LIS', category: 'international', blurb: 'Yokuşlu sokaklar, sarı tramvaylar ve okyanus manzarası.', dish: { name: 'Pastel de Nata', wikiTitle: 'Pastel de nata' } },
  { cityName: 'Tokyo', englishName: 'Tokyo', countryName: 'Japonya', countryAltName: 'Japan', countryCode: 'JP', lat: 35.6762, lon: 139.6503, iata: 'TYO', category: 'international', blurb: 'Neon ışıklar, tapınaklar ve sonsuz sokak lezzetleri.', dish: { name: 'Ramen', wikiTitle: 'Rāmen' } },
  { cityName: 'Saraybosna', englishName: 'Sarajevo', countryName: 'Bosna-Hersek', countryAltName: 'Bosnia and Herzegovina', countryCode: 'BA', lat: 43.8563, lon: 18.4131, iata: 'SJJ', category: 'international', blurb: 'Başçarşı, Osmanlı izleri ve dağlarla çevrili bir vadi.', dish: { name: 'Ćevapi', wikiTitle: 'Ćevapi' } },
  { cityName: 'Tiflis', englishName: 'Tbilisi', countryName: 'Gürcistan', countryAltName: 'Georgia', countryCode: 'GE', lat: 41.7151, lon: 44.8271, iata: 'TBS', category: 'international', blurb: 'Kükürtlü hamamlar, balkonlu evler ve şarap mahzenleri.', dish: { name: 'Haçapuri', wikiTitle: 'Haçapuri' } },
  { cityName: 'Zürih', englishName: 'Zurich', countryName: 'İsviçre', countryAltName: 'Switzerland', countryCode: 'CH', lat: 47.3769, lon: 8.5417, iata: 'ZRH', category: 'international', blurb: 'Göl kıyısı, eski şehir ve Alplere açılan kapı.', dish: { name: 'Fondü', wikiTitle: 'Fondü' } },
  { cityName: 'Viyana', englishName: 'Vienna', countryName: 'Avusturya', countryAltName: 'Austria', countryCode: 'AT', lat: 48.2082, lon: 16.3738, iata: 'VIE', category: 'international', blurb: 'Saraylar, kahvehaneler ve klasik müzik.' },
  { cityName: 'Bakü', englishName: 'Baku', countryName: 'Azerbaycan', countryAltName: 'Azerbaijan', countryCode: 'AZ', lat: 40.4093, lon: 49.8671, iata: 'GYD', category: 'international', blurb: 'Hazar kıyısında surlu eski şehir ve modern kuleler.' },

  // ── Yurt içi ───────────────────────────────────────────────
  { cityName: 'İstanbul', englishName: 'Istanbul', countryName: 'Türkiye', countryAltName: 'Turkey', countryCode: 'TR', stateCode: '34', lat: 41.0082, lon: 28.9784, category: 'domestic', blurb: 'İki kıta, boğaz manzarası ve bitmeyen sokaklar.', dish: { name: 'Simit', wikiTitle: 'Simit' } },
  { cityName: 'Gaziantep', englishName: 'Gaziantep', countryName: 'Türkiye', countryAltName: 'Turkey', countryCode: 'TR', stateCode: '27', lat: 37.0662, lon: 37.3833, iata: 'GZT', category: 'domestic', blurb: 'Baklava, beyran ve katmer; kısa bir gastronomi kaçamağı.', dish: { name: 'Baklava', wikiTitle: 'Baklava' } },
  { cityName: 'İzmir', englishName: 'Izmir', countryName: 'Türkiye', countryAltName: 'Turkey', countryCode: 'TR', stateCode: '35', lat: 38.4237, lon: 27.1428, iata: 'ADB', category: 'domestic', blurb: 'Kordon’da gün batımı ve Ege’nin rahat temposu.', dish: { name: 'Boyoz', wikiTitle: 'Boyoz' } },
  { cityName: 'Trabzon', englishName: 'Trabzon', countryName: 'Türkiye', countryAltName: 'Turkey', countryCode: 'TR', stateCode: '61', lat: 41.0027, lon: 39.7168, iata: 'TZX', category: 'domestic', blurb: 'Yeşil yaylalar, Sümela ve Karadeniz sofrası.', dish: { name: 'Akçaabat Köftesi', wikiTitle: 'Akçaabat köftesi' } },
  { cityName: 'Kayseri', englishName: 'Kayseri', countryName: 'Türkiye', countryAltName: 'Turkey', countryCode: 'TR', stateCode: '38', lat: 38.7205, lon: 35.4826, iata: 'ASR', category: 'domestic', blurb: 'Erciyes’in eteğinde, Kapadokya’ya en yakın kapı.', dish: { name: 'Mantı', wikiTitle: 'Mantı' } },
  { cityName: 'Erzurum', englishName: 'Erzurum', countryName: 'Türkiye', countryAltName: 'Turkey', countryCode: 'TR', stateCode: '25', lat: 39.9043, lon: 41.2679, iata: 'ERZ', category: 'domestic', blurb: 'Palandöken, Çifte Minareli Medrese ve kış.', dish: { name: 'Cağ Kebabı', wikiTitle: 'Cağ kebabı' } },
  { cityName: 'Mersin', englishName: 'Mersin', countryName: 'Türkiye', countryAltName: 'Turkey', countryCode: 'TR', stateCode: '33', lat: 36.8121, lon: 34.6415, iata: 'COV', category: 'domestic', blurb: 'Akdeniz sahili, Kızkalesi ve narenciye bahçeleri.', dish: { name: 'Tantuni', wikiTitle: 'Tantuni' } },
  { cityName: 'Şanlıurfa', englishName: 'Sanliurfa', countryName: 'Türkiye', countryAltName: 'Turkey', countryCode: 'TR', stateCode: '63', lat: 37.1591, lon: 38.7969, iata: 'GNY', category: 'domestic', blurb: 'Balıklıgöl, Göbeklitepe ve sıra geceleri.', dish: { name: 'Çiğ Köfte', wikiTitle: 'Çiğ köfte' } },
  { cityName: 'Konya', englishName: 'Konya', countryName: 'Türkiye', countryAltName: 'Turkey', countryCode: 'TR', stateCode: '42', lat: 37.8746, lon: 32.4932, iata: 'KYA', category: 'domestic', blurb: 'Mevlana Müzesi ve Selçuklu mirası.', dish: { name: 'Kuzu Tandır', wikiTitle: 'Kuzu tandır' } },
  { cityName: 'Bursa', englishName: 'Bursa', countryName: 'Türkiye', countryAltName: 'Turkey', countryCode: 'TR', stateCode: '16', lat: 40.1885, lon: 29.061, iata: 'YEI', category: 'domestic', blurb: 'Uludağ, hanlar bölgesi ve Osmanlı’nın ilk başkenti.', dish: { name: 'İskender Kebap', wikiTitle: 'İskender kebap' } },
  { cityName: 'Antalya', englishName: 'Antalya', countryName: 'Türkiye', countryAltName: 'Turkey', countryCode: 'TR', stateCode: '07', lat: 36.8969, lon: 30.7133, iata: 'AYT', category: 'domestic', blurb: 'Kaleiçi, şelaleler ve turkuaz koylar.' },
  { cityName: 'Mardin', englishName: 'Mardin', countryName: 'Türkiye', countryAltName: 'Turkey', countryCode: 'TR', stateCode: '47', lat: 37.3212, lon: 40.7245, iata: 'MQM', category: 'domestic', blurb: 'Taş evler ve Mezopotamya ovasına bakan teraslar.' },
];

/** Fisher–Yates ile karıştırılmış yeni bir kopya döner. */
export const shuffle = (list) => {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
};

/** Şehir rehberini açmak için kullanılan hedef nesnesi. */
export const toDestination = (city) => ({
  type: 'city',
  isDistrict: false,
  cityName: city.cityName,
  englishName: city.englishName,
  countryName: city.countryName,
  countryAltName: city.countryAltName,
  countryCode: city.countryCode,
  stateCode: city.stateCode || null,
  lat: city.lat,
  lon: city.lon,
});

const stripParens = (text) => {
  let out = text;
  // İç içe parantezleri (Osmanlıca/telaffuz notları vb.) dıştan içe temizle
  for (let i = 0; i < 3; i += 1) out = out.replace(/\s*\([^()]*\)/g, '');
  out = out.replace(/\s+([,.;])/g, '$1').trim();
  // Kesilmiş/kapanmamış parantez veya cümle sonu olmayan özetleri kullanma
  if (out.includes('(') || out.length < 25 || !/[.!?…]$/.test(out)) return '';
  return out;
};

/**
 * Türkçe Wikipedia'dan birden çok makalenin resmini ve ilk cümlesini tek istekte getirir.
 * Dönen nesne: { [istenenBaşlık]: { image, extract } }
 */
export const fetchWikiCards = async (titles, thumbSize = 600) => {
  if (!titles.length) return {};
  const params = new URLSearchParams({
    action: 'query',
    format: 'json',
    origin: '*',
    redirects: '1',
    prop: 'pageimages|extracts',
    piprop: 'thumbnail',
    pithumbsize: String(thumbSize),
    exintro: '1',
    explaintext: '1',
    exsentences: '1',
    exlimit: 'max',
    titles: titles.join('|'),
  });
  const res = await fetch(`https://tr.wikipedia.org/w/api.php?${params}`);
  if (!res.ok) return {};
  const { query } = await res.json();
  const normalized = Object.fromEntries((query?.normalized || []).map((n) => [n.from, n.to]));
  const redirectTo = Object.fromEntries((query?.redirects || []).map((r) => [r.from, r.to]));
  const resolve = (t) => {
    const n = normalized[t] || t;
    return redirectTo[n] || n;
  };
  const byTitle = Object.fromEntries(
    Object.values(query?.pages || {}).map((p) => [
      p.title,
      { image: p.thumbnail?.source || '', extract: p.extract ? stripParens(p.extract) : '' },
    ])
  );
  return Object.fromEntries(titles.map((t) => [t, byTitle[resolve(t)] || { image: '', extract: '' }]));
};
