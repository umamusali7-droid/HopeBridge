import { useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import { api, extractErrorMessage } from '../services/api';

export function ReportIssuePage() {
  const [searchParams] = useSearchParams();
  const [subject, setSubject] = useState('');
  const [relatedRequestCode, setRelatedRequestCode] = useState(searchParams.get('code') || '');
  const [targetOrganizationId] = useState(searchParams.get('org') || '');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await api.post('/complaints', {
        subject,
        description,
        relatedRequestCode: relatedRequestCode || undefined,
        targetOrganizationId: targetOrganizationId || undefined,
      });
      setSubmitted(true);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="max-w-[680px] mx-auto px-5 sm:px-8 py-12 sm:py-16">
      <div className="mb-8">
        <div className="text-sm font-medium text-[#16865E] mb-1">Safety & Integrity</div>
        <h1 className="font-display text-3xl font-bold tracking-tight text-[#18352D]">
          Report an Issue
        </h1>
        <p className="mt-2 text-sm text-[#455F56]">
          Flag an inaccurate shelter listing, privacy concern, or referral issue so administrators can review it promptly.
        </p>
      </div>

      <div className="bg-white border border-[#D9E6DF] rounded-2xl p-6 sm:p-8">
        {submitted ? (
          <div className="py-8 text-center space-y-3">
            <CheckCircle2 className="w-8 h-8 text-[#16865E] mx-auto" />
            <h2 className="font-display text-lg font-semibold text-[#18352D]">
              Report submitted for review
            </h2>
            <p className="text-sm text-[#455F56]">
              Platform administrators have been notified and will review this issue.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="text-sm text-[#9F2D2D] bg-[#FDF2F2] border border-[#F5C6C6] rounded-lg px-4 py-3">
                {error}
              </div>
            )}
            <div>
              <label htmlFor="issue-subject" className="block text-sm font-medium text-[#18352D] mb-1.5">
                Subject
              </label>
              <input
                id="issue-subject"
                type="text"
                required
                minLength={4}
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Brief summary of the concern"
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#C6DBD1] bg-[#F5FAF7] focus:bg-white"
              />
            </div>
            <div>
              <label htmlFor="issue-code" className="block text-sm font-medium text-[#18352D] mb-1.5">
                Related Request ID (optional)
              </label>
              <input
                id="issue-code"
                type="text"
                value={relatedRequestCode}
                onChange={(e) => setRelatedRequestCode(e.target.value)}
                placeholder="e.g. HB-1001"
                className="w-full px-3.5 py-2.5 text-sm font-mono rounded-lg border border-[#C6DBD1] bg-[#F5FAF7] focus:bg-white"
              />
            </div>
            <div>
              <label htmlFor="issue-desc" className="block text-sm font-medium text-[#18352D] mb-1.5">
                Description
              </label>
              <textarea
                id="issue-desc"
                rows={5}
                required
                minLength={10}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe what happened without sharing unnecessary personal information."
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#C6DBD1] bg-[#F5FAF7] focus:bg-white"
              />
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2.5 text-sm font-semibold text-white bg-[#16865E] hover:bg-[#12704E] rounded-lg transition-colors disabled:opacity-60"
            >
              {submitting ? 'Submitting…' : 'Submit Issue Report'}
            </button>
          </form>
        )}
      </div>
    </main>
  );
}
