import type { Lead, LeadFilters, PaginatedResult } from "@acquire/shared";

/**
 * CRMService — lead storage and lifecycle management.
 *
 * Phase 1: skeleton with typed stubs. Real Supabase-backed CRUD comes later.
 */
export class CRMService {
  /**
   * Create a new lead in the database.
   */
  async createLead(data: Omit<Lead, "id" | "created_at" | "updated_at">): Promise<Lead> {
    void data;
    throw new Error("createLead not implemented");
  }

  /**
   * Retrieve a single lead by ID.
   */
  async getLead(id: string): Promise<Lead | null> {
    void id;
    throw new Error("getLead not implemented");
  }

  /**
   * List leads with optional filters and pagination.
   */
  async listLeads(filters: LeadFilters): Promise<PaginatedResult<Lead>> {
    void filters;
    throw new Error("listLeads not implemented");
  }

  /**
   * Update an existing lead.
   */
  async updateLead(id: string, data: Partial<Lead>): Promise<Lead> {
    void id;
    void data;
    throw new Error("updateLead not implemented");
  }

  /**
   * Delete a lead by ID.
   */
  async deleteLead(id: string): Promise<void> {
    void id;
    throw new Error("deleteLead not implemented");
  }
}
