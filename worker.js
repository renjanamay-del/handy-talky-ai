
export default {
  async fetch(request, env) {
    const headers = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "POST, OPTIONS, GET",
      "Access-Control-Allow-Headers": "Content-Type"
    };

    const reply = (data, status = 200) =>
      new Response(JSON.stringify(data), {
        status,
        headers: {
          ...headers,
          "Content-Type": "application/json"
        }
      });

    if (request.method === "OPTIONS") {
      return new Response(null, { headers });
    }

    const url = new URL(request.url);

    if (url.pathname === "/health") {
      return reply({ ok: true, service: "Handy Talky AI" });
    }

    if (url.pathname !== "/chat" || request.method !== "POST") {
      return reply({ error: "Alamat tidak ditemukan" }, 404);
    }

    if (!env.OPENAI_API_KEY) {
      return reply({ error: "API Key belum dipasang" }, 500);
    }

    try {
      const body = await request.json();
      const message = String(body.message || "").trim();

      if (!message) {
        return reply({ error: "Pesan kosong" }, 400);
      }

      const result = await fetch(
        "https://api.openai.com/v1/responses",
        {
          method: "POST",
          headers: {
            "Authorization": "Bearer " + env.OPENAI_API_KEY,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            model: "gpt-4.1-mini",
            instructions: "Kamu adalah Handy Talky AI. Jawab dalam bahasa Indonesia dengan ramah, singkat dan alami seperti percakapan radio.",
            input: message,
            max_output_tokens: 400
          })
        }
      );

      const data = await result.json();

      if (!result.ok) {
        return reply({
          error: data.error?.message || "OpenAI bermasalah"
        }, result.status);
      }

      let answer = "";

      for (const item of data.output || []) {
        if (item.type === "message") {
          for (const part of item.content || []) {
            if (part.type === "output_text") {
              answer += part.text;
            }
          }
        }
      }

      return reply({ answer: answer || "Maaf, belum ada jawaban." });

    } catch (error) {
      return reply({ error: "Kesalahan server" }, 500);
    }
  }
};
