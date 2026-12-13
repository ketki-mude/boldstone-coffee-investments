import { API_URL, staffToken } from '@/lib/server-api';

/** CSV downloads: streamed from the API with the staff session. */
export async function GET(req: Request, ctx: { params: Promise<{ kind: string }> }) {
  const { kind } = await ctx.params;
  const token = await staffToken();
  if (!API_URL || !token) return new Response('Please sign in.', { status: 401 });
  const search = new URL(req.url).search;
  const res = await fetch(`${API_URL}/admin/export/${encodeURIComponent(kind)}${search}`, {
    headers: { authorization: `Bearer ${token}` },
    cache: 'no-store',
  });
  if (!res.ok) {
    const data = (await res.json().catch(() => ({}))) as { message?: string };
    return new Response(data.message ?? 'Export failed.', { status: res.status });
  }
  return new Response(res.body, {
    headers: {
      'content-type': res.headers.get('content-type') ?? 'text/csv; charset=utf-8',
      'content-disposition': res.headers.get('content-disposition') ?? `attachment; filename="${kind}.csv"`,
      'cache-control': 'no-store',
    },
  });
}
