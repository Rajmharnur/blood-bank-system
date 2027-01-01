import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Building2,
  Droplets,
  HeartHandshake,
  Search,
  ShieldCheck,
  ArrowRight,
  MapPin,
} from 'lucide-react';
import { ROLES } from '../lib/constants';
import { api } from '../api/client';
import { NearbyMap } from '../components/NearbyMap';

const ROLE_ICONS = {
  DONOR: HeartHandshake,
  REQUESTER: Search,
  HOSPITAL: Building2,
  BLOOD_BANK: Droplets,
  ADMIN: ShieldCheck,
};

export function Landing() {
  const [mapData, setMapData] = useState({ bloodBanks: [], hospitals: [] });

  useEffect(() => {
    api
      .get('/map/nearby')
      .then((res) => setMapData(res.data))
      .catch(() => {
        // Fallback silently when API/DB isn't booted yet
      });
  }, []);

  return (
    <div className="min-h-app bg-slate-50">
      <header className="border-b border-slate-200 bg-white pt-[env(safe-area-inset-top,0px)]">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-[max(1rem,env(safe-area-inset-left,0px))] sm:px-6">
          <div className="flex shrink-0 items-center gap-2 font-semibold text-slate-900 sm:gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-red-700 text-white sm:h-9 sm:w-9">
              <Droplets className="h-4 w-4 sm:h-5 sm:w-5" />
            </span>
            <span className="text-base tracking-tight sm:text-lg">LifeLink</span>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              to="/register/donor"
              className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100 sm:px-3 sm:text-sm"
            >
              Become a Donor
            </Link>
            <Link
              to="/register/requester"
              className="rounded-lg bg-red-700 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-red-800 sm:px-3.5 sm:text-sm"
            >
              Request Blood
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-[max(1rem,env(safe-area-inset-left,0px))] pt-10 pb-[calc(3rem+env(safe-area-inset-bottom,0px))] sm:px-6 sm:pt-12">
        <div className="max-w-2xl">
          <p className="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-3 py-1 text-xs font-medium text-red-700 ring-1 ring-inset ring-red-200">
            <MapPin className="h-3.5 w-3.5" />
            Unified Blood Bank &amp; Donation Network
          </p>
          <h1 className="mt-4 text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
            Connect donors, blood banks, and hospitals in real time.
          </h1>
          <p className="mt-4 text-base text-slate-600">
            Choose your role portal below to manage blood stock, verify donors, coordinate urgent
            requests, locate nearby centers on OpenStreetMap, and download PDF donation
            certificates.
          </p>
        </div>

        <section className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {Object.values(ROLES).map((role) => {
            const Icon = ROLE_ICONS[role.key];
            return (
              <Link
                key={role.key}
                to={role.path}
                className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-red-300 hover:shadow-md"
              >
                <div>
                  <span
                    className={`inline-flex h-10 w-10 items-center justify-center rounded-xl ring-1 ring-inset ${role.badge}`}
                  >
                    <Icon className="h-5 w-5" />
                  </span>
                  <h2 className="mt-4 text-base font-semibold text-slate-900">{role.label}</h2>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                    {role.description}
                  </p>
                </div>
                <div className="mt-5 inline-flex items-center gap-1 text-xs font-semibold text-red-700">
                  Open login
                  <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
                </div>
              </Link>
            );
          })}
        </section>

        <section className="mt-12">
          <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">
                Nearby Blood Banks &amp; Hospitals
              </h2>
              <p className="text-xs text-slate-500">
                Live Leaflet map powered by OpenStreetMap — red pins are blood banks, blue pins are
                hospitals.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-red-700" />
                Blood Banks ({mapData.bloodBanks.length})
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-sky-700" />
                Hospitals ({mapData.hospitals.length})
              </span>
            </div>
          </div>
          <NearbyMap
            bloodBanks={mapData.bloodBanks}
            hospitals={mapData.hospitals}
            height="360px"
          />
        </section>
      </main>
    </div>
  );
}
