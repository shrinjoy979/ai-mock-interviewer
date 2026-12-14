/**
 * Text to speech with ElevenLabs. POST { text } → audio/mpeg stream.
 * The API key stays on the server.
 */

// "George", one of ElevenLabs' default voices. Override with ELEVEN_LABS_VOICE_ID.
const DEFAULT_VOICE = "JBFqnCBsd6RMkjVDRZzb";
const MODEL = "eleven_flash_v2_5";
const MAX_CHARS = 1000;

export async function POST(request: Request) {
  const key = process.env.ELEVEN_LABS_API_KEY;
  if (!key) return Response.json({ error: "ELEVEN_LABS_API_KEY is not set" }, { status: 500 });

  let text: unknown;
  try {
    ({ text } = (await request.json()) as { text?: unknown });
  } catch {
    return Response.json({ error: "Body must be JSON: { text }" }, { status: 400 });
  }
  if (typeof text !== "string" || !text.trim()) return Response.json({ error: "text is required" }, { status: 400 });
  if (text.length > MAX_CHARS) return Response.json({ error: `text is over ${MAX_CHARS} characters` }, { status: 400 });

  const voice = process.env.ELEVEN_LABS_VOICE_ID || DEFAULT_VOICE;
  const upstream = await fetch(
    `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voice)}/stream?output_format=mp3_44100_128`,
    {
      method: "POST",
      headers: { "xi-api-key": key, "Content-Type": "application/json", Accept: "audio/mpeg" },
      body: JSON.stringify({ text, model_id: MODEL }),
    },
  );

  if (!upstream.ok || !upstream.body) {
    return Response.json({ error: `ElevenLabs: ${await upstreamError(upstream)}` }, { status: 502 });
  }

  return new Response(upstream.body, {
    headers: { "Content-Type": "audio/mpeg", "Cache-Control": "no-store" },
  });
}

async function upstreamError(res: Response): Promise<string> {
  try {
    const data = (await res.json()) as { detail?: { message?: string } | string };
    if (typeof data.detail === "string") return data.detail;
    return data.detail?.message ?? `${res.status} ${res.statusText}`;
  } catch {
    return `${res.status} ${res.statusText}`;
  }
}
