import { useEffect, useRef } from 'react';
import L from 'leaflet';
import type { Organization } from '../types';

export function FoundationMap({
  foundations,
  onSelectFoundation,
  heightClass = 'h-[420px]',
}: {
  foundations: Organization[];
  onSelectFoundation?: (id: string) => void;
  heightClass?: string;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [20.5937, 78.9629],
      zoom: 5,
      scrollWheelZoom: false,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 18,
    }).addTo(map);

    markersRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      markersRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const group = markersRef.current;
    if (!map || !group) return;

    group.clearLayers();
    const bounds: L.LatLngExpression[] = [];

    for (const org of foundations) {
      for (const sh of org.shelters || []) {
        if (typeof sh.latitude !== 'number' || typeof sh.longitude !== 'number') continue;
        const pos: L.LatLngExpression = [sh.latitude, sh.longitude];
        bounds.push(pos);

        const marker = L.circleMarker(pos, {
          radius: 8,
          fillColor: '#16865E',
          color: '#FFFFFF',
          weight: 2.5,
          opacity: 1,
          fillOpacity: 0.92,
        });

        const popupDiv = document.createElement('div');
        popupDiv.className = 'text-sm text-[#18352D] min-w-[200px]';

        const title = document.createElement('div');
        title.className = 'font-semibold leading-snug mb-1';
        title.textContent = org.name;
        popupDiv.appendChild(title);

        const sub = document.createElement('div');
        sub.className = 'text-xs text-[#526B62] mb-2';
        sub.textContent = `${sh.name} · ${sh.city}, ${sh.state}`;
        popupDiv.appendChild(sub);

        const beds = document.createElement('div');
        beds.className = 'text-xs text-[#16865E] font-medium mb-2 tabular-nums';
        beds.textContent = `${sh.availability.availableBeds} / ${sh.totalCapacity} sample beds listed`;
        popupDiv.appendChild(beds);

        if (onSelectFoundation) {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className =
            'text-xs font-medium text-white bg-[#16865E] hover:bg-[#12704E] px-3 py-1.5 rounded-md';
          btn.textContent = 'View Details';
          btn.onclick = () => onSelectFoundation(org.id);
          popupDiv.appendChild(btn);
        }

        marker.bindPopup(popupDiv);
        marker.addTo(group);
      }
    }

    if (bounds.length === 1) {
      map.setView(bounds[0], 13);
    } else if (bounds.length > 1) {
      map.fitBounds(L.latLngBounds(bounds), { padding: [36, 36], maxZoom: 12 });
    }
  }, [foundations, onSelectFoundation]);

  return (
    <div
      ref={containerRef}
      className={`w-full ${heightClass} rounded-xl border border-[#D9E6DF] overflow-hidden bg-[#EAF3EE]`}
      aria-label="Map of verified foundations across India"
    />
  );
}
