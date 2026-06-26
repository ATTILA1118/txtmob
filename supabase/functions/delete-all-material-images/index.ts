import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const { data: files, error: listError } = await supabase.storage
      .from("material-images")
      .list("swatches", { limit: 1000 });

    if (listError) throw listError;

    if (!files || files.length === 0) {
      return new Response(JSON.stringify({ message: "No files to delete", deleted: 0 }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const filePaths = files.map((f) => `swatches/${f.name}`);

    const { error: deleteError } = await supabase.storage
      .from("material-images")
      .remove(filePaths);

    if (deleteError) throw deleteError;

    return new Response(
      JSON.stringify({ message: "All material images deleted", deleted: filePaths.length }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
