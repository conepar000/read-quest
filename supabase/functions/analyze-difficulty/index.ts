import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    // Authentication check
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(
        JSON.stringify({ error: "Unauthorized" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: authHeader } } }
    );

    const token = authHeader.replace("Bearer ", "");
    const { data: claimsData, error: claimsError } = await supabase.auth.getClaims(token);
    if (claimsError || !claimsData?.claims) {
      return new Response(
        JSON.stringify({ error: "Unauthorized" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const { title, author } = await req.json();

    if (!title || !author || typeof title !== "string" || typeof author !== "string") {
      return new Response(
        JSON.stringify({ error: "Title and author are required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const safeTitle = title.slice(0, 300);
    const safeAuthor = author.slice(0, 200);

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          {
            role: "system",
            content: `You are a literary analysis expert. Analyze the reading difficulty of books based on your extensive knowledge of literature, readability research, and critical analysis. Consider factors like: vocabulary complexity, sentence structure, narrative techniques, philosophical depth, page count, historical context requirements, and reader consensus on difficulty. Be precise and evidence-based.`
          },
          {
            role: "user",
            content: `Analyze the reading difficulty of "${safeTitle}" by ${safeAuthor}. Provide a detailed analysis.`
          }
        ],
        tools: [
          {
            type: "function",
            function: {
              name: "analyze_difficulty",
              description: "Return structured difficulty analysis for a book",
              parameters: {
                type: "object",
                properties: {
                  difficulty_score: {
                    type: "number",
                    description: "Overall difficulty on a 1.0-10.0 scale with one decimal place"
                  },
                  lexical_density: {
                    type: "number",
                    description: "Vocabulary complexity as a percentage (0-100)"
                  },
                  syntactic_complexity: {
                    type: "number",
                    description: "Sentence structure complexity as a percentage (0-100)"
                  },
                  abstractness: {
                    type: "number",
                    description: "Degree of abstract/philosophical content as a percentage (0-100)"
                  },
                  page_count: {
                    type: "number",
                    description: "Approximate page count of the standard edition"
                  },
                  analysis: {
                    type: "string",
                    description: "2-3 sentence explanation of why this book has this difficulty rating, mentioning specific literary techniques and reading challenges"
                  },
                  synopsis: {
                    type: "string",
                    description: "A compelling 2-sentence synopsis that mentions the page count and hints at the reading challenge"
                  }
                },
                required: ["difficulty_score", "lexical_density", "syntactic_complexity", "abstractness", "page_count", "analysis", "synopsis"],
                additionalProperties: false
              }
            }
          }
        ],
        tool_choice: { type: "function", function: { name: "analyze_difficulty" } }
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: "Rate limited. Please try again later." }),
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ error: "AI credits exhausted. Please add funds." }),
          { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      const errorText = await response.text();
      console.error("AI gateway error:", response.status, errorText);
      throw new Error(`AI gateway error: ${response.status}`);
    }

    const data = await response.json();
    const toolCall = data.choices?.[0]?.message?.tool_calls?.[0];

    if (!toolCall?.function?.arguments) {
      throw new Error("No structured response from AI");
    }

    const analysis = JSON.parse(toolCall.function.arguments);

    return new Response(
      JSON.stringify({ success: true, data: analysis }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (e) {
    console.error("analyze-difficulty error:", e);
    return new Response(
      JSON.stringify({ error: "An error occurred processing your request" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
