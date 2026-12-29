import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Mail, MapPin, Phone, ShieldCheck } from 'lucide-react';
import { api, extractErrorMessage } from '../services/api';
import { CATEGORY_LABELS, type Organization } from '../types';
import { FoundationMap } from '../components/FoundationMap';
import { SafeImage } from '../components/SafeImage';

export function FoundationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [org, setOrg] = useState<Organization | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    api
      .get<{ foundation: Organization }>(`/foundations/${id}`)
      .then((res) => setOrg(res.data.foundation))
      .catch((err) => setError(extractErrorMessage(err, 'Foundation not found.')))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <main className="max-w-[1000px] mx-auto px-5 sm:px-8 py-14">
        <div className="h-72 rounded-2xl bg-white border border-[#D9E6DF] animate-pulse" />
      </main>
    );
  }

  if (error || !org) {
    return (
      <main className="max-w-[1000px] mx-auto px-5 sm:px-8 py-16 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold text-[#18352D]">
          {error || 'Foundation not found'}
        </h1>
        <Link
          to="/foundations"
          className="inline-flex items-center gap-2 text-sm font-medium text-[#16865E] hover:underline"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Verified Directory
        </Link>
      </main>
    );
  }

  return (
    <main className="max-w-[1060px] mx-auto px-5 sm:px-8 py-10 sm:py-14 space-y-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Link
          to="/foundations"
          className="inline-flex items-center gap-2 text-sm font-medium text-[#455F56] hover:text-[#18352D]"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Verified Directory
        </Link>
        <Link
          to={`/help?org=${org.id}`}
          className="px-5 py-2.5 text-sm font-semibold text-white bg-[#16865E] hover:bg-[#12704E] rounded-lg transition-colors whitespace-nowrap"
        >
          Submit Referral to This Foundation
        </Link>
      </div>

      <section className="bg-white border border-[#D9E6DF] rounded-2xl overflow-hidden">
        <div className="h-64 sm:h-80 bg-[#EAF3EE]">
          <SafeImage
            src={org.coverImageUrl}
            alt={org.name}
            className="w-full h-full object-cover"
            fallbackTitle={org.name}
          />
        </div>
        <div className="p-6 sm:p-8">
          <div className="flex items-center gap-2 text-xs font-medium text-[#16865E] mb-2">
            <ShieldCheck className="w-4 h-4" />
            <span>
              {org.isSample
                ? 'Sample Demonstration Profile — Verification Workflow Preview'
                : 'Verified Organization'}
            </span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#18352D]">
            {org.name}
          </h1>
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-[#526B62]">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-[#16865E]" />
              {org.city}, {org.state}
            </span>
            {org.registrationNumber && (
              <span className="font-mono text-xs">Reg: {org.registrationNumber}</span>
            )}
          </div>

          <p className="mt-5 text-base text-[#455F56] leading-relaxed">{org.about}</p>

          <div className="mt-6 pt-6 border-t border-[#EAF2ED] grid grid-cols-1 md:grid-cols-3 gap-6 text-sm">
            <div>
              <div className="text-xs text-[#526B62] mb-1">Services Offered</div>
              <div className="text-[#18352D] font-medium leading-relaxed">
                {org.services.map((s) => CATEGORY_LABELS[s]).join(' · ')}
              </div>
            </div>
            <div>
              <div className="text-xs text-[#526B62] mb-1">Listed Availability</div>
              <div className="font-mono text-[#18352D] font-medium tabular-nums">
                {org.totalAvailableBeds ?? 0} of {org.totalCapacity ?? 0} beds listed
              </div>
              <div className="text-xs text-[#526B62] mt-1">
                {org.isSample
                  ? 'Sample figures only — confirm actual intake before referring.'
                  : 'Availability is confirmed by the coordinator during review.'}
              </div>
            </div>
            <div className="space-y-1.5">
              <div className="text-xs text-[#526B62] mb-1">Contact Details</div>
              <div className="flex items-center gap-2 text-[#18352D]">
                <Phone className="w-3.5 h-3.5 text-[#16865E]" />
                <span>{org.contactPhone}</span>
              </div>
              <div className="flex items-center gap-2 text-[#18352D]">
                <Mail className="w-3.5 h-3.5 text-[#16865E]" />
                <span className="truncate">{org.contactEmail}</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Shelter Locations */}
      <section className="space-y-4">
        <h2 className="font-display text-xl font-bold text-[#18352D]">
          Shelter Locations & Availability
        </h2>
        <FoundationMap foundations={[org]} heightClass="h-[320px]" />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
          {(org.shelters || []).map((sh) => (
            <div key={sh.id} className="bg-white border border-[#D9E6DF] rounded-xl p-5 space-y-2">
              <div className="font-display text-base font-semibold text-[#18352D]">{sh.name}</div>
              <div className="text-xs text-[#526B62]">{sh.address}</div>
              <div className="pt-2 border-t border-[#EAF2ED] flex flex-wrap gap-x-5 gap-y-1 text-xs text-[#18352D] tabular-nums">
                <span>Total capacity: {sh.totalCapacity}</span>
                <span className="text-[#16865E] font-medium">
                  Available beds: {sh.availability.availableBeds}
                </span>
                <span>Family units: {sh.availability.familyUnitsAvailable}</span>
                <span>Accessible: {sh.availability.accessibleBedsAvailable}</span>
              </div>
              {sh.accessibilityNotes && (
                <p className="text-xs text-[#455F56] pt-1">{sh.accessibilityNotes}</p>
              )}
            </div>
          ))}
        </div>
      </section>

      <div className="flex items-center justify-between text-xs text-[#526B62] border-t border-[#D9E6DF] pt-5">
        <span>Noticed outdated availability or an inaccurate listing?</span>
        <Link to={`/report-issue?org=${org.id}`} className="text-[#16865E] font-medium hover:underline">
          Report an issue with this listing
        </Link>
      </div>
    </main>
  );
}
