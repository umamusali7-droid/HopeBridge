import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { LanguageSwitch } from './LanguageSwitch';

export function Footer() {
  const { t } = useApp();

  return (
    <footer className="bg-[#18352D] text-[#E6F1EC] mt-20">
      <div className="max-w-[1200px] mx-auto px-5 sm:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10 pb-10 border-b border-white/15">
          <div className="md:col-span-2 space-y-4">
            <div className="font-display text-xl font-bold tracking-tight text-white">
              {t.brand}
            </div>
            <p className="text-sm text-[#C7DBD2] max-w-md leading-relaxed">
              {t.mission.motto} A dignified referral network connecting people experiencing homelessness with verified foundations and shelters across India.
            </p>
            <div className="pt-1">
              <LanguageSwitch compact />
            </div>
          </div>

          <div className="space-y-3">
            <div className="text-sm font-semibold text-white">Platform</div>
            <ul className="space-y-2 text-sm text-[#C7DBD2]">
              <li><Link to="/help" className="hover:text-white transition-colors">{t.nav.helpSomeone}</Link></li>
              <li><Link to="/foundations" className="hover:text-white transition-colors">{t.nav.foundations}</Link></li>
              <li><Link to="/track" className="hover:text-white transition-colors">Track a Referral</Link></li>
              <li><Link to="/register?role=foundation" className="hover:text-white transition-colors">Register Your Foundation</Link></li>
            </ul>
          </div>

          <div className="space-y-3">
            <div className="text-sm font-semibold text-white">Trust & Safeguards</div>
            <ul className="space-y-2 text-sm text-[#C7DBD2]">
              <li><Link to="/login" className="hover:text-white transition-colors">Citizen & NGO Sign In</Link></li>
              <li><Link to="/report-issue" className="hover:text-white transition-colors">Report an Issue</Link></li>
              <li><span className="text-[#9AB7AA]">Not a donation platform</span></li>
              <li><span className="text-[#9AB7AA]">Consent-first referral policy</span></li>
            </ul>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-[#A5C0B4]">
          <span>© {new Date().getFullYear()} HopeBridge. All sample directory listings are clearly labelled for demonstration.</span>
          <span>English · తెలుగు · हिन्दी</span>
        </div>
      </div>
    </footer>
  );
}
