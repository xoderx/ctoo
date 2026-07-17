export default function HomePage() {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center">
      <h1 className="text-4xl font-bold tracking-tight text-gray-900 sm:text-5xl">
        Acquire
      </h1>
      <p className="mt-4 text-lg text-gray-500 max-w-2xl">
        Autonomous Business Acquisition Platform. Find businesses with weak or
        missing websites, auto-generate previews, orchestrate multi-channel
        outreach, and close deals — all from one platform.
      </p>
      <div className="mt-10 flex gap-4">
        <a
          href="/dashboard"
          className="rounded-md bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 transition-colors"
        >
          View Dashboard
        </a>
        <a
          href="/leads"
          className="rounded-md bg-white px-5 py-3 text-sm font-semibold text-gray-900 shadow-sm ring-1 ring-inset ring-gray-300 hover:bg-gray-50 transition-colors"
        >
          Browse Leads
        </a>
      </div>
    </div>
  );
}
