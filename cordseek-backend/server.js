const http = require('http');
const https = require('https');
const url = require('url');

const PORT = process.env.PORT || 3000;

const SEARX_INSTANCES = [
  'https://searx.be',
  'https://search.bus-hit.me',
  'https://searxng.site',
  'https://searx.tiekoetter.com',
  'https://search.rhscz.eu',
];

function fetchJson(targetUrl) {
  return new Promise((resolve, reject) => {
    const req = https.get(targetUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; CordSeek/1.0)',
        'Accept': 'application/json',
      },
      timeout: 8000,
    }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try { resolve(JSON.parse(data)); }
        catch(e) { reject(new Error('JSON parse error')); }
      });
    });
    req.on('error', reject);
    req.on('timeout', () => { req.destroy(); reject(new Error('Timeout')); });
  });
}

async function search(query) {
  for (const instance of SEARX_INSTANCES) {
    try {
      const searchUrl = `${instance}/search?q=${encodeURIComponent(query)}&format=json&categories=general&language=pt-BR&safesearch=0`;
      const data = await fetchJson(searchUrl);
      if (data.results && data.results.length > 0) {
        return data.results.map(r => ({
          title: r.title || '',
          url: r.url || '',
          snippet: r.content || r.title || '',
          source: (r.url || '').replace(/^https?:\/\//, '').split('/')[0],
          date: r.publishedDate || null,
          engine: r.engine || null,
        }));
      }
    } catch(e) {
      continue;
    }
  }
  return [];
}

const server = http.createServer(async (req, res) => {
  // CORS — permite qualquer origem (frontend pode estar em qualquer host)
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  const parsed = url.parse(req.url, true);

  // Health check
  if (parsed.pathname === '/') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ status: 'ok', service: 'CordSeek Search' }));
    return;
  }

  // Search endpoint: GET /search?q=termo
  if (parsed.pathname === '/search') {
    const query = (parsed.query.q || '').trim();
    if (!query) {
      res.writeHead(400, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Parâmetro q obrigatório' }));
      return;
    }

    try {
      const results = await search(query);
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ results, total: results.length }));
    } catch(e) {
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: e.message }));
    }
    return;
  }

  res.writeHead(404, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ error: 'Not found' }));
});

server.listen(PORT, () => {
  console.log(`CordSeek backend rodando na porta ${PORT}`);
});
