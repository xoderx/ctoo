const placeholderKPIs = [
  { label: "Leads Discovered", value: "—", change: "—" },
  { label: "Website Previews", value: "—", change: "—" },
  { label: "Deals Closed", value: "—", change: "—" },
  { label: "MRR", value: "—", change: "—" },
];

export default function DashboardPage() {
  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Dashboard</h1>

      {/* KPI cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {placeholderKPIs.map((kpi) => (
          <div
            key={kpi.label}
            className="bg-white rounded-lg border border-gray-200 p-5"
          >
            <p className="text-sm font-medium text-gray-500">{kpi.label}</p>
            <p className="mt-2 text-3xl font-bold text-gray-900">{kpi.value}</p>
            <p className="mt-1 text-sm text-gray-400">{kpi.change}</p>
          </div>
        ))}
      </div>

      {/* Empty state for charts */}
      <div className="bg-white rounded-lg border border-gray-200 p-12 text-center text-gray-400">
        <p className="text-lg font-medium">No data available yet</p>
        <p className="mt-1 text-sm">
          KPIs and charts will appear here once the lead discovery engine is
          running.
        </p>
      </div>
    </div>
  );
}
