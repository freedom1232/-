// Same-origin bridge for the Zhipu chat completions endpoint.
// The visitor's own API key travels in the Authorization header from their
// browser to this Worker and on to the official Zhipu endpoint. The Worker
// stores no key, logs no headers and only exposes the one inference route the
// browser app uses. All other requests are served by the static assets binding.

const ZHIPU_CHAT_COMPLETIONS = 'https://open.bigmodel.cn/api/paas/v4/chat/completions';
const MAX_BODY_CHARS = 1_500_000;

function json(status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname.startsWith('/zhipu-api/')) {
      if (url.pathname !== '/zhipu-api/chat/completions') {
        return json(404, { error: { message: 'Only POST /zhipu-api/chat/completions is bridged.' } });
      }
      if (request.method === 'OPTIONS') {
        return new Response(null, { status: 204, headers: { Allow: 'POST, OPTIONS', 'Cache-Control': 'no-store' } });
      }
      if (request.method !== 'POST') {
        return json(405, { error: { message: 'Only POST /zhipu-api/chat/completions is bridged.' } });
      }
      const origin = request.headers.get('Origin');
      if (origin && origin !== url.origin) {
        return json(403, { error: { message: 'This bridge only accepts same-origin requests.' } });
      }
      const authorization = request.headers.get('Authorization');
      if (!authorization) {
        return json(401, { error: { message: 'A visitor-supplied Zhipu API key is required.' } });
      }
      let body;
      try {
        body = await request.text();
      } catch {
        return json(400, { error: { message: 'Could not read the request body.' } });
      }
      if (body.length > MAX_BODY_CHARS) {
        return json(413, { error: { message: 'The request body is too large for this prototype bridge.' } });
      }
      try {
        const upstream = await fetch(ZHIPU_CHAT_COMPLETIONS, {
          method: 'POST',
          headers: {
            'Content-Type': request.headers.get('Content-Type') || 'application/json',
            Authorization: authorization,
            Accept: 'application/json',
          },
          body,
        });
        return new Response(upstream.body, {
          status: upstream.status,
          headers: {
            'Content-Type': upstream.headers.get('Content-Type') || 'application/json; charset=utf-8',
            'Cache-Control': 'no-store',
          },
        });
      } catch {
        return json(502, { error: { message: 'The Zhipu endpoint could not be reached from this bridge.' } });
      }
    }
    return env.ASSETS.fetch(request);
  },
};
