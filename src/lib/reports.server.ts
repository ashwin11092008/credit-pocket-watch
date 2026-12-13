import { GatewayError, PaymentRequiredError, RateLimitError } from "@lovable.dev/ai-gateway";
import { createClient } from "@supabase/supabase-js";

import type { Database } from "@/integrations/supabase/types";

import { analyzeEmergency } from "./analysis.server";
import {
  parseAnalysis,
  toCategory,
  toInputType,
  toStatus,
  toUrgency,
  type InputType,
  type Report,
  type Resource,
  type Status,
} from "./domain";

type ReportRow = Database["public"]["Tables"]["emergency_reports"]["Row"];

// Read-only client for data every visitor may see (RLS allows anon SELECT on support_resources).
function publicClient() {
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
  return createClient<Database>(process.env["SUPABASE_URL"]!, key, {
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => {
        const h = new Headers(init?.headers);
        if (key.startsWith("sb_") && h.get("Authorization") === `Bearer ${key}`) h.delete("Authorization");
        h.set("apikey", key);
        return fetch(input, { ...init, headers: h });
      },
    },
  });
}

function toReport(row: ReportRow): Report {
  return {
    id: row.id,
    createdAt: row.created_at,
    description: row.description,
    location: row.location,
    inputType: toInputType(row.input_type),
    language: row.language,
    hasImage: row.has_image,
    category: toCategory(row.category),
    urgency: toUrgency(row.urgency),
    status: toStatus(row.status),
    analysis: parseAnalysis(row.analysis),
    isSample: row.is_sample,
  };
}

export async function fetchReports(): Promise<Report[]> {
  // Reports can hold personal details, so browsers have no direct table access; only this server code reads them.
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin
    .from("emergency_reports")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(500);
  if (error) throw new Error(`Could not load reports: ${error.message}`);
  return data.map(toReport);
}

export async function fetchResources(): Promise<Resource[]> {
  const { data, error } = await publicClient()
    .from("support_resources")
    .select("*")
    .order("sort_order", { ascending: true });
  if (error) throw new Error(`Could not load resources: ${error.message}`);
  return data.map((r) => ({
    id: r.id,
    name: r.name,
    nameHi: r.name_hi,
    serviceType: r.service_type,
    phone: r.phone,
    area: r.area,
    description: r.description,
    descriptionHi: r.description_hi,
    categories: r.categories,
    available24x7: r.available_24x7,
    verified: r.verified,
  }));
}

export type SubmitInput = {
  description: string;
  location: string;
  inputType: InputType;
  language: "en" | "hi";
  imageDataUrl?: string | undefined;
};
export type SubmitResult = { ok: true; id: string } | { ok: false; reason: "credits" | "busy" | "failed" };

export async function createReport(input: SubmitInput): Promise<SubmitResult> {
  let result: Awaited<ReturnType<typeof analyzeEmergency>>;
  try {
    result = await analyzeEmergency(input);
  } catch (error) {
    if (error instanceof GatewayError) {
      console.error("AI analysis failed", error.code, error.httpStatus, error.ids);
      if (error instanceof PaymentRequiredError) return { ok: false, reason: "credits" };
      if (error instanceof RateLimitError) return { ok: false, reason: "busy" };
    } else {
      console.error("AI analysis failed", error);
    }
    return { ok: false, reason: "failed" };
  }

  // The app has no sign-in (demo mode), so browsers cannot write to the table; only this server code can.
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin
    .from("emergency_reports")
    .insert({
      description: input.description,
      location: input.location,
      input_type: input.inputType,
      language: input.language,
      has_image: input.imageDataUrl !== undefined,
      category: result.category,
      urgency: result.urgency,
      analysis: result.analysis,
    })
    .select("id")
    .single();
  if (error) throw new Error(`Could not save report: ${error.message}`);
  return { ok: true, id: data.id };
}

export async function setReportStatus(id: string, status: Status): Promise<{ ok: true }> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { error } = await supabaseAdmin.from("emergency_reports").update({ status }).eq("id", id);
  if (error) throw new Error(`Could not update report: ${error.message}`);
  return { ok: true };
}
