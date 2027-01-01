const STATUS_STYLES = {
  PENDING: 'bg-amber-50 text-amber-700 ring-amber-200',
  ACCEPTED: 'bg-sky-50 text-sky-700 ring-sky-200',
  FULFILLED: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  REJECTED: 'bg-red-50 text-red-700 ring-red-200',
  CANCELLED: 'bg-slate-100 text-slate-600 ring-slate-200',
  TESTED_PASS: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  TESTED_FAIL: 'bg-red-50 text-red-700 ring-red-200',
  UNVERIFIED: 'bg-amber-50 text-amber-700 ring-amber-200',
  APPROVED: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
};

const URGENCY_STYLES = {
  NORMAL: 'bg-slate-100 text-slate-700',
  URGENT: 'bg-amber-100 text-amber-800',
  CRITICAL: 'bg-red-100 text-red-800',
};

export function StatusBadge({ status }) {
  return (
    <span
      className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset ${
        STATUS_STYLES[status] || 'bg-slate-100 text-slate-700 ring-slate-200'
      }`}
    >
      {status?.replace('_', ' ')}
    </span>
  );
}

export function UrgencyBadge({ urgency }) {
  return (
    <span
      className={`inline-flex rounded-md px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
        URGENCY_STYLES[urgency] || 'bg-slate-100 text-slate-700'
      }`}
    >
      {urgency}
    </span>
  );
}

export function TabBar({ tabs, active, onChange }) {
  return (
    <div
      className="no-scrollbar scroll-contain mb-6 flex touch-pan-x flex-nowrap gap-1 overflow-x-auto rounded-xl border border-slate-200 bg-white p-1 sm:flex-wrap"
      role="tablist"
    >
      {tabs.map((tab) => {
        const isActive = active === tab.id;
        return (
          <button
            key={tab.id}
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(tab.id)}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
              isActive
                ? 'bg-red-700 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            {tab.label}
            {typeof tab.count === 'number' && tab.count > 0 && (
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                  isActive ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-700'
                }`}
              >
                {tab.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
