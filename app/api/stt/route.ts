/**
 * Speech to text with Deepgram. POST raw audio (webm, mp4, wav…) → { transcript }.
 * The API key stays on the server.
 */

const MAX_BYTES = 25 * 1024 * 1024;

export async function POST(request: Request) {
  const key = process.env.DEEPGRAM_API_KEY;
  if (!key) return Response.json({ error: "DEEPGRAM_API_KEY is not set" }, { status: 500 });

  const audio = await request.arrayBuffer();
  if (audio.byteLength === 0) return Response.json({ error: "No audio received" }, { status: 400 });
  if (audio.byteLength > MAX_BYTES) return Response.json({ error: "Audio is over 25 MB" }, { status: 413 });

  const params = new URLSearchParams({ model: "nova-3", smart_format: "true", punctuate: "true" });
  const upstream = await fetch(`https://api.deepgram.com/v1/listen?${params}`, {
    method: "POST",
    headers: {
      Authorization: `Token ${key}`,
      "Content-Type": request.headers.get("content-type") || "audio/webm",
    },
    body: audio,
  });

  if (!upstream.ok) {
    let message = `${upstream.status} ${upstream.statusText}`;
    try {
      const data = (await upstream.json()) as { err_msg?: string };
      if (data.err_msg) message = data.err_msg;
    } catch {
      /* keep status text */
    }
    return Response.json({ error: `Deepgram: ${message}` }, { status: 502 });
  }

  const data = (await upstream.json()) as {
    results?: { channels?: { alternatives?: { transcript?: string; confidence?: number }[] }[] };
  };
  const best = data.results?.channels?.[0]?.alternatives?.[0];
  return Response.json({ transcript: best?.transcript ?? "", confidence: best?.confidence ?? 0 });
}
