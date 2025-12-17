import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, useMapEvents, useMap } from 'react-leaflet';
import L from 'leaflet';
import { Coordinates } from '../types';

// Fix for default Leaflet marker icons in React
// We cannot import images directly in this environment, so we use CDN URLs
const iconUrl = 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png';
const iconRetinaUrl = 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png';
const shadowUrl = 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png';

let DefaultIcon = L.icon({
    iconUrl: iconUrl,
    iconRetinaUrl: iconRetinaUrl,
    shadowUrl: shadowUrl,
    iconSize: [25, 41],
    iconAnchor: [12, 41],
    popupAnchor: [1, -34],
    tooltipAnchor: [16, -28],
    shadowSize: [41, 41]
});

L.Marker.prototype.options.icon = DefaultIcon;

interface MapPickerProps {
  location: Coordinates;
  onLocationChange: (coords: Coordinates) => void;
}

// Helper to check if coordinate is a valid number
const isValidCoordinate = (n: number) => typeof n === 'number' && !isNaN(n);

const LocationMarker: React.FC<{ position: Coordinates, onLocationChange: (c: Coordinates) => void }> = ({ position, onLocationChange }) => {
  const map = useMap();
  
  useMapEvents({
    click(e) {
      onLocationChange({ lat: e.latlng.lat, lng: e.latlng.lng });
    },
  });

  useEffect(() => {
    if (isValidCoordinate(position.lat) && isValidCoordinate(position.lng)) {
      map.flyTo([position.lat, position.lng], map.getZoom());
    }
  }, [position, map]);

  if (!isValidCoordinate(position.lat) || !isValidCoordinate(position.lng)) {
    return null;
  }

  return <Marker position={[position.lat, position.lng]} />;
};

const MapPicker: React.FC<MapPickerProps> = ({ location, onLocationChange }) => {
  // Default center roughly over Indonesia if no location set, but we start with Jakarta in App.tsx
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  if (!isMounted) return <div className="h-64 bg-slate-200 animate-pulse rounded-lg"></div>;

  // Safe center for initialization to avoid crash if location props are NaN
  const safeCenter: [number, number] = [
    isValidCoordinate(location.lat) ? location.lat : -6.1754,
    isValidCoordinate(location.lng) ? location.lng : 106.8272
  ];

  return (
    <div className="h-64 w-full rounded-lg overflow-hidden border border-slate-300 z-0 relative">
      <MapContainer 
        center={safeCenter} 
        zoom={10} 
        style={{ height: '100%', width: '100%' }}
        scrollWheelZoom={true}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <LocationMarker position={location} onLocationChange={onLocationChange} />
      </MapContainer>
      <div className="absolute bottom-2 left-2 bg-white/90 p-1 text-xs text-slate-600 rounded z-[1000] pointer-events-none">
        Lat: {isValidCoordinate(location.lat) ? location.lat.toFixed(4) : '-'}, Lng: {isValidCoordinate(location.lng) ? location.lng.toFixed(4) : '-'}
      </div>
    </div>
  );
};

export default MapPicker;