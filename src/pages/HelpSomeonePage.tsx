import { useEffect, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, ShieldCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { api, extractErrorMessage } from '../services/api';
import {
  ASSISTANCE_CATEGORIES,
  INDIAN_STATES,
  type AssistanceCategory,
  type AssistanceRequest,
  type FoundationMatchResult,
} from '../types';

const AGE_GROUPS = [
  'Child / Youth (under 18, accompanied)',
  'Young Adult (18–29)',
  'Adult (30–59)',
  'Senior Citizen (60+)',
  'Family with children',
  'Unsure / Prefer not to say',
];

export function HelpSomeonePage() {
  const { t, user } = useApp();
  const [searchParams] = useSearchParams();
  const preselectedOrgId = searchParams.get('org') || '';

  const [isAnonymous, setIsAnonymous] = useState(false);
  const [personPreferredName, setPersonPreferredName] = useState('');
  const [ageGroup, setAgeGroup] = useState(AGE_GROUPS[2]);
  const [gender, setGender] = useState('');
  const [approximateLocation, setApproximateLocation] = useState('');
  const [city, setCity] = useState(user?.city || 'Hyderabad');
  const [state, setState] = useState(user?.state || 'Telangana');
  const [assistanceCategory, setAssistanceCategory] = useState<AssistanceCategory>('emergency_shelter');
  const [description, setDescription] = useState('');
  const [preferredContactMethod, setPreferredContactMethod] = useState('In-app update');
  const [contactDetails, setContactDetails] = useState('');
  const [additionalInfo, setAdditionalInfo] = useState('');
  const [informedConsentConfirmed, setInformedConsentConfirmed] = useState(false);
  const [preferredOrganizationId, setPreferredOrganizationId] = useState(preselectedOrgId);

  const [matches, setMatches] = useState<FoundationMatchResult[]>([]);
  const [matchMode, setMatchMode] = useState<'directory' | 'ai' | null>(null);
  const [matchingLoading, setMatchingLoading] = useState(false);
  const [matchError, setMatchError] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [createdRequest, setCreatedRequest] = useState<AssistanceRequest | null>(null);

  useEffect(() => {
    if (!city.trim() && !state) return;
    api
      .post<{ recommendations: FoundationMatchResult[] }>('/foundations/recommend', {
        city,
        state,
        assistanceCategory,
      })
      .then((res) => {
        if (matchMode !== 'ai') {
          setMatches(res.data.recommendations);
          setMatchMode('directory');
        }
      })
      .catch(() => {});
  }, [city, state, assistanceCategory, matchMode]);

  const handleAiMatch = async () => {
    setMatchError('');
    if (description.trim().length < 10) {
      setMatchError('Please enter a short situation description (at least 10 characters) before requesting AI matching.');
      return;
    }
    setMatchingLoading(true);
    try {
      const res = await api.post<{ matches: FoundationMatchResult[] }>('/ai/match-foundations', {
        city,
        state,
        assistanceCategory,
        ageGroup,
        situationSummary: description,
      });
      setMatches(res.data.matches);
      setMatchMode('ai');
      if (res.data.matches[0] && !preferredOrganizationId) {
        setPreferredOrganizationId(res.data.matches[0].organizationId);
      }
    } catch (err) {
      setMatchError(extractErrorMessage(err));
    } finally {
      setMatchingLoading(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitError('');
    if (!informedConsentConfirmed) {
      setSubmitError('Please confirm that informed consent was received before submitting this referral.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.post<{ request: AssistanceRequest }>('/requests', {
        isAnonymous,
        personPreferredName: isAnonymous ? '' : personPreferredName,
        ageGroup,
        gender,
        approximateLocation,
        city,
        state,
        assistanceCategory,
        description,
        preferredContactMethod,
        contactDetails: isAnonymous ? '' : contactDetails,
        additionalInfo,
        informedConsentConfirmed: true,
        preferredOrganizationId: preferredOrganizationId || undefined,
      });
      setCreatedRequest(res.data.request);
    } catch (err) {
      setSubmitError(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (createdRequest) {
    return (
      <main className="max-w-[700px] mx-auto px-5 sm:px-8 py-14 sm:py-20">
        <div className="bg-white border border-[#D9E6DF] rounded-2xl p-8 space-y-6">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-7 h-7 text-[#16865E] shrink-0 mt-0.5" />
            <div>
              <h1 className="font-display text-2xl font-bold text-[#18352D]">
                Referral Submitted Successfully
              </h1>
              <p className="mt-1 text-sm text-[#455F56]">
                Thank you for making a respectful connection. Availability is reviewed directly by the matched foundation before confirmation.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-5 border-t border-[#EAF2ED] text-sm">
            <div>
              <div className="text-xs text-[#526B62]">Request ID</div>
              <div className="font-mono text-xl font-semibold text-[#18352D] mt-0.5">
                {createdRequest.requestCode}
              </div>
            </div>
            <div>
              <div className="text-xs text-[#526B62]">Current Status</div>
              <div className="font-semibold text-[#2E628D] mt-1">{createdRequest.status}</div>
            </div>
            <div>
              <div className="text-xs text-[#526B62]">Matched Foundation</div>
              <div className="text-[#18352D] font-medium mt-0.5">
                {createdRequest.matchedOrganizationName || 'Pending manual review'}
              </div>
            </div>
            <div>
              <div className="text-xs text-[#526B62]">Approximate Area</div>
              <div className="text-[#18352D] font-medium mt-0.5">
                {createdRequest.city}, {createdRequest.state}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 pt-4 border-t border-[#EAF2ED]">
            <Link
              to={`/track?code=${createdRequest.requestCode}`}
              className="px-5 py-2.5 text-sm font-semibold text-white bg-[#16865E] hover:bg-[#12704E] rounded-lg transition-colors"
            >
              Track Referral Status
            </Link>
            {user && (
              <Link
                to="/citizen"
                className="px-5 py-2.5 text-sm font-semibold text-[#18352D] bg-[#F5FAF7] border border-[#C6DBD1] hover:border-[#16865E] rounded-lg transition-colors"
              >
                Go to Citizen Dashboard
              </Link>
            )}
            <button
              type="button"
              onClick={() => {
                setCreatedRequest(null);
                setDescription('');
                setApproximateLocation('');
                setAdditionalInfo('');
                setInformedConsentConfirmed(false);
              }}
              className="px-4 py-2.5 text-sm font-medium text-[#526B62] hover:text-[#18352D]"
            >
              Submit Another Referral
            </button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="max-w-[1100px] mx-auto px-5 sm:px-8 py-10 sm:py-14">
      <div className="max-w-2xl mb-8">
        <div className="text-sm font-medium text-[#16865E] mb-1">Consent-First Referral</div>
        <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#18352D]">
          {t.helpForm.title}
        </h1>
        <p className="mt-2 text-sm sm:text-base text-[#455F56]">{t.helpForm.subtitle}</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-8 bg-white border border-[#D9E6DF] rounded-2xl p-6 sm:p-8 space-y-6"
        >
          {submitError && (
            <div className="text-sm text-[#9F2D2D] bg-[#FDF2F2] border border-[#F5C6C6] rounded-lg px-4 py-3">
              {submitError}
            </div>
          )}

          {/* Consent Banner */}
          <div className="bg-[#F5FAF7] border border-[#C6DBD1] rounded-xl p-4 sm:p-5 space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#18352D]">
              <ShieldCheck className="w-4 h-4 text-[#16865E]" />
              <span>{t.helpForm.consentTitle}</span>
            </div>
            <p className="text-xs sm:text-sm text-[#455F56] leading-relaxed">
              {t.helpForm.consentBody}
            </p>
            <label className="flex items-start gap-2.5 text-sm text-[#18352D] font-medium cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={informedConsentConfirmed}
                onChange={(e) => setInformedConsentConfirmed(e.target.checked)}
                required
                className="mt-0.5 accent-[#16865E] w-4 h-4 rounded shrink-0"
              />
              <span>{t.helpForm.consentCheck}</span>
            </label>
          </div>

          {/* Privacy Toggle */}
          <label className="flex items-center gap-2.5 text-sm text-[#455F56] cursor-pointer">
            <input
              type="checkbox"
              checked={isAnonymous}
              onChange={(e) => setIsAnonymous(e.target.checked)}
              className="accent-[#16865E] w-4 h-4 rounded"
            />
            <span>{t.helpForm.anonymousLabel}</span>
          </label>

          {!isAnonymous && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="ref-name" className="block text-sm font-medium text-[#18352D] mb-1.5">
                  Preferred Name (optional)
                </label>
                <input
                  id="ref-name"
                  type="text"
                  value={personPreferredName}
                  onChange={(e) => setPersonPreferredName(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#C6DBD1] bg-[#F5FAF7] focus:bg-white"
                />
              </div>
              <div>
                <label htmlFor="ref-contact" className="block text-sm font-medium text-[#18352D] mb-1.5">
                  Your Follow-up Contact (optional)
                </label>
                <input
                  id="ref-contact"
                  type="text"
                  placeholder="Phone or email for coordinator follow-up"
                  value={contactDetails}
                  onChange={(e) => setContactDetails(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#C6DBD1] bg-[#F5FAF7] focus:bg-white"
                />
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="ref-age" className="block text-sm font-medium text-[#18352D] mb-1.5">
                Approximate Age Group
              </label>
              <select
                id="ref-age"
                value={ageGroup}
                onChange={(e) => setAgeGroup(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#C6DBD1] bg-[#F5FAF7] focus:bg-white"
              >
                {AGE_GROUPS.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="ref-gender" className="block text-sm font-medium text-[#18352D] mb-1.5">
                Gender (optional)
              </label>
              <select
                id="ref-gender"
                value={gender}
                onChange={(e) => setGender(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#C6DBD1] bg-[#F5FAF7] focus:bg-white"
              >
                <option value="">Prefer not to specify</option>
                <option value="Female">Female</option>
                <option value="Male">Male</option>
                <option value="Non-binary / Other">Non-binary / Other</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="ref-city" className="block text-sm font-medium text-[#18352D] mb-1.5">
                City
              </label>
              <input
                id="ref-city"
                type="text"
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#C6DBD1] bg-[#F5FAF7] focus:bg-white"
              />
            </div>
            <div>
              <label htmlFor="ref-state" className="block text-sm font-medium text-[#18352D] mb-1.5">
                State
              </label>
              <select
                id="ref-state"
                value={state}
                onChange={(e) => setState(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#C6DBD1] bg-[#F5FAF7] focus:bg-white"
              >
                {INDIAN_STATES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="ref-loc" className="block text-sm font-medium text-[#18352D] mb-1.5">
              Approximate Location / Landmark Area
            </label>
            <input
              id="ref-loc"
              type="text"
              required
              minLength={3}
              placeholder="General locality or landmark only (not published publicly)"
              value={approximateLocation}
              onChange={(e) => setApproximateLocation(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#C6DBD1] bg-[#F5FAF7] focus:bg-white"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="ref-cat" className="block text-sm font-medium text-[#18352D] mb-1.5">
                Type of Assistance Required
              </label>
              <select
                id="ref-cat"
                value={assistanceCategory}
                onChange={(e) => setAssistanceCategory(e.target.value as AssistanceCategory)}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#C6DBD1] bg-[#F5FAF7] focus:bg-white"
              >
                {ASSISTANCE_CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="ref-method" className="block text-sm font-medium text-[#18352D] mb-1.5">
                Preferred Contact Method
              </label>
              <select
                id="ref-method"
                value={preferredContactMethod}
                onChange={(e) => setPreferredContactMethod(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#C6DBD1] bg-[#F5FAF7] focus:bg-white"
              >
                <option value="In-app update">In-app status update</option>
                <option value="Phone call with citizen">Phone call with referring citizen</option>
                <option value="SMS / WhatsApp update">Text update to referring citizen</option>
                <option value="Email follow-up">Email follow-up</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="ref-desc" className="block text-sm font-medium text-[#18352D] mb-1.5">
              Short Situation Description
            </label>
            <textarea
              id="ref-desc"
              rows={4}
              required
              minLength={10}
              placeholder="Briefly share immediate shelter or accessibility needs without including sensitive medical records or private IDs."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#C6DBD1] bg-[#F5FAF7] focus:bg-white"
            />
          </div>

          <div>
            <label htmlFor="ref-extra" className="block text-sm font-medium text-[#18352D] mb-1.5">
              Additional Information (optional)
            </label>
            <textarea
              id="ref-extra"
              rows={2}
              placeholder="Preferred language, mobility considerations, or best time for outreach follow-up."
              value={additionalInfo}
              onChange={(e) => setAdditionalInfo(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#C6DBD1] bg-[#F5FAF7] focus:bg-white"
            />
          </div>

          <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-3 text-sm font-semibold text-white bg-[#16865E] hover:bg-[#12704E] rounded-lg transition-colors disabled:opacity-60"
            >
              {submitting ? 'Submitting Referral…' : t.helpForm.submit}
            </button>
            <span className="text-xs text-[#526B62]">
              No photograph required · Privacy protected
            </span>
          </div>
        </form>

        {/* Right rail: Recommended Verified Foundations */}
        <aside className="lg:col-span-4 space-y-4">
          <div className="bg-white border border-[#D9E6DF] rounded-2xl p-5 space-y-4">
            <div>
              <div className="text-xs font-medium text-[#16865E] mb-1">
                {matchMode === 'ai' ? 'AI-Assisted Suggestions' : 'Suggested Verified Foundations'}
              </div>
              <h2 className="font-display text-base font-semibold text-[#18352D]">
                Choose a Foundation
              </h2>
              <p className="mt-1 text-xs text-[#526B62]">
                Select a verified organization below or let HopeBridge route automatically.
              </p>
            </div>

            <button
              type="button"
              onClick={handleAiMatch}
              disabled={matchingLoading}
              className="w-full py-2 px-3 text-xs font-semibold text-[#18352D] bg-[#EAF3EE] hover:bg-[#DCECE3] border border-[#C6DBD1] rounded-lg transition-colors disabled:opacity-60"
            >
              {matchingLoading ? 'Analyzing options…' : t.helpForm.aiMatch}
            </button>

            {matchError && (
              <div className="text-xs text-[#9F2D2D] bg-[#FDF2F2] border border-[#F5C6C6] rounded-lg px-3 py-2">
                {matchError}
              </div>
            )}

            <div className="divide-y divide-[#EAF2ED]">
              {matches.map((m) => {
                const selected = preferredOrganizationId === m.organizationId;
                return (
                  <button
                    key={m.organizationId}
                    type="button"
                    onClick={() =>
                      setPreferredOrganizationId(selected ? '' : m.organizationId)
                    }
                    className={`w-full text-left py-3 px-2 -mx-2 rounded-lg transition-colors ${
                      selected ? 'bg-[#EAF5EF]' : 'hover:bg-[#F5FAF7]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-sm font-semibold text-[#18352D] leading-snug">
                        {m.organizationName}
                      </span>
                      {selected && (
                        <span className="text-xs font-medium text-[#16865E] shrink-0">Selected</span>
                      )}
                    </div>
                    <div className="text-xs text-[#526B62] mt-0.5 tabular-nums">
                      {m.city}, {m.state} · {m.availableBeds} sample beds
                    </div>
                    <p className="text-xs text-[#455F56] mt-1 leading-relaxed">{m.reason}</p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="text-xs text-[#526B62] px-1 leading-relaxed">
            Reminder: Always respect a person’s autonomy. Not everyone prefers shelter admission; offer information respectfully without pressure.
          </div>
        </aside>
      </div>
    </main>
  );
}
