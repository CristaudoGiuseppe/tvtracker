// The one way client components call our own API: JSON in, JSON out, throws on failure.
export async function send<T = unknown>(
  url: string,
  method: "POST" | "PATCH" | "DELETE",
  body?: unknown,
): Promise<T> {
  const res = await fetch(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`${method} ${url}: ${res.status}`);
  return (await res.json()) as T;
}

/**
 * Keeps a change pending for a moment: the new state can be read, and the second
 * tap of a double tap finds the control still busy instead of the next episode.
 */
export async function hold<T>(request: Promise<T>): Promise<T> {
  const [data] = await Promise.all([request, new Promise((done) => setTimeout(done, 300))]);
  return data;
}
