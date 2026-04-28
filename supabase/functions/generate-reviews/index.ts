import { corsHeaders } from "@supabase/supabase-js/cors";

interface RequestBody {
  businessName: string;
  businessCategory: string;
  starRating: number;
}

const fallbackReviews = (name: string, rating: number): string[] => {
  if (rating >= 4) {
    return [
      `Absolutely fantastic experience at ${name}! The team was professional, friendly, and went above and beyond. Highly recommend to anyone looking for top-quality service.`,
      `${name} exceeded my expectations in every way. Great atmosphere, attention to detail, and the staff genuinely care. Will definitely be coming back.`,
      `Hands down one of the best places I've visited recently. ${name} delivers excellent quality and the experience felt personal and welcoming throughout.`,
      `Five stars all the way! From start to finish, ${name} was a pleasure. Clean, organised, and the results were exactly what I was hoping for.`,
    ];
  }
  if (rating === 3) {
    return [
      `Decent experience at ${name}. The basics were covered well and staff were polite, though there's room for improvement in a few areas.`,
      `${name} was okay overall. Service was reasonable and the place was clean. Nothing stood out as exceptional but nothing was bad either.`,
      `An average visit to ${name}. Got what I needed without any major issues. Would consider returning if I'm in the area.`,
      `Mixed feelings about ${name}. Some things were great, others felt a bit rushed. Solid for a quick visit.`,
    ];
  }
  return [
    `My visit to ${name} didn't quite meet expectations. Hoping the team can address some of the service issues for future customers.`,
    `${name} has potential but my experience was disappointing. Communication and timing could really be improved.`,
    `Not the best experience at ${name} this time. The staff were polite but the overall service felt below standard.`,
    `I wanted to love ${name} but came away underwhelmed. A few small changes could make a big difference.`,
  ];
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const { businessName, businessCategory, starRating }: RequestBody = await req.json();

    if (!businessName || !businessCategory || !starRating) {
      return new Response(JSON.stringify({ error: "Missing required fields" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY missing");

    const sentiment =
      starRating >= 4 ? "highly positive and enthusiastic"
      : starRating === 3 ? "balanced, mostly positive but mentioning room for improvement"
      : "constructive and disappointed but polite";

    const systemPrompt = `You generate authentic-sounding Google reviews for local businesses. Reviews must sound like a real customer wrote them — natural, varied in length and tone, never marketing-speak. Avoid clichés like "10/10" or excessive emojis. British English spelling.`;

    const userPrompt = `Generate 4 distinct ${sentiment} Google reviews for "${businessName}" (category: ${businessCategory}). Star rating given: ${starRating}/5.

Each review should:
- Be 2-4 sentences
- Vary in voice and focus (one might mention staff, another atmosphere, another value, etc.)
- Feel like a real different person wrote each one
- Match the ${starRating}-star sentiment

Return via the provided tool.`;

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
        tools: [
          {
            type: "function",
            function: {
              name: "submit_reviews",
              description: "Return exactly 4 review options",
              parameters: {
                type: "object",
                properties: {
                  reviews: {
                    type: "array",
                    items: { type: "string" },
                    minItems: 4,
                    maxItems: 4,
                  },
                },
                required: ["reviews"],
                additionalProperties: false,
              },
            },
          },
        ],
        tool_choice: { type: "function", function: { name: "submit_reviews" } },
      }),
    });

    if (response.status === 429) {
      return new Response(JSON.stringify({ reviews: fallbackReviews(businessName, starRating), fallback: true, reason: "rate_limit" }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (response.status === 402) {
      return new Response(JSON.stringify({ reviews: fallbackReviews(businessName, starRating), fallback: true, reason: "credits" }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (!response.ok) {
      const t = await response.text();
      console.error("AI gateway error", response.status, t);
      return new Response(JSON.stringify({ reviews: fallbackReviews(businessName, starRating), fallback: true }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const data = await response.json();
    const toolCall = data.choices?.[0]?.message?.tool_calls?.[0];
    let reviews: string[] = [];
    try {
      reviews = JSON.parse(toolCall?.function?.arguments || "{}").reviews || [];
    } catch (e) {
      console.error("parse error", e);
    }

    if (reviews.length !== 4) {
      reviews = fallbackReviews(businessName, starRating);
    }

    return new Response(JSON.stringify({ reviews, fallback: false }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("generate-reviews error", e);
    const msg = e instanceof Error ? e.message : "Unknown";
    return new Response(JSON.stringify({ error: msg }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
