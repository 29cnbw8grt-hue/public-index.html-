
export default async (req) => {
  if (req.method !== "POST") {
    return new Response("Method not allowed", { status: 405 });
  }

  const apiKey = process.env.OPENAI_API_KEY;

  if (!apiKey) {
    return Response.json({
      error: "De AI-sleutel is nog niet ingesteld in Netlify."
    }, { status: 500 });
  }

  try {
    const { wish } = await req.json();

    const categories = [
      "Gezondheid & welzijn",
      "School & werk",
      "Persoonlijke groei",
      "Geld & sparen",
      "Hobby's & vrije tijd",
      "Overig"
    ];

    const properties = Object.fromEntries(
      categories.map(c => [c, {
        type: "array",
        items: { type: "string" }
      }])
    );

    const response = await fetch(
      "https://api.openai.com/v1/responses",
      {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${apiKey}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          model: "gpt-4.1-mini",
          instructions: "Maak concrete Nederlandse doelen van de wensen. Verdeel ze over de juiste categorieën. Geef alleen JSON.",
          input: wish,
          text: {
            format: {
              type: "json_schema",
              name: "doelen",
              strict: true,
              schema: {
                type: "object",
                properties,
                required: categories,
                additionalProperties: false
              }
            }
          }
        })
      }
    );

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.error?.message || "AI-fout");
    }

    const output = result.output
      .flatMap(x => x.content || [])
      .find(x => x.type === "output_text").text;

    return Response.json({ goals: JSON.parse(output) });

  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
};
