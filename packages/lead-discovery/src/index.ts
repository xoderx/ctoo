import type { DiscoveryResult, Lead } from "@acquire/shared";

/**
 * LeadDiscoveryService — the autonomous customer acquisition engine.
 *
 * Phase 1: skeleton with typed stubs. Real scraping logic comes in later phases.
 */
export class LeadDiscoveryService {
  /**
   * Search Google Maps for businesses matching the query in the given location.
   * Returns businesses that may have weak or missing websites.
   */
  async searchGoogleMaps(
    query: string,
    location: string
  ): Promise<DiscoveryResult> {
    throw new Error(
      `searchGoogleMaps("${query}", "${location}") not implemented`
    );
  }

  /**
   * Search Yelp for businesses matching the query in the given location.
   */
  async searchYelp(
    query: string,
    location: string
  ): Promise<DiscoveryResult> {
    throw new Error(
      `searchYelp("${query}", "${location}") not implemented`
    );
  }

  /**
   * Search the Better Business Bureau (BBB) for businesses in a category/location.
   */
  async searchBBB(
    category: string,
    location: string
  ): Promise<DiscoveryResult> {
    throw new Error(
      `searchBBB("${category}", "${location}") not implemented`
    );
  }

  /**
   * Enrich a lead with additional data from public sources
   * (website analysis, reviews, social profiles, etc.).
   */
  async enrichLead(lead: Lead): Promise<Lead> {
    void lead;
    throw new Error("enrichLead not implemented");
  }
}
