/**
 * Industry revenue data for SMB opportunity analysis.
 * Values are rough US averages — used to estimate lost revenue for
 * businesses with poor or missing online presence.
 */

export interface IndustryData {
  /** Display name */
  name: string;
  /** Estimated average monthly revenue (USD) */
  avgMonthlyRevenue: number;
  /** Average ticket/transaction size (USD) */
  avgTicketSize: number;
  /** Estimated annual growth rate (0-1) */
  growthRate: number;
  /** Seasonality factor: 0 = steady, 1 = highly seasonal */
  seasonality: number;
  /** Typical monthly lead volume (online + offline) */
  avgMonthlyLeads: number;
  /** Rough % of leads that come from online channels */
  onlineLeadPct: number;
  /** Keywords for fuzzy matching industry names */
  keywords: string[];
}

const INDUSTRIES: Record<string, IndustryData> = {
  plumbing: {
    name: "Plumbing",
    avgMonthlyRevenue: 45000,
    avgTicketSize: 500,
    growthRate: 0.04,
    seasonality: 0.5,
    avgMonthlyLeads: 45,
    onlineLeadPct: 0.55,
    keywords: ["plumbing", "plumber", "pipe", "drain"],
  },
  hvac: {
    name: "HVAC",
    avgMonthlyRevenue: 55000,
    avgTicketSize: 650,
    growthRate: 0.05,
    seasonality: 0.7,
    avgMonthlyLeads: 50,
    onlineLeadPct: 0.55,
    keywords: ["hvac", "heating", "cooling", "air conditioning", "furnace", "ventilation"],
  },
  electrical: {
    name: "Electrical",
    avgMonthlyRevenue: 42000,
    avgTicketSize: 450,
    growthRate: 0.04,
    seasonality: 0.3,
    avgMonthlyLeads: 40,
    onlineLeadPct: 0.50,
    keywords: ["electric", "electrical", "electrician", "wiring", "lighting"],
  },
  roofing: {
    name: "Roofing",
    avgMonthlyRevenue: 60000,
    avgTicketSize: 8000,
    growthRate: 0.03,
    seasonality: 0.6,
    avgMonthlyLeads: 35,
    onlineLeadPct: 0.50,
    keywords: ["roof", "roofing", "gutter", "shingle"],
  },
  landscaping: {
    name: "Landscaping",
    avgMonthlyRevenue: 25000,
    avgTicketSize: 300,
    growthRate: 0.05,
    seasonality: 0.8,
    avgMonthlyLeads: 40,
    onlineLeadPct: 0.45,
    keywords: ["landscap", "lawn", "garden", "irrigation", "hardscape", "tree"],
  },
  dentistry: {
    name: "Dentistry",
    avgMonthlyRevenue: 70000,
    avgTicketSize: 350,
    growthRate: 0.03,
    seasonality: 0.1,
    avgMonthlyLeads: 60,
    onlineLeadPct: 0.65,
    keywords: ["dentist", "dental", "orthodont", "oral", "teeth", "cosmetic dentist"],
  },
  chiropractic: {
    name: "Chiropractic",
    avgMonthlyRevenue: 30000,
    avgTicketSize: 120,
    growthRate: 0.04,
    seasonality: 0.2,
    avgMonthlyLeads: 35,
    onlineLeadPct: 0.55,
    keywords: ["chiropractor", "chiropractic", "spine", "adjustment"],
  },
  veterinary: {
    name: "Veterinary",
    avgMonthlyRevenue: 55000,
    avgTicketSize: 200,
    growthRate: 0.06,
    seasonality: 0.2,
    avgMonthlyLeads: 65,
    onlineLeadPct: 0.60,
    keywords: ["vet", "veterinar", "animal", "pet clinic", "pet hospital"],
  },
  legal: {
    name: "Legal",
    avgMonthlyRevenue: 90000,
    avgTicketSize: 2500,
    growthRate: 0.02,
    seasonality: 0.15,
    avgMonthlyLeads: 40,
    onlineLeadPct: 0.60,
    keywords: ["law", "legal", "attorney", "lawyer", "firm", "litigation"],
  },
  accounting: {
    name: "Accounting",
    avgMonthlyRevenue: 50000,
    avgTicketSize: 800,
    growthRate: 0.03,
    seasonality: 0.5,
    avgMonthlyLeads: 25,
    onlineLeadPct: 0.45,
    keywords: ["account", "accounting", "cpa", "tax", "bookkeeping", "audit"],
  },
  restaurant: {
    name: "Restaurant",
    avgMonthlyRevenue: 65000,
    avgTicketSize: 45,
    growthRate: 0.04,
    seasonality: 0.3,
    avgMonthlyLeads: 0,
    onlineLeadPct: 0.50,
    keywords: ["restaurant", "diner", "bistro", "cafe", "grill", "pizzeria", "eatery", "steakhouse"],
  },
  coffee: {
    name: "Coffee Shop",
    avgMonthlyRevenue: 20000,
    avgTicketSize: 8,
    growthRate: 0.05,
    seasonality: 0.35,
    avgMonthlyLeads: 0,
    onlineLeadPct: 0.40,
    keywords: ["coffee", "cafe", "roaster", "barista", "espresso", "latte"],
  },
  gym: {
    name: "Gym / Fitness",
    avgMonthlyRevenue: 35000,
    avgTicketSize: 50,
    growthRate: 0.06,
    seasonality: 0.4,
    avgMonthlyLeads: 55,
    onlineLeadPct: 0.55,
    keywords: ["gym", "fitness", "crossfit", "yoga", "pilates", "workout", "personal training", "hiit"],
  },
  salon: {
    name: "Salon / Beauty",
    avgMonthlyRevenue: 18000,
    avgTicketSize: 75,
    growthRate: 0.04,
    seasonality: 0.3,
    avgMonthlyLeads: 30,
    onlineLeadPct: 0.45,
    keywords: ["salon", "beauty", "hair", "barber", "nail", "spa", "skin", "wax"],
  },
  auto_repair: {
    name: "Auto Repair",
    avgMonthlyRevenue: 40000,
    avgTicketSize: 600,
    growthRate: 0.03,
    seasonality: 0.25,
    avgMonthlyLeads: 50,
    onlineLeadPct: 0.50,
    keywords: ["auto", "mechanic", "repair shop", "tire", "collision", "transmission", "brake", "oil change"],
  },
  cleaning: {
    name: "Cleaning Services",
    avgMonthlyRevenue: 22000,
    avgTicketSize: 200,
    growthRate: 0.06,
    seasonality: 0.35,
    avgMonthlyLeads: 40,
    onlineLeadPct: 0.50,
    keywords: ["clean", "maid", "janitor", "housekeeping", "carpet clean"],
  },
  pest_control: {
    name: "Pest Control",
    avgMonthlyRevenue: 35000,
    avgTicketSize: 300,
    growthRate: 0.04,
    seasonality: 0.7,
    avgMonthlyLeads: 45,
    onlineLeadPct: 0.55,
    keywords: ["pest", "exterminat", "termite", "rodent", "bug"],
  },
  moving: {
    name: "Moving Company",
    avgMonthlyRevenue: 38000,
    avgTicketSize: 1200,
    growthRate: 0.04,
    seasonality: 0.6,
    avgMonthlyLeads: 35,
    onlineLeadPct: 0.55,
    keywords: ["mov", "relocation", "storage", "hauling"],
  },
  photography: {
    name: "Photography",
    avgMonthlyRevenue: 12000,
    avgTicketSize: 500,
    growthRate: 0.03,
    seasonality: 0.5,
    avgMonthlyLeads: 20,
    onlineLeadPct: 0.65,
    keywords: ["photograph", "photo", "wedding photo", "portrait", "studio photo"],
  },
  real_estate: {
    name: "Real Estate",
    avgMonthlyRevenue: 75000,
    avgTicketSize: 6000,
    growthRate: 0.03,
    seasonality: 0.5,
    avgMonthlyLeads: 40,
    onlineLeadPct: 0.70,
    keywords: ["real estate", "realty", "realtor", "broker", "home", "property"],
  },
  childcare: {
    name: "Childcare",
    avgMonthlyRevenue: 30000,
    avgTicketSize: 800,
    growthRate: 0.04,
    seasonality: 0.15,
    avgMonthlyLeads: 30,
    onlineLeadPct: 0.50,
    keywords: ["daycare", "childcare", "preschool", "nursery", "montessori", "babysit"],
  },
  construction: {
    name: "Construction",
    avgMonthlyRevenue: 120000,
    avgTicketSize: 15000,
    growthRate: 0.04,
    seasonality: 0.5,
    avgMonthlyLeads: 25,
    onlineLeadPct: 0.40,
    keywords: ["construction", "contractor", "builder", "renovation", "remodel", "general contract"],
  },
  dry_cleaning: {
    name: "Dry Cleaning",
    avgMonthlyRevenue: 15000,
    avgTicketSize: 25,
    growthRate: 0.01,
    seasonality: 0.2,
    avgMonthlyLeads: 20,
    onlineLeadPct: 0.30,
    keywords: ["dry clean", "laundry", "alteration", "tailor", "wash and fold"],
  },
  florist: {
    name: "Florist",
    avgMonthlyRevenue: 14000,
    avgTicketSize: 65,
    growthRate: 0.03,
    seasonality: 0.7,
    avgMonthlyLeads: 30,
    onlineLeadPct: 0.50,
    keywords: ["florist", "flower", "bouquet", "arrangement", "rose"],
  },
  insurance: {
    name: "Insurance",
    avgMonthlyRevenue: 60000,
    avgTicketSize: 500,
    growthRate: 0.03,
    seasonality: 0.2,
    avgMonthlyLeads: 35,
    onlineLeadPct: 0.55,
    keywords: ["insurance", "insure", "coverage", "agent"],
  },
  it_services: {
    name: "IT Services",
    avgMonthlyRevenue: 55000,
    avgTicketSize: 500,
    growthRate: 0.07,
    seasonality: 0.2,
    avgMonthlyLeads: 30,
    onlineLeadPct: 0.60,
    keywords: ["it", "tech", "managed service", "computer", "network", "cyber"],
  },
  pet_grooming: {
    name: "Pet Grooming",
    avgMonthlyRevenue: 12000,
    avgTicketSize: 65,
    growthRate: 0.05,
    seasonality: 0.25,
    avgMonthlyLeads: 35,
    onlineLeadPct: 0.45,
    keywords: ["pet groom", "dog groom", "cat groom", "pet spa"],
  },
  spa_wellness: {
    name: "Spa & Wellness",
    avgMonthlyRevenue: 28000,
    avgTicketSize: 120,
    growthRate: 0.05,
    seasonality: 0.3,
    avgMonthlyLeads: 40,
    onlineLeadPct: 0.50,
    keywords: ["spa", "wellness", "massage", "facial", "sauna"],
  },
  bakery: {
    name: "Bakery",
    avgMonthlyRevenue: 20000,
    avgTicketSize: 30,
    growthRate: 0.04,
    seasonality: 0.3,
    avgMonthlyLeads: 0,
    onlineLeadPct: 0.40,
    keywords: ["bakery", "baker", "pastry", "cake", "bread", "donut"],
  },
};

