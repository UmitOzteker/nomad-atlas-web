import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

export default function DestinationMap({ centerLat, centerLon, placeTitle, attractions }) {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);

  const pinnedAttractions = (attractions || []).filter(
    (p) => p.coordLat != null && p.coordLon != null
  );

  useEffect(() => {
    const container = mapContainerRef.current;
    if (!container || centerLat == null || centerLon == null) return;

    if (mapInstanceRef.current) {
      mapInstanceRef.current.remove();
      mapInstanceRef.current = null;
    }

    const map = L.map(container, {
      center: [centerLat, centerLon],
      zoom: 12,
      scrollWheelZoom: false,
    });

    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap',
      maxZoom: 19,
    }).addTo(map);

    const bounds = [[centerLat, centerLon]];

    const centerIcon = L.divIcon({
      className: 'na-map-center-wrap',
      html: `<div class="na-map-center-pin"></div>`,
      iconSize: [18, 18],
      iconAnchor: [9, 9],
    });
    L.marker([centerLat, centerLon], { icon: centerIcon })
      .addTo(map)
      .bindPopup(`<strong>${placeTitle}</strong><br/>Şehir Merkezi`);

    pinnedAttractions.forEach((place, idx) => {
      const pinIcon = L.divIcon({
        className: 'na-map-pin-wrap',
        html: `<div class="na-map-pin">${String(idx + 1).padStart(2, '0')}</div>`,
        iconSize: [32, 32],
        iconAnchor: [16, 16],
      });

      const safeTitle = (place.title || '').replace(/</g, '<');
      const safeSub = (place.subtitle || '').replace(/</g, '<');
      const popupHtml = `
        <div class="na-map-popup">
          ${place.image ? `<img src="${place.image}" alt="${safeTitle}" />` : ''}
          <div class="na-map-popup-body">
            <strong>${safeTitle}</strong>
            <span>${safeSub}</span>
            ${
              place.url
                ? `<a href="${place.url}" target="_blank" rel="noreferrer">Detayları Gör ↗</a>`
                : ''
            }
          </div>
        </div>
      `;

      L.marker([place.coordLat, place.coordLon], { icon: pinIcon })
        .addTo(map)
        .bindPopup(popupHtml, { maxWidth: 230 });

      bounds.push([place.coordLat, place.coordLon]);
    });

    if (bounds.length > 1) {
      map.fitBounds(bounds, { padding: [42, 42], maxZoom: 14 });
    }

    mapInstanceRef.current = map;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
    };
  }, [centerLat, centerLon, placeTitle, pinnedAttractions.length]);

  if (centerLat == null || centerLon == null) return null;

  return (
    <div className="na-map-shell">
      <div className="na-map-topbar">
        <span>🗺️ {placeTitle} İnteraktif Keşif Haritası</span>
        <span className="na-map-count">
          {pinnedAttractions.length > 0
            ? `${pinnedAttractions.length} simge nokta işaretlendi`
            : 'Merkez konum gösteriliyor'}
        </span>
      </div>
      <div ref={mapContainerRef} className="na-map-canvas" />
    </div>
  );
}