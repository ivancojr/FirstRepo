// Client-side: calls Next.js API proxy (keeps WORKER_API_KEY server-side)
export async function workerFetch<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`/api/proxy?path=${encodeURIComponent(path)}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
  });
  if (!res.ok) throw new Error(`API error: ${res.status}`);
  return res.json() as Promise<T>;
}
