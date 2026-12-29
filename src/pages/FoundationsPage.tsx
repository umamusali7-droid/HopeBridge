import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { MapPin, Search, ShieldCheck } from 'lucide-react';
import { api, extractErrorMessage } from '../services/api';
import {
  ASSISTANCE_CATEGORIES,
  CATEGORY_LABELS,
  INDIAN_STATES,
  type AssistanceCategory,
  type Organization,
} from '../types';
import { FoundationMap } from '../components/FoundationMap';
import { SafeImage } from '../components/SafeImage';

export function FoundationsPage() {
  const navigate = useNavigate();
  const [foundations, setFoundations] = useState<Organization[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [query, setQuery] = useState('');
  const [city, setCity] = useState('');
  const [stateFilter, setStateFilter] = useState('');
  const [category, setCategory] = useState<AssistanceCategory | ''>('');
  const [availableOnly, setAvailableOnly] = useState(false);
  const [viewMode, setViewMode] = useState<'split' | 'map'>('split');

  const fetchFoundations = async () => {
    setLoading(true);
    setError('');
    try {
      const params: Record<string, string> = {};
      if (query.trim()) params.q = query.trim();
      if (city.trim()) params.city = city.trim();
      if (stateFilter) params.state = stateFilter;
      if (category) params.category = category;
      if (availableOnly) params.availableOnly = 'true';

      const res = await api.get<{ foundations: Organization[] }>('/foundations', { params });
      setFoundations(res.data.foundations);
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFoundations();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stateFilter, category, availableOnly]);

  const clearFilters = () => {
    setQuery('');
    setCity('');
    setStateFilter('');
    setCategory('');
    setAvailableOnly(false);
    setTimeout(() => {
      api.get<{ foundations: Organization[] }>('/foundations').then((res) => {
        setFoundations(res.data.foundations);
      });
    }, 0);
  };

  return (
    <main className="max-w-[1200px] mx-auto px-5 sm:px-8 py-10 sm:py-14">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
        <div>
          <div className="text-sm font-medium text-[#16865E] mb-1">Verified Directory</div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#18352D]">
            Find Verified Foundations
          </h1>
          <p className="mt-2 text-sm sm:text-base text-[#455F56] max-w-2xl">
            Only approved organizations appear here. Listings below are clearly labelled sample profiles created for demonstration and do not represent real-world bed availability.
          </p>
        </div>

        <div className="inline-flex items-center p-1 bg-[#EAF3EE] border border-[#D9E6DF] rounded-lg shrink-0 self-start">
          <button
            type="button"
            onClick={() => setViewMode('split')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              viewMode === 'split' ? 'bg-white text-[#18352D] shadow-xs' : 'text-[#526B62]'
            }`}
          >
            Directory & Map
          </button>
          <button
            type="button"
            onClick={() => setViewMode('map')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              viewMode === 'map' ? 'bg-white text-[#18352D] shadow-xs' : 'text-[#526B62]'
            }`}
          >
            Map View
          </button>
        </div>
      </div>

      {/* Filter Toolbar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          fetchFoundations();
        }}
        className="bg-white border border-[#D9E6DF] rounded-xl p-4 sm:p-5 mb-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3"
      >
        <div className="lg:col-span-3 relative">
          <Search className="w-4 h-4 text-[#526B62] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Organization name..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-[#C6DBD1] bg-[#F5FAF7] focus:bg-white"
          />
        </div>
        <div className="lg:col-span-2">
          <input
            type="text"
            placeholder="City (e.g. Hyderabad)"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            className="w-full px-3 py-2 text-sm rounded-lg border border-[#C6DBD1] bg-[#F5FAF7] focus:bg-white"
          />
        </div>
        <div className="lg:col-span-2">
          <select
            value={stateFilter}
            onChange={(e) => setStateFilter(e.target.value)}
            className="w-full px-3 py-2 text-sm rounded-lg border border-[#C6DBD1] bg-[#F5FAF7] focus:bg-white"
          >
            <option value="">All States</option>
            {INDIAN_STATES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>
        <div className="lg:col-span-3">
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as AssistanceCategory | '')}
            className="w-full px-3 py-2 text-sm rounded-lg border border-[#C6DBD1] bg-[#F5FAF7] focus:bg-white"
          >
            <option value="">All Support Types</option>
            {ASSISTANCE_CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
        </div>
        <div className="lg:col-span-2 flex gap-2">
          <button
            type="submit"
            className="flex-1 px-4 py-2 text-sm font-semibold text-white bg-[#16865E] hover:bg-[#12704E] rounded-lg transition-colors whitespace-nowrap"
          >
            Search
          </button>
        </div>

        <div className="sm:col-span-2 lg:col-span-12 pt-2 border-t border-[#EAF2ED] flex flex-wrap items-center justify-between gap-3 text-xs text-[#455F56]">
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={availableOnly}
              onChange={(e) => setAvailableOnly(e.target.checked)}
              className="accent-[#16865E] w-4 h-4 rounded"
            />
            <span>Show organizations with listed demonstration beds only</span>
          </label>
          <div className="flex items-center gap-4">
            <span className="tabular-nums">
              {foundations.length} verified listing{foundations.length === 1 ? '' : 's'}
            </span>
            <button
              type="button"
              onClick={clearFilters}
              className="text-[#16865E] font-medium hover:underline"
            >
              Reset filters
            </button>
          </div>
        </div>
      </form>

      {error && (
        <div className="mb-6 text-sm text-[#9F2D2D] bg-[#FDF2F2] border border-[#F5C6C6] rounded-xl px-4 py-3">
          {error}
        </div>
      )}

      {/* Map View */}
      <div className="mb-8">
        <FoundationMap
          foundations={foundations}
          onSelectFoundation={(id) => navigate(`/foundations/${id}`)}
          heightClass={viewMode === 'map' ? 'h-[560px]' : 'h-[360px]'}
        />
        <p className="mt-2 text-xs text-[#526B62]">
          Map displays approximate shelter vicinity pins via OpenStreetMap. Vulnerable individuals’ locations are never placed on public maps.
        </p>
      </div>

      {/* Results List */}
      {viewMode === 'split' && (
        <>
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="h-56 rounded-xl bg-white border border-[#D9E6DF] animate-pulse" />
              ))}
            </div>
          ) : foundations.length === 0 ? (
            <div className="bg-white border border-[#D9E6DF] rounded-xl p-10 text-center space-y-3">
              <MapPin className="w-8 h-8 text-[#526B62] mx-auto" />
              <div className="font-display text-lg font-semibold text-[#18352D]">
                No verified foundations match your current filters
              </div>
              <p className="text-sm text-[#526B62]">
                Try broadening your state or assistance type filter to view available organizations.
              </p>
              <button
                type="button"
                onClick={clearFilters}
                className="mt-2 px-4 py-2 text-sm font-medium text-white bg-[#16865E] hover:bg-[#12704E] rounded-lg"
              >
                Show All Verified Listings
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {foundations.map((org) => (
                <article
                  key={org.id}
                  className="bg-white border border-[#D9E6DF] rounded-xl overflow-hidden flex flex-col hover:border-[#16865E] transition-colors"
                >
                  <div className="h-44 overflow-hidden bg-[#EAF3EE]">
                    <SafeImage
                      src={org.coverImageUrl}
                      alt={org.name}
                      className="w-full h-full object-cover"
                      fallbackTitle={org.name}
                    />
                  </div>
                  <div className="p-5 flex-1 flex flex-col">
                    <div className="flex items-center gap-2 text-xs text-[#16865E] font-medium mb-1">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span>{org.isSample ? 'Verified · Sample Demonstration Listing' : 'Verified Organization'}</span>
                    </div>
                    <h2 className="font-display text-lg font-semibold text-[#18352D]">
                      {org.name}
                    </h2>
                    <div className="mt-1 text-xs text-[#526B62]">
                      {org.address}
                    </div>
                    <p className="mt-3 text-sm text-[#455F56] leading-relaxed flex-1">
                      {org.description}
                    </p>
                    <div className="mt-4 pt-3 border-t border-[#EAF2ED] text-xs text-[#526B62]">
                      Services: {org.services.map((s) => CATEGORY_LABELS[s]).join(' · ')}
                    </div>
                    <div className="mt-3 flex items-center justify-between gap-4">
                      <div className="text-xs text-[#18352D] font-medium tabular-nums">
                        {org.totalAvailableBeds ?? 0} / {org.totalCapacity ?? 0} sample beds listed
                      </div>
                      <Link
                        to={`/foundations/${org.id}`}
                        className="px-4 py-2 text-xs font-semibold text-white bg-[#16865E] hover:bg-[#12704E] rounded-lg transition-colors whitespace-nowrap"
                      >
                        View Details
                      </Link>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </>
      )}
    </main>
  );
}
