import type { Lead, LeadFilters, PaginatedResult } from "@acquire/shared";
import { getSupabaseClient } from "@acquire/shared";
import { CRMService } from "@acquire/crm";
import { getMockLeads, getMockLeadById } from "./mock-data";

let cachedDbAvailable: boolean | null = null;
let mockLeadsCache: Lead[] | null = null;

function isDbAvailable(): boolean {
  if (cachedDbAvailable !== null) return cachedDbAvailable;
  const client = getSupabaseClient();
  cachedDbAvailable = client !== null;
  return cachedDbAvailable;
}

function getMockLeadsSnapshot(): Lead[] {
  if (!mockLeadsCache) mockLeadsCache = getMockLeads();
  return mockLeadsCache;
}

// Allow tests / discovery page to mutate mock data in-memory
export function addMockLead(lead: Lead): void {
  const leads = getMockLeadsSnapshot();
  leads.unshift(lead);
}

export async function listLeads(
  filters: LeadFilters = {}
): Promise<PaginatedResult<Lead>> {
  if (isDbAvailable()) {
    try {
      const client = getSupabaseClient()!;
      const crm = new CRMService(client, "00000000-0000-0000-0000-000000000000");
      return await crm.listLeads(filters);
    } catch {
      // Fall through to mock on error
    }
  }

  // Mock fallback — filter + sort + paginate in memory
  let data = [...getMockLeadsSnapshot()];

  // Filter by status
  if (filters.status) {
    data = data.filter((l) => l.status === filters.status);
  } else {
    // Default exclude archived
    data = data.filter((l) => l.status !== "archived");
  }
  if (filters.industry) {
    const ind = filters.industry.toLowerCase();
    data = data.filter((l) => l.industry?.toLowerCase().includes(ind));
  }
  if (filters.city) {
    const c = filters.city.toLowerCase();
    data = data.filter((l) => l.city?.toLowerCase().includes(c));
  }
  if (filters.state) {
    const s = filters.state.toLowerCase();
    data = data.filter((l) => l.state?.toLowerCase().includes(s));
  }
  if (filters.search) {
    const q = filters.search.toLowerCase();
    data = data.filter((l) => l.business_name.toLowerCase().includes(q));
  }
  if (filters.min_score !== undefined) {
    data = data.filter(
      (l) => (l.overall_priority_score ?? 0) >= filters.min_score!
    );
  }
  if (filters.max_score !== undefined) {
    data = data.filter(
      (l) => (l.overall_priority_score ?? 0) <= filters.max_score!
    );
  }

  // Sort
  const orderBy = filters.order_by ?? "date";
  const orderDir = filters.order_dir ?? "desc";
  data.sort((a, b) => {
    let va: number | string = 0;
    let vb: number | string = 0;
    switch (orderBy) {
      case "score":
        va = a.overall_priority_score ?? 0;
        vb = b.overall_priority_score ?? 0;
        break;
      case "name":
        va = a.business_name;
        vb = b.business_name;
        break;
      case "date":
      default:
        va = a.created_at;
        vb = b.created_at;
        break;
    }
    if (va < vb) return orderDir === "asc" ? -1 : 1;
    if (va > vb) return orderDir === "asc" ? 1 : -1;
    return 0;
  });

  const total = data.length;
  const offset = filters.offset ?? 0;
  const limit = filters.limit ?? 25;
  const page = data.slice(offset, offset + limit);

  return { data: page, total, limit, offset };
}

export async function getLead(id: string): Promise<Lead | null> {
  if (isDbAvailable()) {
    try {
      const client = getSupabaseClient()!;
      const crm = new CRMService(client, "00000000-0000-0000-0000-000000000000");
      return await crm.getLead(id);
    } catch {
      // Fall through to mock
    }
  }

  return getMockLeadById(id) ?? null;
}

export { isDbAvailable };
