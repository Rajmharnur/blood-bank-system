import { Link } from 'react-router-dom';

function DropletsMark({ color = '#ffffff', size = 20 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        d="M12.5 5.5C9.8 10 5.5 15.8 5.5 20.3C5.5 24.1 8.6 27 12.5 27C16.4 27 19.5 24.1 19.5 20.3C19.5 15.8 15.2 10 12.5 5.5Z"
        stroke={color}
        strokeWidth="2.1"
        strokeLinejoin="round"
      />
      <path
        d="M21.5 11C19.9 13.7 17.5 17 17.5 19.6C17.5 21.8 19.3 23.5 21.5 23.5C23.7 23.5 25.5 21.8 25.5 19.6C25.5 17 23.1 13.7 21.5 11Z"
        stroke={color}
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function BrandLogo({ variant = 'default', className = '' }) {
  const inverse = variant === 'inverse';

  return (
    <span className={`inline-flex shrink-0 items-center gap-2.5 ${className}`}>
      <span
        className={`flex h-9 w-9 items-center justify-center rounded-full ${
          inverse ? 'bg-white' : 'bg-[#b5233a]'
        }`}
      >
        <DropletsMark color={inverse ? '#b5233a' : '#ffffff'} size={20} />
      </span>
      <span className="text-[19px] font-bold tracking-tight">
        <span className={inverse ? 'text-white' : 'text-slate-900'}>Blood</span>
        <span className={inverse ? 'text-rose-200' : 'text-[#b5233a]'}>connect</span>
      </span>
    </span>
  );
}

export function TopNavbar() {
  return (
    <header className="sticky top-0 z-20 border-b border-slate-100 bg-white/95 pt-[env(safe-area-inset-top,0px)] backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-[max(1rem,env(safe-area-inset-left,0px))] sm:px-6">
        <Link to="/" aria-label="Bloodconnect home">
          <BrandLogo />
        </Link>

        <nav className="hidden items-center gap-8 text-sm font-medium text-slate-600 md:flex">
          <Link to="/" className="transition hover:text-slate-900">
            Home
          </Link>
          <a href="/#find-blood" className="transition hover:text-slate-900">
            Find Blood
          </a>
          <Link to="/register/requester" className="transition hover:text-slate-900">
            Request Blood
          </Link>
        </nav>

        <div className="flex shrink-0 items-center gap-3 sm:gap-5">
          <Link
            to="/login/donor"
            className="text-sm font-semibold text-slate-800 transition hover:text-[#b5233a]"
          >
            Log in
          </Link>
          <Link
            to="/register/donor"
            className="rounded-lg bg-[#b5233a] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#961c30] sm:px-4 sm:text-sm"
          >
            Become a donor
          </Link>
        </div>
      </div>
    </header>
  );
}
