import { aiEnabled, AI_MODEL } from "@/lib/ai/model";
import { ok } from "@/lib/http";
import { supabaseServer } from "@/lib/supabase/server";
import { isDemoMode } from "@/lib/demo-mode";
import { demoCards } from "@/lib/demo-catalog";

export async function GET() {
  if (isDemoMode()) return ok({ mode: "demo", database: { ok: true, source: "local catalog", products: new Set(demoCards().map((c) => c.productId)).size }, ai: { enabled: false } });
  const result: Record<string, unknown> = { ai: aiEnabled() ? { enabled: true, model: AI_MODEL } : { enabled: false } };
  try {
    const sb = await supabaseServer();
    const [stores, products, embedded] = await Promise.all([
      sb.from("stores").select("id", { count: "exact", head: true }),
      sb.from("products").select("id", { count: "exact", head: true }),
      sb.from("products").select("id", { count: "exact", head: true }).not("embedding", "is", null),
    ]);
    const error = stores.error ?? products.error;
    result.database = error ? { ok: false, error: error.message } : { ok: true, stores: stores.count, products: products.count, withEmbeddings: embedded.count };
  } catch (e) {
    result.database = { ok: false, error: (e as Error).message };
  }
  return ok(result);
}
