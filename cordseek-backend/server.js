const http = require('http');
const https = require('https');
const url = require('url');

const PORT = process.env.PORT || 3000;

async function search(query) {
  // Usando uma instância que costuma ser muito estável e permite JSON
  const instance = 'https://searx.space/search'; // Algumas instâncias redirecionam ou bloqueiam, vamos tentar uma direta
  
  // Lista rotativa de instâncias públicas conhecidas por serem amigáveis
  const instances = [
    'https://searx.be',
    'https://searxng.site',
    'https://searx.tiekoetter.com',
    'https://priv.au',
    'https://search.bus-hit.me'
  ];

  for (const baseUrl of instances) {
    try {
      const searchUrl = `${baseUrl}/search?q=${encodeURIComponent(query)}&format=json`;
      console.log(`Tentando: ${searchUrl}`);
      
      const results = await new Promise((resolve, reject) => {
        const req = https.get(searchUrl, {
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
          },
          timeout: 5000
        }, (res) => {
          let data = '';
          res.on('data', chunk => data += chunk);
          res.on('end', () => {
            try {
              const json = JSON.parse(data);
              if (json.results) resolve(json.results);
              else resolve(null);
            } catch (e) { resolve(null); }
          });
        });
        req.on('error', () => resolve(null));
        req.on('timeout', () => { req.destroy(); resolve(null); });
      });

      if (results && results.length > 0) {
        return results.slice(0, 10).map(r => ({
          title: r.title,
          url: r.url,
          snippet: r.content || r.title,
          source: new URL(r.url).hostname
        }));
      }
    } catch (e) {
      console.log(`Erro em ${baseUrl}: ${e.message}`);
    }
  }
  
  // Se tudo falhar, retornar um resultado "mock" para não quebrar o front e avisar o usuário
  return [{
    title: "Erro nas fontes de busca",
    url: "#",
    snippet: "As fontes públicas de busca (SearxNG) estão instáveis no momento. Por favor, tente novamente em alguns instantes ou verifique a configuração das instâncias no backend.",
    source: "Sistema"
  }];
}

const server = http.createServer(async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  const parsed = url.parse(req.url, true);
  if (parsed.pathname === '/search') {
    const query = parsed.query.q;
    const results = await search(query);
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ results, total: results.length }));
    return;
  }

  res.writeHead(200);
  res.end('CordSeek Backend is running');
});

server.listen(PORT, () => console.log(`Servidor na porta ${PORT}`));
