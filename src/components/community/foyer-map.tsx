import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

export type MapFoyerPoint = {
  id: string;
  name: string;
  latitude: number | null;
  longitude: number | null;
  is_demo: boolean;
  cityName: string;
  countryName: string;
};

export default function FoyerMap({
  foyers,
  selectedId,
  onSelect,
}: {
  foyers: MapFoyerPoint[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;
    const map = L.map(containerRef.current, { scrollWheelZoom: false }).setView([7.69, -5.03], 5);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap',
      maxZoom: 18,
    }).addTo(map);
    layerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;
    return () => {
      map.remove();
      mapRef.current = null;
      layerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const group = layerRef.current;
    if (!map || !group) return;
    group.clearLayers();

    const located = foyers.filter((f): f is MapFoyerPoint & { latitude: number; longitude: number } =>
      typeof f.latitude === 'number' && typeof f.longitude === 'number',
    );

    for (const f of located) {
      const isSelected = f.id === selectedId;
      const marker = L.circleMarker([f.latitude, f.longitude], {
        radius: isSelected ? 11 : 8,
        color: '#174B35',
        weight: isSelected ? 3 : 2,
        fillColor: isSelected ? '#C69A3A' : '#174B35',
        fillOpacity: 0.9,
      });
      marker.bindTooltip(`${f.name} — ${f.cityName}, ${f.countryName}`, { direction: 'top' });
      marker.on('click', () => onSelect(f.id));
      marker.addTo(group);
    }

    if (located.length === 1 && located[0]) {
      map.setView([located[0].latitude, located[0].longitude], 11);
    } else if (located.length > 1) {
      const bounds = L.latLngBounds(located.map((f) => [f.latitude, f.longitude] as [number, number]));
      map.fitBounds(bounds, { padding: [40, 40], maxZoom: 10 });
    }
  }, [foyers, selectedId, onSelect]);

  return <div ref={containerRef} className="map-canvas" aria-label="Carte interactive des Foyers des Moissonneurs" />;
}