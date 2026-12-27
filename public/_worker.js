/** Sends videos in parts. iPhones need that, and Cloudflare Pages only sends whole files. _routes.json limits this to /video/*.mp4. */
export default {
  async fetch(request, env) {
    const whole = await env.ASSETS.fetch(new Request(request.url, { method: request.method }));
    const headers = new Headers(whole.headers);
    headers.set('accept-ranges', 'bytes');
    const part = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get('range') ?? '');
    if (!whole.ok || request.method !== 'GET' || !part || (!part[1] && !part[2])) return new Response(whole.body, { status: whole.status, headers });
    const file = await whole.arrayBuffer(), size = file.byteLength;
    const start = part[1] ? +part[1] : Math.max(0, size - +part[2]);
    const end = part[1] && part[2] ? Math.min(+part[2], size - 1) : size - 1;
    if (start >= size || start > end) return new Response(null, { status: 416, headers: { 'content-range': `bytes */${size}` } });
    headers.set('content-range', `bytes ${start}-${end}/${size}`);
    headers.set('content-length', end - start + 1);
    return new Response(file.slice(start, end + 1), { status: 206, headers });
  },
};
