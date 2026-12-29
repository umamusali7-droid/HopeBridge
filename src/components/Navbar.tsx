import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { useApp } from '../context/AppContext';

export function Navbar() {
  const { user, t } = useApp();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const dashboardPath =
    user?.role === 'admin'
      ? '/admin'
      : user?.role === 'foundation'
      ? '/foundation'
      : '/citizen';

  const handleSectionLink = (hash: string) => {
    setMobileOpen(false);
    if (location.pathname !== '/') {
      navigate('/');
      setTimeout(() => {
        const el = document.querySelector(hash);
        el?.scrollIntoView({ behavior: 'smooth' });
      }, 80);
    } else {
      const el = document.querySelector(hash);
      el?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-[#D9E6DF]">
      <div className="max-w-[1200px] mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Brand wordmark only */}
        <Link
          to="/"
          className="font-display text-lg font-bold tracking-tight text-[#18352D] whitespace-nowrap shrink-0 flex items-center gap-2"
        >
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
            className="shrink-0"
          >
            <path
              d="M3 16.5C3 11.2533 7.02944 7 12 7C16.9706 7 21 11.2533 21 16.5"
              stroke="#16865E"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
            <path
              d="M7 16.5C7 13.4624 9.23858 11 12 11C14.7614 11 17 13.4624 17 16.5"
              stroke="#18352D"
              strokeWidth="2"
              strokeLinecap="round"
            />
            <line x1="2" y1="16.5" x2="22" y2="16.5" stroke="#18352D" strokeWidth="2" strokeLinecap="round" />
          </svg>
          <span>{t.brand}</span>
        </Link>

        {/* Zone 2: 5 concise single-line text nav links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#3C564D]" aria-label="Primary navigation">
          <button
            type="button"
            onClick={() => handleSectionLink('#how-it-works')}
            className="hover:text-[#18352D] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            {t.nav.howItWorks}
          </button>
          <Link
            to="/foundations"
            className={`hover:text-[#18352D] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 ${
              location.pathname.startsWith('/foundations') ? 'text-[#16865E] underline' : ''
            }`}
          >
            {t.nav.foundations}
          </Link>
          <Link
            to="/help"
            className={`hover:text-[#18352D] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 ${
              location.pathname === '/help' ? 'text-[#16865E] underline' : ''
            }`}
          >
            {t.nav.helpSomeone}
          </Link>
          <button
            type="button"
            onClick={() => handleSectionLink('#mission')}
            className="hover:text-[#18352D] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            {t.nav.mission}
          </button>
          <button
            type="button"
            onClick={() => handleSectionLink('#contact')}
            className="hover:text-[#18352D] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            {t.nav.contact}
          </button>
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-3 shrink-0">
          <Link
            to={user ? dashboardPath : '/login'}
            className="px-4 py-2 text-sm font-medium text-white bg-[#16865E] hover:bg-[#12704E] rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            {user ? t.nav.dashboard : t.nav.signIn}
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="md:hidden p-2 rounded-lg text-[#18352D] hover:bg-[#EEF5F1]"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-[#D9E6DF] bg-white px-5 py-4 space-y-2">
          <button
            type="button"
            onClick={() => handleSectionLink('#how-it-works')}
            className="block w-full text-left py-2.5 text-sm font-medium text-[#18352D]"
          >
            {t.nav.howItWorks}
          </button>
          <Link
            to="/foundations"
            onClick={() => setMobileOpen(false)}
            className="block py-2.5 text-sm font-medium text-[#18352D]"
          >
            {t.nav.foundations}
          </Link>
          <Link
            to="/help"
            onClick={() => setMobileOpen(false)}
            className="block py-2.5 text-sm font-medium text-[#18352D]"
          >
            {t.nav.helpSomeone}
          </Link>
          <button
            type="button"
            onClick={() => handleSectionLink('#mission')}
            className="block w-full text-left py-2.5 text-sm font-medium text-[#18352D]"
          >
            {t.nav.mission}
          </button>
          <button
            type="button"
            onClick={() => handleSectionLink('#contact')}
            className="block w-full text-left py-2.5 text-sm font-medium text-[#18352D]"
          >
            {t.nav.contact}
          </button>
        </div>
      )}
    </header>
  );
}
