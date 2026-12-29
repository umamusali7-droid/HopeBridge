import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { ShieldCheck, Upload } from 'lucide-react';
import { DashboardLayout } from '../components/DashboardLayout';
import { api, extractErrorMessage } from '../services/api';
import {
  ASSISTANCE_CATEGORIES,
  CATEGORY_LABELS,
  INDIAN_STATES,
  getStatusBadgeClasses,
  type AssistanceCategory,
  type AssistanceRequest,
  type NotificationItem,
  type Organization,
} from '../types';

interface FoundationStats {
  totalRequests: number;
  pendingRequests: number;
  acceptedRequests: number;
  completedReferrals: number;
  availableBeds: number;
}

type TabId = 'overview' | 'profile' | 'shelters' | 'incoming' | 'accepted' | 'completed' | 'notifications';

export function FoundationDashboard() {
  const [tab, setTab] = useState<TabId>('overview');
  const [org, setOrg] = useState<Organization | null>(null);
  const [requests, setRequests] = useState<AssistanceRequest[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [stats, setStats] = useState<FoundationStats>({
    totalRequests: 0,
    pendingRequests: 0,
    acceptedRequests: 0,
    completedReferrals: 0,
    availableBeds: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Document upload
  const [docType, setDocType] = useState('NGO Registration Certificate');
  const [docFile, setDocFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  // Add Shelter form
  const [shName, setShName] = useState('');
  const [shAddress, setShAddress] = useState('');
  const [shCity, setShCity] = useState('');
  const [shState, setShState] = useState('Telangana');
  const [shLat, setShLat] = useState('17.3850');
  const [shLng, setShLng] = useState('78.4867');
  const [shTotal, setShTotal] = useState('20');
  const [shAvail, setShAvail] = useState('5');
  const [shFamily, setShFamily] = useState('0');
  const [shAccess, setShAccess] = useState('1');
  const [shCats, setShCats] = useState<AssistanceCategory[]>(['emergency_shelter']);

  // Referral action state
  const [activeDecisionId, setActiveDecisionId] = useState<string | null>(null);
  const [decisionStatus, setDecisionStatus] = useState<
    'Accepted' | 'Rejected' | 'Additional Information Required' | 'Assistance Arranged' | 'Completed' | 'Alternative Support Suggested'
  >('Accepted');
  const [availabilityConfirmed, setAvailabilityConfirmed] = useState(false);
  const [decisionNote, setDecisionNote] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [dashRes, ntfRes] = await Promise.all([
        api.get<{ organization: Organization; requests: AssistanceRequest[]; stats: FoundationStats }>(
          '/foundation/dashboard'
        ),
        api.get<{ notifications: NotificationItem[] }>('/notifications'),
      ]);
      setOrg(dashRes.data.organization);
      setRequests(dashRes.data.requests);
      setStats(dashRes.data.stats);
      setNotifications(ntfRes.data.notifications);
      setShCity((prev) => prev || dashRes.data.organization.city);
      setShState(dashRes.data.organization.state);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleUploadDoc = async (e: FormEvent) => {
    e.preventDefault();
    if (!docFile) return;
    setUploading(true);
    setError('');
    setNotice('');
    try {
      const formData = new FormData();
      formData.append('document', docFile);
      formData.append('documentType', docType);
      await api.post('/foundation/documents', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setDocFile(null);
      setNotice('Verification document uploaded for administrator review.');
      loadData();
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setUploading(false);
    }
  };

  const handleAddShelter = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');
    try {
      await api.post('/foundation/shelters', {
        name: shName,
        address: shAddress,
        city: shCity,
        state: shState,
        latitude: Number(shLat),
        longitude: Number(shLng),
        supportedCategories: shCats,
        totalCapacity: Number(shTotal),
        availableBeds: Number(shAvail),
        familyUnitsAvailable: Number(shFamily),
        accessibleBedsAvailable: Number(shAccess),
      });
      setShName('');
      setShAddress('');
      setNotice('Shelter location added.');
      loadData();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  const handleUpdateBeds = async (shelterId: string, nextBeds: number) => {
    setError('');
    try {
      await api.patch(`/foundation/shelters/${shelterId}`, { availableBeds: Math.max(0, nextBeds) });
      loadData();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  const handleDecisionSubmit = async (requestId: string) => {
    setError('');
    setNotice('');
    try {
      await api.patch(`/foundation/requests/${requestId}`, {
        status: decisionStatus,
        availabilityConfirmed,
        note: decisionNote || undefined,
      });
      setActiveDecisionId(null);
      setDecisionNote('');
      setAvailabilityConfirmed(false);
      setNotice(`Referral updated to "${decisionStatus}".`);
      loadData();
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  const incoming = requests.filter((r) =>
    ['Submitted', 'Under Review', 'Foundation Matched', 'Additional Information Required'].includes(r.status)
  );
  const accepted = requests.filter((r) => ['Accepted', 'Assistance Arranged'].includes(r.status));
  const completed = requests.filter((r) =>
    ['Completed', 'Rejected', 'Alternative Support Suggested'].includes(r.status)
  );
  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const renderRequestList = (items: AssistanceRequest[], emptyMsg: string) => {
    if (items.length === 0) {
      return (
        <div className="bg-white border border-[#D9E6DF] rounded-xl p-10 text-center text-sm text-[#526B62]">
          {emptyMsg}
        </div>
      );
    }

    return (
      <div className="space-y-4">
        {items.map((r) => (
          <article key={r.id} className="bg-white border border-[#D9E6DF] rounded-xl p-5 sm:p-6 space-y-3">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="font-mono text-xs text-[#526B62]">{r.requestCode}</div>
                <h3 className="font-display text-lg font-semibold text-[#18352D]">
                  {CATEGORY_LABELS[r.assistanceCategory]} · {r.city}, {r.state}
                </h3>
                <div className="text-xs text-[#526B62] mt-0.5">
                  Age group: {r.ageGroup} · Approximate area: {r.approximateLocation}
                </div>
              </div>
              <span className={`text-sm ${getStatusBadgeClasses(r.status)}`}>{r.status}</span>
            </div>

            <p className="text-sm text-[#455F56]">{r.description}</p>
            {r.additionalInfo && (
              <p className="text-xs text-[#455F56] bg-[#F5FAF7] border border-[#D9E6DF] rounded-lg px-3 py-2">
                Follow-up note: {r.additionalInfo}
              </p>
            )}
            <div className="text-xs text-[#526B62]">
              Preferred contact: {r.preferredContactMethod}
              {!r.isAnonymous && r.contactDetails ? ` · ${r.contactDetails}` : ' · Anonymous referral'}
            </div>

            {org?.verificationStatus === 'approved' && (
              <div className="pt-3 border-t border-[#EAF2ED]">
                {activeDecisionId === r.id ? (
                  <div className="space-y-3 bg-[#F5FAF7] p-4 rounded-lg border border-[#D9E6DF]">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <select
                        value={decisionStatus}
                        onChange={(e) => setDecisionStatus(e.target.value as typeof decisionStatus)}
                        className="px-3 py-2 text-sm rounded-lg border border-[#C6DBD1] bg-white"
                      >
                        <option value="Accepted">Accept referral</option>
                        <option value="Additional Information Required">Request additional information</option>
                        <option value="Assistance Arranged">Mark assistance arranged</option>
                        <option value="Completed">Mark completed</option>
                        <option value="Alternative Support Suggested">Suggest alternative support</option>
                        <option value="Rejected">Reject referral</option>
                      </select>
                      {decisionStatus === 'Accepted' && (
                        <label className="flex items-center gap-2 text-xs text-[#18352D] font-medium">
                          <input
                            type="checkbox"
                            checked={availabilityConfirmed}
                            onChange={(e) => setAvailabilityConfirmed(e.target.checked)}
                            className="accent-[#16865E] w-4 h-4 rounded"
                          />
                          <span>Confirm actual shelter availability</span>
                        </label>
                      )}
                    </div>
                    <textarea
                      rows={2}
                      value={decisionNote}
                      onChange={(e) => setDecisionNote(e.target.value)}
                      placeholder="Add coordination note, rejection reason, or alternative guidance…"
                      className="w-full px-3 py-2 text-sm rounded-lg border border-[#C6DBD1] bg-white"
                    />
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => handleDecisionSubmit(r.id)}
                        className="px-4 py-1.5 text-xs font-semibold text-white bg-[#16865E] hover:bg-[#12704E] rounded-lg"
                      >
                        Save Decision
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveDecisionId(null)}
                        className="px-3 py-1.5 text-xs text-[#526B62]"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setActiveDecisionId(r.id);
                      setDecisionStatus(r.status === 'Accepted' ? 'Assistance Arranged' : r.status === 'Assistance Arranged' ? 'Completed' : 'Accepted');
                      setAvailabilityConfirmed(Boolean(r.assignment?.availabilityConfirmed));
                      setDecisionNote('');
                    }}
                    className="text-xs font-semibold text-[#16865E] hover:underline"
                  >
                    Update Referral Status
                  </button>
                )}
              </div>
            )}
          </article>
        ))}
      </div>
    );
  };

  return (
    <DashboardLayout
      roleTitle="Foundation / NGO"
      activeItem={tab}
      onSelectItem={(id) => setTab(id as TabId)}
      items={[
        { id: 'overview', label: 'Dashboard' },
        { id: 'profile', label: 'Organization Profile' },
        { id: 'shelters', label: 'Manage Shelters' },
        { id: 'incoming', label: 'Incoming Requests', badge: incoming.length },
        { id: 'accepted', label: 'Accepted Requests', badge: accepted.length },
        { id: 'completed', label: 'Completed History', badge: completed.length },
        { id: 'notifications', label: 'Notifications', badge: unreadCount },
      ]}
    >
      {error && (
        <div className="mb-5 text-sm text-[#9F2D2D] bg-[#FDF2F2] border border-[#F5C6C6] rounded-xl px-4 py-3">
          {error}
        </div>
      )}
      {notice && (
        <div className="mb-5 text-sm text-[#126245] bg-[#EAF5EF] border border-[#C6DBD1] rounded-xl px-4 py-3">
          {notice}
        </div>
      )}

      {loading ? (
        <div className="text-sm text-[#526B62]">Loading organization dashboard…</div>
      ) : !org ? (
        <div className="text-sm text-[#526B62]">No organization profile found.</div>
      ) : (
        <>
          {org.verificationStatus !== 'approved' && (
            <div className="mb-6 bg-[#FEF9EC] border border-[#F0D99B] rounded-xl p-4 text-sm text-[#7A4E0B]">
              <strong>Verification status: {org.verificationStatus}.</strong> Your organization is hidden from public searches and cannot receive sensitive referrals until an administrator verifies your documents.
              {org.rejectionReason && <div className="mt-1">Reason: {org.rejectionReason}</div>}
            </div>
          )}

          {tab === 'overview' && (
            <div className="space-y-8">
              <div>
                <div className="flex items-center gap-2 text-xs font-medium text-[#16865E] mb-1">
                  <ShieldCheck className="w-4 h-4" />
                  <span>Status: {org.verificationStatus}</span>
                </div>
                <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#18352D]">
                  {org.name}
                </h1>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-5 gap-px bg-[#D9E6DF] border border-[#D9E6DF] rounded-xl overflow-hidden">
                <div className="bg-white p-5">
                  <div className="font-mono text-2xl font-semibold text-[#18352D] tabular-nums">{stats.totalRequests}</div>
                  <div className="text-xs text-[#526B62] mt-1">Total referrals</div>
                </div>
                <div className="bg-white p-5">
                  <div className="font-mono text-2xl font-semibold text-[#2E628D] tabular-nums">{stats.pendingRequests}</div>
                  <div className="text-xs text-[#526B62] mt-1">Pending review</div>
                </div>
                <div className="bg-white p-5">
                  <div className="font-mono text-2xl font-semibold text-[#16865E] tabular-nums">{stats.acceptedRequests}</div>
                  <div className="text-xs text-[#526B62] mt-1">Accepted / Arranged</div>
                </div>
                <div className="bg-white p-5">
                  <div className="font-mono text-2xl font-semibold text-[#18352D] tabular-nums">{stats.completedReferrals}</div>
                  <div className="text-xs text-[#526B62] mt-1">Completed</div>
                </div>
                <div className="bg-white p-5">
                  <div className="font-mono text-2xl font-semibold text-[#16865E] tabular-nums">{stats.availableBeds}</div>
                  <div className="text-xs text-[#526B62] mt-1">Listed available beds</div>
                </div>
              </div>

              <section className="space-y-4">
                <h2 className="font-display text-lg font-semibold text-[#18352D]">Incoming Referrals</h2>
                {renderRequestList(incoming, 'No incoming referrals awaiting review right now.')}
              </section>
            </div>
          )}

          {tab === 'profile' && (
            <div className="space-y-8 max-w-2xl">
              <h1 className="font-display text-2xl font-bold text-[#18352D]">Organization Profile & Verification</h1>

              <div className="bg-white border border-[#D9E6DF] rounded-xl p-6 space-y-3 text-sm">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <div className="text-xs text-[#526B62]">Organization Name</div>
                    <div className="font-medium text-[#18352D] mt-0.5">{org.name}</div>
                  </div>
                  <div>
                    <div className="text-xs text-[#526B62]">Verification Status</div>
                    <div className={`mt-0.5 ${getStatusBadgeClasses(org.verificationStatus)}`}>
                      {org.verificationStatus}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-[#526B62]">Location</div>
                    <div className="text-[#18352D] mt-0.5">{org.city}, {org.state}</div>
                  </div>
                  <div>
                    <div className="text-xs text-[#526B62]">Registration No.</div>
                    <div className="font-mono text-[#18352D] mt-0.5">{org.registrationNumber || 'Not provided'}</div>
                  </div>
                </div>
                <div className="pt-2 border-t border-[#EAF2ED] text-xs text-[#526B62]">
                  Services: {org.services.map((s) => CATEGORY_LABELS[s]).join(' · ')}
                </div>
              </div>

              <form onSubmit={handleUploadDoc} className="bg-white border border-[#D9E6DF] rounded-xl p-6 space-y-4">
                <div className="flex items-center gap-2 font-display text-base font-semibold text-[#18352D]">
                  <Upload className="w-4 h-4 text-[#16865E]" />
                  <span>Submit Verification Document</span>
                </div>
                <p className="text-xs text-[#526B62]">
                  Upload PDF, PNG, or JPG documents (maximum 5 MB). Stored securely for administrator review only.
                </p>
                <select
                  value={docType}
                  onChange={(e) => setDocType(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm rounded-lg border border-[#C6DBD1] bg-[#F5FAF7]"
                >
                  <option value="NGO Registration Certificate">NGO Registration Certificate</option>
                  <option value="Trust / Society Deed">Trust / Society Deed</option>
                  <option value="12A / 80G Certificate">12A / 80G Certificate</option>
                  <option value="Shelter Safety Compliance Declaration">Shelter Safety Compliance Declaration</option>
                </select>
                <input
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg"
                  required
                  onChange={(e) => setDocFile(e.target.files?.[0] || null)}
                  className="block w-full text-sm text-[#455F56]"
                />
                <button
                  type="submit"
                  disabled={uploading || !docFile}
                  className="px-5 py-2 text-sm font-semibold text-white bg-[#16865E] hover:bg-[#12704E] rounded-lg disabled:opacity-60"
                >
                  {uploading ? 'Uploading…' : 'Upload Document'}
                </button>
              </form>

              <div className="bg-white border border-[#D9E6DF] rounded-xl p-6 space-y-3">
                <h2 className="font-display text-base font-semibold text-[#18352D]">Uploaded Documents</h2>
                {(org.documents || []).length === 0 ? (
                  <p className="text-sm text-[#526B62]">No documents uploaded yet.</p>
                ) : (
                  <ul className="divide-y divide-[#EAF2ED] text-sm">
                    {(org.documents || []).map((doc) => (
                      <li key={doc.id} className="py-3 flex items-center justify-between gap-4">
                        <div>
                          <div className="font-medium text-[#18352D]">{doc.documentType}</div>
                          <div className="text-xs text-[#526B62] font-mono">
                            {doc.originalFilename} · {(doc.sizeBytes / 1024).toFixed(0)} KB
                          </div>
                        </div>
                        <span className={`text-xs ${doc.verified ? 'text-[#16865E] font-medium' : 'text-[#8F5A0E]'}`}>
                          {doc.verified ? 'Verified' : 'Pending review'}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}

          {tab === 'shelters' && (
            <div className="space-y-8">
              <h1 className="font-display text-2xl font-bold text-[#18352D]">Manage Shelters & Availability</h1>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {(org.shelters || []).map((sh) => (
                  <div key={sh.id} className="bg-white border border-[#D9E6DF] rounded-xl p-5 space-y-3">
                    <div className="font-display text-base font-semibold text-[#18352D]">{sh.name}</div>
                    <div className="text-xs text-[#526B62]">{sh.address}</div>
                    <div className="pt-3 border-t border-[#EAF2ED] flex items-center justify-between gap-3">
                      <span className="text-sm font-mono tabular-nums text-[#18352D]">
                        {sh.availability.availableBeds} / {sh.totalCapacity} beds available
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleUpdateBeds(sh.id, sh.availability.availableBeds - 1)}
                          className="w-8 h-8 rounded-lg border border-[#C6DBD1] text-sm font-semibold hover:bg-[#F5FAF7]"
                          aria-label="Decrease available beds"
                        >
                          −
                        </button>
                        <button
                          type="button"
                          onClick={() => handleUpdateBeds(sh.id, sh.availability.availableBeds + 1)}
                          className="w-8 h-8 rounded-lg border border-[#C6DBD1] text-sm font-semibold hover:bg-[#F5FAF7]"
                          aria-label="Increase available beds"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <form onSubmit={handleAddShelter} className="bg-white border border-[#D9E6DF] rounded-xl p-6 space-y-4 max-w-2xl">
                <h2 className="font-display text-base font-semibold text-[#18352D]">Add Shelter Location</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <input
                    type="text"
                    required
                    placeholder="Shelter Name"
                    value={shName}
                    onChange={(e) => setShName(e.target.value)}
                    className="px-3.5 py-2 text-sm rounded-lg border border-[#C6DBD1] bg-[#F5FAF7]"
                  />
                  <input
                    type="text"
                    required
                    placeholder="Approximate Address / Locality"
                    value={shAddress}
                    onChange={(e) => setShAddress(e.target.value)}
                    className="px-3.5 py-2 text-sm rounded-lg border border-[#C6DBD1] bg-[#F5FAF7]"
                  />
                  <input
                    type="text"
                    required
                    placeholder="City"
                    value={shCity}
                    onChange={(e) => setShCity(e.target.value)}
                    className="px-3.5 py-2 text-sm rounded-lg border border-[#C6DBD1] bg-[#F5FAF7]"
                  />
                  <select
                    value={shState}
                    onChange={(e) => setShState(e.target.value)}
                    className="px-3.5 py-2 text-sm rounded-lg border border-[#C6DBD1] bg-[#F5FAF7]"
                  >
                    {INDIAN_STATES.map((st) => (
                      <option key={st} value={st}>{st}</option>
                    ))}
                  </select>
                  <input
                    type="number"
                    step="0.0001"
                    required
                    placeholder="Latitude"
                    value={shLat}
                    onChange={(e) => setShLat(e.target.value)}
                    className="px-3.5 py-2 text-sm font-mono rounded-lg border border-[#C6DBD1] bg-[#F5FAF7]"
                  />
                  <input
                    type="number"
                    step="0.0001"
                    required
                    placeholder="Longitude"
                    value={shLng}
                    onChange={(e) => setShLng(e.target.value)}
                    className="px-3.5 py-2 text-sm font-mono rounded-lg border border-[#C6DBD1] bg-[#F5FAF7]"
                  />
                  <input
                    type="number"
                    min="0"
                    required
                    placeholder="Total capacity"
                    value={shTotal}
                    onChange={(e) => setShTotal(e.target.value)}
                    className="px-3.5 py-2 text-sm font-mono rounded-lg border border-[#C6DBD1] bg-[#F5FAF7]"
                  />
                  <input
                    type="number"
                    min="0"
                    required
                    placeholder="Available beds"
                    value={shAvail}
                    onChange={(e) => setShAvail(e.target.value)}
                    className="px-3.5 py-2 text-sm font-mono rounded-lg border border-[#C6DBD1] bg-[#F5FAF7]"
                  />
                  <input
                    type="number"
                    min="0"
                    placeholder="Family units available"
                    value={shFamily}
                    onChange={(e) => setShFamily(e.target.value)}
                    className="px-3.5 py-2 text-sm font-mono rounded-lg border border-[#C6DBD1] bg-[#F5FAF7]"
                  />
                  <input
                    type="number"
                    min="0"
                    placeholder="Accessible beds available"
                    value={shAccess}
                    onChange={(e) => setShAccess(e.target.value)}
                    className="px-3.5 py-2 text-sm font-mono rounded-lg border border-[#C6DBD1] bg-[#F5FAF7]"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm text-[#455F56]">
                  {ASSISTANCE_CATEGORIES.map((c) => (
                    <label key={c.value} className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={shCats.includes(c.value)}
                        onChange={() =>
                          setShCats((prev) =>
                            prev.includes(c.value) ? prev.filter((x) => x !== c.value) : [...prev, c.value]
                          )
                        }
                        className="accent-[#16865E] w-4 h-4 rounded"
                      />
                      <span>{c.label}</span>
                    </label>
                  ))}
                </div>
                <button
                  type="submit"
                  className="px-5 py-2.5 text-sm font-semibold text-white bg-[#16865E] hover:bg-[#12704E] rounded-lg"
                >
                  Add Shelter Location
                </button>
              </form>
            </div>
          )}

          {tab === 'incoming' && (
            <div className="space-y-5">
              <h1 className="font-display text-2xl font-bold text-[#18352D]">Incoming Requests</h1>
              {renderRequestList(incoming, 'No incoming referrals assigned right now.')}
            </div>
          )}
          {tab === 'accepted' && (
            <div className="space-y-5">
              <h1 className="font-display text-2xl font-bold text-[#18352D]">Accepted & Arranged</h1>
              {renderRequestList(accepted, 'No accepted referrals in progress.')}
            </div>
          )}
          {tab === 'completed' && (
            <div className="space-y-5">
              <h1 className="font-display text-2xl font-bold text-[#18352D]">Completed & Closed History</h1>
              {renderRequestList(completed, 'No completed referrals recorded yet.')}
            </div>
          )}
          {tab === 'notifications' && (
            <div className="space-y-5">
              <h1 className="font-display text-2xl font-bold text-[#18352D]">Notifications</h1>
              <div className="bg-white border border-[#D9E6DF] rounded-xl divide-y divide-[#EAF2ED]">
                {notifications.length === 0 ? (
                  <div className="p-8 text-center text-sm text-[#526B62]">No notifications yet.</div>
                ) : (
                  notifications.map((n) => (
                    <div key={n.id} className="p-4 sm:p-5">
                      <div className="flex justify-between gap-3">
                        <span className="text-sm font-semibold text-[#18352D]">{n.title}</span>
                        <span className="font-mono text-xs text-[#526B62]">{new Date(n.createdAt).toLocaleString()}</span>
                      </div>
                      <p className="mt-1 text-sm text-[#455F56]">{n.message}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </>
      )}
    </DashboardLayout>
  );
}
