import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  Droplets,
  HeartHandshake,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { ROLES } from '../lib/constants';
import { api } from '../api/client';
import { NearbyMap } from '../components/NearbyMap';
import { TopNavbar } from '../components/BrandLogo';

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
        // Keep UI graceful if DB isn't started yet
      });
  }, []);

  return (
    <div className="min-h-app bg-white">
      <TopNavbar />

      {/* Editorial hero band */}
      <section className="border-b border-slate-100 bg-gradient-to-br from-[#b5233a] to-[#8f1a2d] text-white">
        <div className="mx-auto max-w-7xl px-[max(1rem,env(safe-area-inset-left,0px))] py-14 sm:px-6 sm:py-20">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-rose-100/90">
            Online Blood Donation Management System
          </p>
          <h1 className="font-display mt-3 max-w-2xl text-4xl font-bold leading-[1.08] tracking-tight sm:text-6xl">
            One donation can save up to <em className="font-semibold italic">three lives.</em>
          </h1>
          <p className="mt-5 max-w-xl text-sm leading-relaxed text-rose-100/90 sm:text-base">
            Bloodconnect unites verified donors, blood banks, hospitals, and requesters on a single
            platform with live Leaflet mapping, privacy-gated requests, and instant PDF donation
            certificates.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              to="/register/donor"
              className="rounded-lg bg-white px-5 py-2.5 text-sm font-semibold text-[#b5233a] transition hover:bg-rose-50"
            >
              Become a donor
            </Link>
            <Link
              to="/register/requester"
              className="rounded-lg border border-white/40 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-white/10"
            >
              Request blood
            </Link>
          </div>
        </div>
      </section>

      <main className="mx-auto max-w-7xl px-[max(1rem,env(safe-area-inset-left,0px))] pt-12 pb-[calc(3.5rem+env(safe-area-inset-bottom,0px))] sm:px-6">
        <section>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#b5233a]">
            Role Portals
          </p>
          <h2 className="font-display mt-1.5 text-2xl font-bold text-slate-900 sm:text-3xl">
            Sign in to your portal
          </h2>

          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {Object.values(ROLES).map((role) => {
              const Icon = ROLE_ICONS[role.key];
              return (
                <Link
                  key={role.key}
                  to={role.path}
                  className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-red-300 hover:shadow-md"
                >
                  <div>
                    <span
                      className={`inline-flex h-10 w-10 items-center justify-center rounded-xl ring-1 ring-inset ${role.badge}`}
                    >
                      <Icon className="h-5 w-5" />
                    </span>
                    <h3 className="mt-4 text-base font-semibold text-slate-900">{role.label}</h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                      {role.description}
                    </p>
                  </div>
                  <div className="mt-5 inline-flex items-center gap-1 text-xs font-semibold text-[#b5233a]">
                    Open login
                    <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        <section id="find-blood" className="mt-14 scroll-mt-20">
          <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#b5233a]">
                Find Blood
              </p>
              <h2 className="font-display mt-1 text-2xl font-bold text-slate-900">
                Nearby Blood Banks &amp; Hospitals
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Live Leaflet map powered by OpenStreetMap — red pins are blood banks, blue pins are
                hospitals.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#b5233a]" />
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
            height="380px"
          />
        </section>
      </main>
    </div>
  );
}
