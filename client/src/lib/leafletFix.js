import L from 'leaflet';
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

// Fix broken default icon paths when bundling Leaflet with Vite
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

export function createColoredPin(color) {
  return L.divIcon({
    className: 'custom-leaflet-pin',
    html: `<span style="
      display:block;
      width:24px;
      height:24px;
      border-radius:9999px 9999px 9999px 0;
      background:${color};
      border:2.5px solid #ffffff;
      box-shadow:0 2px 6px rgba(15,23,42,0.3);
      transform:rotate(-45deg);
      margin-top:-12px;
      margin-left:-12px;
    "></span>`,
    iconSize: [24, 24],
    iconAnchor: [12, 24],
    popupAnchor: [0, -24],
  });
}

export const bloodBankPin = createColoredPin('#b91c1c');
export const hospitalPin = createColoredPin('#0369a1');
export const userPin = createColoredPin('#0f766e');
