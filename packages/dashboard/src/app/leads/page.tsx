"use client";

import { useEffect, useState } from "react";
import { getSupabaseClient } from "@acquire/shared";
import { CRMService } from "@acquire/crm";

type DbStatus = "checking" | "connected" | "disconnected";

export default function LeadsPage() {
  const [dbStatus, setDbStatus] = useState<DbStatus>("checking");
  const [leadCount, setLeadCount] = useState<number | null>(null);

  useEffect(() => {
    async function checkConnection() {
      try {
        const client = getSupabaseClient();
        // Try instantiating the CRM service with a placeholder org —
        // we just want to know if the client exists.
        if (!client) {
          setDbStatus("disconnected");
          return;
        }
        // Quick sanity: list leads with limit 0 to validate the connection
        const crm = new CRMService(client, "00000000-0000-0000-0000-000000000000");
        const result = await crm.listLeads({ limit: 0 });
        void result;
        setDbStatus("connected");
        setLeadCount(0);
      } catch {
        setDbStatus("disconnected");
      }
    }
    checkConnection();
  }, []);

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

      {/* Database status banner */}
      {dbStatus === "disconnected" && (
        <div className="mb-6 rounded-lg border border-amber-200 bg-amber-50 p-4">
          <div className="flex items-center gap-3">
            <svg
              className="h-5 w-5 text-amber-500 flex-shrink-0"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 9v2m0 4h.01M12 3l9.66 16.5H2.34L12 3z"
              />
            </svg>
            <div>
              <p className="text-sm font-medium text-amber-800">
                Database not connected
              </p>
              <p className="text-sm text-amber-700 mt-0.5">
                Set <code className="text-xs bg-amber-100 px-1 rounded">SUPABASE_URL</code>{" "}
                and{" "}
                <code className="text-xs bg-amber-100 px-1 rounded">SUPABASE_ANON_KEY</code>{" "}
                environment variables to enable lead storage.
              </p>
            </div>
          </div>
        </div>
      )}

      {dbStatus === "checking" && (
        <div className="mb-6 rounded-lg border border-gray-200 bg-gray-50 p-4">
          <p className="text-sm text-gray-500">Checking database connection…</p>
        </div>
      )}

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
          <p className="text-lg font-medium">
            {dbStatus === "connected"
              ? "No leads discovered yet"
              : "No leads discovered yet"}
          </p>
          <p className="mt-1 text-sm text-gray-400">
            The lead discovery engine will populate this table automatically
            once configured.
          </p>
        </div>
      </div>
    </div>
  );
}