/**
 * Match a lead's industry string (or description) to the best-known industry.
 * Returns the matched IndustryData or a generic fallback.
 */
export function matchIndustry(leadIndustry?: string, description?: string): IndustryData {
  if (!leadIndustry && !description) return defaultIndustry();

  const searchText = `${leadIndustry ?? ""} ${description ?? ""}`.toLowerCase();

  // Exact / near-exact match first
  const normalizedIndustry = leadIndustry?.toLowerCase().trim().replace(/[^a-z0-9& ]/g, "");
  if (normalizedIndustry) {
    // Direct key match
    if (INDUSTRIES[normalizedIndustry]) return INDUSTRIES[normalizedIndustry];

    // Name match
    for (const entry of Object.values(INDUSTRIES)) {
      if (entry.name.toLowerCase() === normalizedIndustry) return entry;
    }
  }

  // Keyword matching
  let bestMatch: IndustryData | null = null;
  let bestScore = 0;

  for (const entry of Object.values(INDUSTRIES)) {
    let score = 0;
    for (const kw of entry.keywords) {
      if (searchText.includes(kw)) score += kw.length; // longer match = better
    }
    if (score > bestScore) {
      bestScore = score;
      bestMatch = entry;
    }
  }

  return bestMatch ?? defaultIndustry();
}

function defaultIndustry(): IndustryData {
  return {
    name: "General Service",
    avgMonthlyRevenue: 25000,
    avgTicketSize: 300,
    growthRate: 0.03,
    seasonality: 0.3,
    avgMonthlyLeads: 30,
    onlineLeadPct: 0.45,
    keywords: [],
  };
}

/**
 * Lookup industry by exact key.
 */
export function getIndustry(key: string): IndustryData | undefined {
  return INDUSTRIES[key];
}

/**
 * Get all industry keys.
 */
export function getIndustryKeys(): string[] {
  return Object.keys(INDUSTRIES);
}

export { INDUSTRIES };
