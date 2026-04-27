// Lookup book metadata by ISBN (Google Books -> Open Library) + AI difficulty suggestion
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

type BookMeta = {
  isbn: string;
  title: string;
  author: string;
  synopsis: string;
  cover_url: string | null;
  page_count: number | null;
  genre: string;
  source: "google" | "openlibrary";
};

function normalizeIsbn(raw: string): string {
  return (raw || "").replace(/[^0-9Xx]/g, "");
}

async function fetchGoogle(isbn: string): Promise<BookMeta | null> {
  try {
    const r = await fetch(
      `https://www.googleapis.com/books/v1/volumes?q=isbn:${isbn}&maxResults=1`,
    );
    if (!r.ok) return null;
    const data = await r.json();
    const item = data.items?.[0]?.volumeInfo;
    if (!item) return null;
    return {
      isbn,
      title: item.title || "Unknown title",
      author: (item.authors || ["Unknown"]).join(", "),
      synopsis: item.description || "",
      cover_url:
        item.imageLinks?.thumbnail?.replace("http://", "https://") ||
        item.imageLinks?.smallThumbnail?.replace("http://", "https://") ||
        null,
      page_count: typeof item.pageCount === "number" ? item.pageCount : null,
      genre: (item.categories && item.categories[0]) || "General",
      source: "google",
    };
  } catch (e) {
    console.error("Google Books error:", e);
    return null;
  }
}

async function fetchOpenLibrary(isbn: string): Promise<BookMeta | null> {
  try {
    const r = await fetch(
      `https://openlibrary.org/api/books?bibkeys=ISBN:${isbn}&format=json&jscmd=data`,
    );
    if (!r.ok) return null;
    const data = await r.json();
    const item = data[`ISBN:${isbn}`];
    if (!item) return null;
    return {
      isbn,
      title: item.title || "Unknown title",
      author: (item.authors || []).map((a: any) => a.name).join(", ") || "Unknown",
      synopsis: item.notes || item.subtitle || "",
      cover_url: item.cover?.medium || item.cover?.large || item.cover?.small || null,
      page_count: typeof item.number_of_pages === "number" ? item.number_of_pages : null,
      genre: (item.subjects && item.subjects[0]?.name) || "General",
      source: "openlibrary",
    };
  } catch (e) {
    console.error("Open Library error:", e);
    return null;
  }
}

async function suggestDifficulty(meta: BookMeta) {
  const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
  if (!LOVABLE_API_KEY) {
    return {
      difficulty_score: 5,
      lexical_density: 0.5,
      syntactic_complexity: 0.5,
      abstractness: 0.5,
      reasoning: "AI unavailable; default mid-range score.",
    };
  }

  const prompt = `Estimate reading difficulty for this book.
Title: ${meta.title}
Author: ${meta.author}
Genre: ${meta.genre}
Pages: ${meta.page_count ?? "unknown"}
Synopsis: ${meta.synopsis?.slice(0, 1500) || "(none)"}

Return scores on 0.0-1.0 except difficulty_score which is 1.0-10.0.`;

  try {
    const resp = await fetch(
      "https://ai.gateway.lovable.dev/v1/chat/completions",
      {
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
              content:
                "You are a literary analyst. Rate book difficulty for adult readers. Be honest: light fiction = 2-4, mainstream literary = 5-6, academic/dense classics = 7-8, philosophy/theory = 8-10.",
            },
            { role: "user", content: prompt },
          ],
          tools: [
            {
              type: "function",
              function: {
                name: "rate_book",
                description: "Return numeric difficulty rating",
                parameters: {
                  type: "object",
                  properties: {
                    difficulty_score: {
                      type: "number",
                      description: "Overall difficulty 1.0-10.0",
                    },
                    lexical_density: { type: "number" },
                    syntactic_complexity: { type: "number" },
                    abstractness: { type: "number" },
                    reasoning: { type: "string" },
                  },
                  required: [
                    "difficulty_score",
                    "lexical_density",
                    "syntactic_complexity",
                    "abstractness",
                    "reasoning",
                  ],
                  additionalProperties: false,
                },
              },
            },
          ],
          tool_choice: { type: "function", function: { name: "rate_book" } },
        }),
      },
    );

    if (!resp.ok) {
      const t = await resp.text();
      console.error("AI gateway error", resp.status, t);
      return {
        difficulty_score: 5,
        lexical_density: 0.5,
        syntactic_complexity: 0.5,
        abstractness: 0.5,
        reasoning: "AI rating failed; default mid-range.",
      };
    }

    const data = await resp.json();
    const args =
      data.choices?.[0]?.message?.tool_calls?.[0]?.function?.arguments;
    if (!args) throw new Error("no tool args");
    const parsed = JSON.parse(args);
    return {
      difficulty_score: Math.min(10, Math.max(1, Number(parsed.difficulty_score) || 5)),
      lexical_density: Math.min(1, Math.max(0, Number(parsed.lexical_density) || 0.5)),
      syntactic_complexity: Math.min(1, Math.max(0, Number(parsed.syntactic_complexity) || 0.5)),
      abstractness: Math.min(1, Math.max(0, Number(parsed.abstractness) || 0.5)),
      reasoning: String(parsed.reasoning || ""),
    };
  } catch (e) {
    console.error("AI parse error", e);
    return {
      difficulty_score: 5,
      lexical_density: 0.5,
      syntactic_complexity: 0.5,
      abstractness: 0.5,
      reasoning: "AI rating failed; default mid-range.",
    };
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const { isbn: rawIsbn } = await req.json();
    const isbn = normalizeIsbn(rawIsbn);
    if (!isbn || (isbn.length !== 10 && isbn.length !== 13)) {
      return new Response(JSON.stringify({ error: "Invalid ISBN" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    let meta = await fetchGoogle(isbn);
    if (!meta) meta = await fetchOpenLibrary(isbn);
    if (!meta) {
      return new Response(
        JSON.stringify({ error: "Book not found in catalogs", isbn }),
        {
          status: 404,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );
    }

    const ai = await suggestDifficulty(meta);

    return new Response(
      JSON.stringify({ meta, ai }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (e) {
    console.error("lookup-book error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      },
    );
  }
});
