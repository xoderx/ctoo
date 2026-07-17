export default function LeadsPage() {
  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Leads</h1>
        <button
          disabled
          className="rounded-md bg-indigo-600 px-4 py-2 text-sm font-semibold text-white opacity-50 cursor-not-allowed"
        >
          Discover Leads
        </button>
      </div>

      {/* Placeholder table */}
      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200 bg-gray-50">
          <div className="grid grid-cols-5 gap-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">
            <span>Business</span>
            <span>Source</span>
            <span>Location</span>
            <span>Status</span>
            <span>Discovered</span>
          </div>
        </div>
        <div className="px-6 py-16 text-center text-gray-400">
          <svg
            className="mx-auto h-12 w-12 text-gray-300 mb-4"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={1.5}
              d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4"
            />
          </svg>
          <p className="text-lg font-medium">No leads discovered yet</p>
          <p className="mt-1 text-sm text-gray-400">
            The lead discovery engine will populate this table automatically
            once configured.
          </p>
        </div>
      </div>
    </div>
  );
}
