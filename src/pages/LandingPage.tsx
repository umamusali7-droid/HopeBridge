import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, MapPin, Search, ShieldCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { api, extractErrorMessage } from '../services/api';
import { CATEGORY_LABELS, type Organization } from '../types';
import { LanguageSwitch } from '../components/LanguageSwitch';
import { SafeImage } from '../components/SafeImage';

interface MetaStats {
  verifiedOrganizations: number;
  citiesCovered: number;
  listedShelters: number;
  totalReferrals: number;
  completedReferrals: number;
}

export function LandingPage() {
  const { t } = useApp();
  const [foundations, setFoundations] = useState<Organization[]>([]);
  const [stats, setStats] = useState<MetaStats | null>(null);
  const [loading, setLoading] = useState(true);

  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactTopic, setContactTopic] = useState('Foundation verification');
  const [contactMessage, setContactMessage] = useState('');
  const [contactSending, setContactSending] = useState(false);
  const [contactSent, setContactSent] = useState(false);
  const [contactError, setContactError] = useState('');

  useEffect(() => {
    Promise.all([api.get('/foundations'), api.get('/meta/stats')])
      .then(([fRes, sRes]) => {
        setFoundations((fRes.data.foundations as Organization[]).slice(0, 3));
        setStats(sRes.data as MetaStats);
      })
      .catch(() => {
        // Keep page usable even if initial fetch fails
      })
      .finally(() => setLoading(false));
  }, []);

  const handleContactSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setContactError('');
    setContactSending(true);
    try {
      await api.post('/contact', {
        name: contactName,
        email: contactEmail,
        topic: contactTopic,
        message: contactMessage,
      });
      setContactSent(true);
      setContactName('');
      setContactEmail('');
      setContactMessage('');
    } catch (err) {
      setContactError(extractErrorMessage(err));
    } finally {
      setContactSending(false);
    }
  };

  return (
    <main className="bg-[#F5FAF7]">
      {/* 1. Hero Section */}
      <section className="max-w-[1200px] mx-auto px-5 sm:px-8 pt-10 pb-14 lg:pt-14 lg:pb-18">
        <div className="flex items-center justify-between gap-4 mb-6">
          <div className="text-sm font-medium text-[#16865E]">{t.hero.kicker}</div>
          <LanguageSwitch compact />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center">
            <h1 className="font-display font-bold tracking-tight text-[#18352D] leading-[1.08] text-[clamp(2.25rem,4vw,3.5rem)] max-w-xl">
              {t.hero.headline}
            </h1>
            <p className="mt-5 text-base sm:text-lg text-[#455F56] leading-relaxed max-w-lg">
              {t.hero.description}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                to="/help"
                className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#16865E] hover:bg-[#12704E] rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                {t.hero.ctaHelp}
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/foundations"
                className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-[#18352D] bg-white border border-[#C6DBD1] hover:border-[#16865E] rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <Search className="w-4 h-4 text-[#16865E]" />
                {t.hero.ctaFind}
              </Link>
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-[#455F56]">
              <Link
                to="/register?role=foundation"
                className="font-medium text-[#18352D] underline underline-offset-4 decoration-[#16865E]/50 hover:decoration-[#16865E]"
              >
                {t.hero.ctaRegister}
              </Link>
              <span aria-hidden="true" className="text-[#B4CCC1]">·</span>
              <Link
                to="/track"
                className="hover:text-[#18352D] underline underline-offset-4 decoration-[#C6DBD1]"
              >
                Track a Referral ID
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="h-full min-h-[290px] rounded-2xl overflow-hidden border border-[#D9E6DF] bg-white">
              <SafeImage
                src="/src/assets/images/hero_hopebridge_shelter_1798516999146.jpg"
                alt="Sunlit courtyard community shelter and support center in India"
                className="w-full h-full object-cover"
                fallbackTitle="HopeBridge Courtyard Support Center"
              />
            </div>
          </div>
        </div>

        {/* Full-width 4-column summary bar below hero split */}
        <div className="mt-10 grid grid-cols-2 lg:grid-cols-4 gap-px bg-[#D9E6DF] border border-[#D9E6DF] rounded-xl overflow-hidden">
          <div className="bg-white px-6 py-5">
            <div className="font-mono text-2xl font-semibold text-[#18352D] tabular-nums">
              {stats ? stats.verifiedOrganizations : '—'}
            </div>
            <div className="mt-1 text-xs text-[#526B62]">Verified sample organizations</div>
          </div>
          <div className="bg-white px-6 py-5">
            <div className="font-mono text-2xl font-semibold text-[#18352D] tabular-nums">
              {stats ? stats.citiesCovered : '—'}
            </div>
            <div className="mt-1 text-xs text-[#526B62]">Indian cities represented</div>
          </div>
          <div className="bg-white px-6 py-5">
            <div className="font-mono text-2xl font-semibold text-[#18352D] tabular-nums">
              {stats ? stats.listedShelters : '—'}
            </div>
            <div className="mt-1 text-xs text-[#526B62]">Sample shelter locations mapped</div>
          </div>
          <div className="bg-white px-6 py-5">
            <div className="font-mono text-2xl font-semibold text-[#18352D] tabular-nums">
              {stats ? stats.totalReferrals : '—'}
            </div>
            <div className="mt-1 text-xs text-[#526B62]">Tracked referrals in system</div>
          </div>
        </div>
      </section>

      {/* 2. About HopeBridge */}
      <section className="bg-white border-y border-[#D9E6DF]">
        <div className="max-w-[1200px] mx-auto px-5 sm:px-8 py-18">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
            <div className="lg:col-span-5 rounded-2xl overflow-hidden border border-[#D9E6DF]">
              <SafeImage
                src="/src/assets/images/community_outreach_support_1798516997135.jpg"
                alt="Community volunteers listening respectfully with an older adult under shade trees"
                className="w-full h-full object-cover min-h-[260px]"
                fallbackTitle="Respectful Community Outreach"
              />
            </div>
            <div className="lg:col-span-7 flex flex-col justify-center">
              <div className="text-sm font-medium text-[#16865E] mb-3">{t.about.label}</div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#18352D]">
                {t.about.title}
              </h2>
              <p className="mt-5 text-base text-[#455F56] leading-relaxed max-w-2xl">
                {t.about.body1}
              </p>
              <p className="mt-4 text-base text-[#455F56] leading-relaxed max-w-2xl">
                {t.about.body2}
              </p>
              <div className="mt-7 flex flex-wrap gap-6 text-sm text-[#18352D] font-medium">
                <span className="inline-flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#16865E]" />
                  No donations collected
                </span>
                <span className="inline-flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#16865E]" />
                  Informed consent required
                </span>
                <span className="inline-flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-[#16865E]" />
                  Privacy-safe location sharing
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. How It Works */}
      <section id="how-it-works" className="max-w-[1200px] mx-auto px-5 sm:px-8 py-18">
        <div className="max-w-2xl mb-10">
          <div className="text-sm font-medium text-[#16865E] mb-2">{t.howItWorks.label}</div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#18352D]">
            {t.howItWorks.title}
          </h2>
          <p className="mt-3 text-base text-[#455F56]">{t.howItWorks.subtitle}</p>
        </div>

        <ol className="divide-y divide-[#D9E6DF] border-t border-b border-[#D9E6DF]">
          {t.howItWorks.steps.map((step, idx) => (
            <li
              key={step.title}
              className="py-6 grid grid-cols-1 md:grid-cols-12 gap-3 md:gap-8 items-baseline"
            >
              <div className="md:col-span-2 font-mono text-sm font-medium text-[#16865E] tabular-nums">
                Step 0{idx + 1}
              </div>
              <div className="md:col-span-4 font-display text-lg font-semibold text-[#18352D]">
                {step.title}
              </div>
              <div className="md:col-span-6 text-sm sm:text-base text-[#455F56] leading-relaxed">
                {step.body}
              </div>
            </li>
          ))}
        </ol>

        <p className="mt-6 text-sm text-[#526B62] bg-white border border-[#D9E6DF] rounded-xl px-5 py-4">
          {t.howItWorks.disclaimer}
        </p>
      </section>

      {/* 4. Find Verified Foundations Preview */}
      <section className="bg-white border-y border-[#D9E6DF]">
        <div className="max-w-[1200px] mx-auto px-5 sm:px-8 py-18">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div className="max-w-xl">
              <div className="text-sm font-medium text-[#16865E] mb-2">{t.foundationsSection.label}</div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#18352D]">
                {t.foundationsSection.title}
              </h2>
              <p className="mt-2 text-sm sm:text-base text-[#455F56]">{t.foundationsSection.subtitle}</p>
            </div>
            <Link
              to="/foundations"
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#16865E] hover:text-[#12704E] whitespace-nowrap shrink-0"
            >
              {t.foundationsSection.viewAll}
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <p className="mb-6 text-xs text-[#526B62]">{t.foundationsSection.sampleNotice}</p>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-80 rounded-xl bg-[#EEF5F1] animate-pulse" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {foundations.map((org) => (
                <Link
                  key={org.id}
                  to={`/foundations/${org.id}`}
                  className="group flex flex-col rounded-xl overflow-hidden bg-[#F5FAF7] border border-[#D9E6DF] hover:border-[#16865E] transition-colors"
                >
                  <div className="h-44 overflow-hidden bg-[#EAF3EE]">
                    <SafeImage
                      src={org.coverImageUrl}
                      alt={org.name}
                      className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                      fallbackTitle={org.name}
                    />
                  </div>
                  <div className="p-5 flex-1 flex flex-col">
                    <div className="text-xs text-[#16865E] font-medium mb-1">
                      {org.isSample ? 'Sample Verified Listing' : 'Verified Organization'}
                    </div>
                    <h3 className="font-display text-lg font-semibold text-[#18352D] leading-snug">
                      {org.name}
                    </h3>
                    <div className="mt-1.5 text-xs text-[#526B62]">
                      {org.city}, {org.state}
                      <span aria-hidden="true"> · </span>
                      <span className="tabular-nums">{org.totalAvailableBeds ?? 0} sample beds listed</span>
                    </div>
                    <p className="mt-3 text-sm text-[#455F56] line-clamp-2 flex-1">
                      {org.description}
                    </p>
                    <div className="mt-4 pt-3 border-t border-[#D9E6DF] text-xs text-[#526B62] truncate">
                      {org.services.map((s) => CATEGORY_LABELS[s]).join(' · ')}
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 5. Our Mission */}
      <section id="mission" className="max-w-[1200px] mx-auto px-5 sm:px-8 py-18">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-5">
            <div className="text-sm font-medium text-[#16865E] mb-2">{t.mission.label}</div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#18352D]">
              {t.mission.title}
            </h2>
            <p className="mt-4 text-base text-[#455F56] leading-relaxed">{t.mission.body}</p>
            <p className="mt-6 font-display text-lg font-semibold text-[#18352D]">
              “{t.mission.motto}”
            </p>
          </div>
          <div className="lg:col-span-7 divide-y divide-[#D9E6DF] border-t border-b border-[#D9E6DF]">
            {t.mission.pillars.map((pillar, i) => (
              <div key={pillar.title} className="py-5">
                <div className="font-display text-base font-semibold text-[#18352D]">
                  0{i + 1}. {pillar.title}
                </div>
                <p className="mt-1.5 text-sm text-[#455F56] leading-relaxed">{pillar.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. Why HopeBridge */}
      <section className="bg-white border-y border-[#D9E6DF]">
        <div className="max-w-[1200px] mx-auto px-5 sm:px-8 py-18">
          <div className="max-w-2xl mb-10">
            <div className="text-sm font-medium text-[#16865E] mb-2">{t.why.label}</div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#18352D]">
              {t.why.title}
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {t.why.items.map((item) => (
              <div key={item.title} className="pt-4 border-t border-[#D9E6DF]">
                <h3 className="font-display text-base font-semibold text-[#18352D]">{item.title}</h3>
                <p className="mt-2 text-sm text-[#455F56] leading-relaxed">{item.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 7. Contact Section */}
      <section id="contact" className="max-w-[1200px] mx-auto px-5 sm:px-8 py-18">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
          <div className="lg:col-span-5">
            <div className="text-sm font-medium text-[#16865E] mb-2">{t.contact.label}</div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#18352D]">
              {t.contact.title}
            </h2>
            <p className="mt-3 text-base text-[#455F56] leading-relaxed">{t.contact.subtitle}</p>
            <div className="mt-8 space-y-2 text-sm text-[#455F56]">
              <div>Need to flag an inaccurate listing or safety concern?</div>
              <Link to="/report-issue" className="font-semibold text-[#16865E] hover:underline underline-offset-4">
                Submit a formal issue report
              </Link>
            </div>
          </div>

          <div className="lg:col-span-7 bg-white border border-[#D9E6DF] rounded-2xl p-6 sm:p-8">
            {contactSent ? (
              <div className="py-8 text-center space-y-3">
                <CheckCircle2 className="w-8 h-8 text-[#16865E] mx-auto" />
                <div className="font-display text-lg font-semibold text-[#18352D]">
                  {t.contact.sent}
                </div>
                <button
                  type="button"
                  onClick={() => setContactSent(false)}
                  className="text-sm font-medium text-[#16865E] hover:underline"
                >
                  Send another message
                </button>
              </div>
            ) : (
              <form onSubmit={handleContactSubmit} className="space-y-4">
                {contactError && (
                  <div className="text-sm text-[#9F2D2D] bg-[#FDF2F2] border border-[#F5C6C6] rounded-lg px-4 py-3">
                    {contactError}
                  </div>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="contact-name" className="block text-sm font-medium text-[#18352D] mb-1.5">
                      {t.contact.name}
                    </label>
                    <input
                      id="contact-name"
                      type="text"
                      required
                      value={contactName}
                      onChange={(e) => setContactName(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#C6DBD1] bg-[#F5FAF7] focus:bg-white"
                    />
                  </div>
                  <div>
                    <label htmlFor="contact-email" className="block text-sm font-medium text-[#18352D] mb-1.5">
                      {t.contact.email}
                    </label>
                    <input
                      id="contact-email"
                      type="email"
                      required
                      value={contactEmail}
                      onChange={(e) => setContactEmail(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#C6DBD1] bg-[#F5FAF7] focus:bg-white"
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="contact-topic" className="block text-sm font-medium text-[#18352D] mb-1.5">
                    {t.contact.topic}
                  </label>
                  <select
                    id="contact-topic"
                    value={contactTopic}
                    onChange={(e) => setContactTopic(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#C6DBD1] bg-[#F5FAF7] focus:bg-white"
                  >
                    <option value="Foundation verification">Foundation verification</option>
                    <option value="General inquiry">General inquiry</option>
                    <option value="Referral support">Referral support</option>
                    <option value="Regional partnership">Regional partnership</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="contact-message" className="block text-sm font-medium text-[#18352D] mb-1.5">
                    {t.contact.message}
                  </label>
                  <textarea
                    id="contact-message"
                    rows={4}
                    required
                    minLength={10}
                    value={contactMessage}
                    onChange={(e) => setContactMessage(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#C6DBD1] bg-[#F5FAF7] focus:bg-white"
                  />
                </div>
                <button
                  type="submit"
                  disabled={contactSending}
                  className="px-5 py-2.5 text-sm font-semibold text-white bg-[#16865E] hover:bg-[#12704E] rounded-lg transition-colors disabled:opacity-60"
                >
                  {contactSending ? 'Sending…' : t.contact.send}
                </button>
              </form>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}
