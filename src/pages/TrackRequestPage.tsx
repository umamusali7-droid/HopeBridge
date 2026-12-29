import { useEffect, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search } from 'lucide-react';
import { api, extractErrorMessage } from '../services/api';
import {
  CATEGORY_LABELS,
  getStatusBadgeClasses,
  type PublicTrackedRequest,
} from '../types';

export function TrackRequestPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialCode = searchParams.get('code') || '';
  const [code, setCode] = useState(initialCode);
  const [result, setResult] = useState<PublicTrackedRequest | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const lookup = async (targetCode: string) => {
    const clean = targetCode.trim().toUpperCase();
    if (!clean) return;
    setLoading(true);
    setError('');
    setResult(null);
    try {
      const res = await api.get<{ tracked: PublicTrackedRequest }>(`/requests/track/${encodeURIComponent(clean)}`);
      setResult(res.data.tracked);
    } catch (err) {
      setError(extractErrorMessage(err, 'No referral found matching that Request ID.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialCode) {
      lookup(initialCode);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setSearchParams(code.trim() ? { code: code.trim().toUpperCase() } : {});
    lookup(code);
  };

  return (
    <main className="max-w-[780px] mx-auto px-5 sm:px-8 py-12 sm:py-16">
      <div className="mb-8">
        <div className="text-sm font-medium text-[#16865E] mb-1">Transparent Tracking</div>
        <h1 className="font-display text-3xl font-bold tracking-tight text-[#18352D]">
          Track a Referral Status
        </h1>
        <p className="mt-2 text-sm sm:text-base text-[#455F56]">
          Enter your Request ID (for example, <span className="font-mono text-[#18352D]">HB-1001</span>) to view milestone updates. For privacy, personal names, contact details, and exact street locations are never shown on public tracking.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3 mb-8">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#526B62] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="Enter Request ID (e.g. HB-1001)"
            className="w-full pl-10 pr-4 py-2.5 text-sm font-mono uppercase rounded-lg border border-[#C6DBD1] bg-white"
            required
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="px-6 py-2.5 text-sm font-semibold text-white bg-[#16865E] hover:bg-[#12704E] rounded-lg transition-colors disabled:opacity-60 whitespace-nowrap"
        >
          {loading ? 'Checking…' : 'Track Request'}
        </button>
      </form>

      {error && (
        <div className="text-sm text-[#9F2D2D] bg-[#FDF2F2] border border-[#F5C6C6] rounded-xl px-4 py-3 mb-6">
          {error}
        </div>
      )}

      {result && (
        <section className="bg-white border border-[#D9E6DF] rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-[#EAF2ED]">
            <div>
              <div className="font-mono text-xs text-[#526B62] mb-1">Request ID</div>
              <div className="font-mono text-2xl font-semibold text-[#18352D]">
                {result.requestCode}
              </div>
            </div>
            <div className="text-left sm:text-right">
              <div className="text-xs text-[#526B62] mb-1">Current Status</div>
              <div className={`text-base ${getStatusBadgeClasses(result.status)}`}>
                {result.status}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
            <div>
              <div className="text-xs text-[#526B62]">Approximate Area</div>
              <div className="text-[#18352D] font-medium mt-0.5">
                {result.city}, {result.state}
              </div>
            </div>
            <div>
              <div className="text-xs text-[#526B62]">Assistance Category</div>
              <div className="text-[#18352D] font-medium mt-0.5">
                {CATEGORY_LABELS[result.assistanceCategory]}
              </div>
            </div>
            <div>
              <div className="text-xs text-[#526B62]">Matched Foundation</div>
              <div className="text-[#18352D] font-medium mt-0.5">
                {result.matchedOrganizationName || 'Pending match'}
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-[#EAF2ED]">
            <h2 className="font-display text-sm font-semibold text-[#18352D] mb-4">
              Status Timeline
            </h2>
            <ol className="space-y-4">
              {result.history.map((h) => (
                <li key={h.id} className="pb-4 border-b border-[#F0F5F2] last:border-b-0 last:pb-0">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <span className={`text-sm ${getStatusBadgeClasses(h.status)}`}>{h.status}</span>
                    <span className="font-mono text-xs text-[#526B62] tabular-nums">
                      {new Date(h.createdAt).toLocaleString()}
                    </span>
                  </div>
                  {h.note && <p className="mt-1 text-sm text-[#455F56]">{h.note}</p>}
                </li>
              ))}
            </ol>
          </div>
        </section>
      )}
    </main>
  );
}
