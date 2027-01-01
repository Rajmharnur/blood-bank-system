import { useEffect, useState } from 'react';
import { LocateFixed, Search } from 'lucide-react';
import { MapContainer, Marker, Popup, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import { api } from '../api/client';
import { bloodBankPin, hospitalPin, userPin } from '../lib/leafletFix';
import { BLOOD_GROUP_MAP, DEFAULT_MAP_CENTER } from '../lib/constants';

function RecenterMap({ center }) {
  const map = useMap();
  useEffect(() => {
    if (center?.[0] && center?.[1]) {
      map.setView(center, map.getZoom(), { animate: true });
    }
  }, [center, map]);
  return null;
}

export function NearbyMap({
  bloodBanks = [],
  hospitals = [],
  center = DEFAULT_MAP_CENTER,
  userLocation = null,
  height = '400px',
  zoom = 12,
}) {
  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white" style={{ height }}>
      <MapContainer center={center} zoom={zoom} className="h-full w-full" scrollWheelZoom>
        <RecenterMap center={userLocation || center} />
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {userLocation && (
          <Marker position={userLocation} icon={userPin}>
            <Popup>
              <p className="text-xs font-semibold text-teal-700">Your location</p>
            </Popup>
          </Marker>
        )}

        {bloodBanks.map((bank) => (
          <Marker key={`bank-${bank.id}`} position={[bank.lat, bank.lng]} icon={bloodBankPin}>
            <Popup>
              <div className="min-w-[180px] text-xs">
                <p className="font-semibold text-red-700">Blood Bank</p>
                <p className="mt-0.5 text-sm font-semibold text-slate-900">{bank.name}</p>
                <p className="text-slate-600">
                  {bank.address}, {bank.city}
                </p>
                {bank.phone && <p className="mt-1 text-slate-700">Tel: {bank.phone}</p>}
                {bank.distanceKm !== null && bank.distanceKm !== undefined && (
                  <p className="mt-1 font-medium text-slate-800">{bank.distanceKm} km away</p>
                )}
                {Array.isArray(bank.stock) && bank.stock.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1">
                    {bank.stock
                      .filter((s) => s.unitsAvailable > 0)
                      .map((s) => (
                        <span
                          key={s.bloodGroup}
                          className="rounded bg-red-50 px-1.5 py-0.5 font-medium text-red-700"
                        >
                          {BLOOD_GROUP_MAP[s.bloodGroup]}: {s.unitsAvailable}
                        </span>
                      ))}
                  </div>
                )}
              </div>
            </Popup>
          </Marker>
        ))}

        {hospitals.map((hospital) => (
          <Marker
            key={`hosp-${hospital.id}`}
            position={[hospital.lat, hospital.lng]}
            icon={hospitalPin}
          >
            <Popup>
              <div className="min-w-[180px] text-xs">
                <p className="font-semibold text-sky-700">Hospital</p>
                <p className="mt-0.5 text-sm font-semibold text-slate-900">{hospital.name}</p>
                <p className="text-slate-600">
                  {hospital.address}, {hospital.city}
                </p>
                {hospital.phone && <p className="mt-1 text-slate-700">Tel: {hospital.phone}</p>}
                {hospital.distanceKm !== null && hospital.distanceKm !== undefined && (
                  <p className="mt-1 font-medium text-slate-800">{hospital.distanceKm} km away</p>
                )}
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}

function ClickHandler({ onPick }) {
  useMapEvents({
    click(e) {
      onPick({
        lat: Number(e.latlng.lat.toFixed(6)),
        lng: Number(e.latlng.lng.toFixed(6)),
      });
    },
  });
  return null;
}

export function MapPicker({ value, onChange, height = '240px' }) {
  const position =
    value?.lat && value?.lng ? [Number(value.lat), Number(value.lng)] : null;

  return (
    <div>
      <div
        className="overflow-hidden rounded-lg border border-slate-300"
        style={{ height }}
      >
        <MapContainer
          center={position || DEFAULT_MAP_CENTER}
          zoom={12}
          className="h-full w-full"
        >
          <TileLayer
            attribution='&copy; OpenStreetMap contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <ClickHandler onPick={onChange} />
          {position && <Marker position={position} icon={userPin} />}
        </MapContainer>
      </div>
      <p className="mt-1.5 text-xs text-slate-500">
        {position
          ? `Selected coordinates: ${position[0]}, ${position[1]}`
          : 'Click on the map to pin your location.'}
      </p>
    </div>
  );
}

/**
 * Reusable map explorer with area search, radius filter, and browser geolocation.
 */
export function MapExplorer({ type = 'all', height = '420px' }) {
  const [area, setArea] = useState('');
  const [radiusKm, setRadiusKm] = useState('50');
  const [coords, setCoords] = useState(null); // [lat, lng]
  const [data, setData] = useState({ bloodBanks: [], hospitals: [] });
  const [geoError, setGeoError] = useState('');

  async function load(overrideCoords = coords) {
    const params = { type, radiusKm };
    if (area.trim()) params.area = area.trim();
    if (overrideCoords) {
      params.lat = overrideCoords[0];
      params.lng = overrideCoords[1];
    }
    try {
      const res = await api.get('/map/nearby', { params });
      setData(res.data);
    } catch {
      // keep previous map data on transient errors
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [radiusKm, type]);

  function useMyLocation() {
    setGeoError('');
    if (!navigator.geolocation) {
      setGeoError('Geolocation is not supported in this browser.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const next = [
          Number(pos.coords.latitude.toFixed(5)),
          Number(pos.coords.longitude.toFixed(5)),
        ];
        setCoords(next);
        load(next);
      },
      () => setGeoError('Could not access location. Allow location permission or filter by area.')
    );
  }

  return (
    <div className="space-y-3">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          load();
        }}
        className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white p-3"
      >
        <input
          value={area}
          onChange={(e) => setArea(e.target.value)}
          placeholder="Filter by area or city (e.g., Shivajinagar)"
          className="min-w-[180px] flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs outline-none focus:border-red-600"
        />
        <select
          value={radiusKm}
          onChange={(e) => setRadiusKm(e.target.value)}
          className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
          aria-label="Search radius"
        >
          <option value="5">Within 5 km</option>
          <option value="10">Within 10 km</option>
          <option value="25">Within 25 km</option>
          <option value="50">Within 50 km</option>
          <option value="200">Within 200 km</option>
        </select>
        <button
          type="button"
          onClick={useMyLocation}
          className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
        >
          <LocateFixed className="h-3.5 w-3.5" />
          Use my location
        </button>
        <button
          type="submit"
          className="inline-flex items-center gap-1 rounded-lg bg-red-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-800"
        >
          <Search className="h-3.5 w-3.5" />
          Filter
        </button>
      </form>

      {geoError && <p className="text-xs text-amber-700">{geoError}</p>}

      <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
        {(type === 'all' || type === 'blood_bank') && (
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-red-700" />
            Blood Banks ({data.bloodBanks.length})
          </span>
        )}
        {(type === 'all' || type === 'hospital') && (
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-sky-700" />
            Hospitals ({data.hospitals.length})
          </span>
        )}
        {coords && (
          <span className="text-teal-700">
            Centered on {coords[0]}, {coords[1]}
          </span>
        )}
      </div>

      <NearbyMap
        bloodBanks={data.bloodBanks}
        hospitals={data.hospitals}
        userLocation={coords}
        height={height}
      />
    </div>
  );
}
