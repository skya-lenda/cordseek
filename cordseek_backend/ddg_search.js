const https = require('https');

function ddgSearch(query) {
  return new Promise((resolve, reject) => {
    // DuckDuckGo HTML search
    const searchUrl = `https://html.duckduckgo.com/html/?q=${encodeURIComponent(query)}`;
    
    const options = {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8',
        'Accept-Language': 'pt-BR,pt;q=0.9,en-US;q=0.8,en;q=0.7',
      },
      timeout: 10000,
    };

    const req = https.get(searchUrl, options, (res) => {
      if (res.statusCode !== 200) {
        return reject(new Error(`DDG Status: ${res.statusCode}`));
      }

      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          const results = [];
          // Regex mais robusto para capturar os blocos de resultados
          const resultBlocks = data.split('class="result ');
          
          for (let i = 1; i < resultBlocks.length; i++) {
            const block = resultBlocks[i];
            
            const urlMatch = block.match(/href="([^"]+)"/);
            const titleMatch = block.match(/class="result__a"[^>]*>([\s\S]*?)<\/a>/);
            const snippetMatch = block.match(/class="result__snippet"[^>]*>([\s\S]*?)<\/a>/);
            
            if (urlMatch && titleMatch) {
              let url = urlMatch[1];
              if (url.includes('uddg=')) {
                url = decodeURIComponent(url.split('uddg=')[1].split('&')[0]);
              }
              
              results.push({
                title: titleMatch[1].replace(/<[^>]*>?/gm, '').trim(),
                url: url,
                snippet: snippetMatch ? snippetMatch[1].replace(/<[^>]*>?/gm, '').trim() : '',
                source: url.replace(/^https?:\/\//, '').split('/')[0]
              });
            }
          }
          resolve(results);
        } catch (e) {
          reject(e);
        }
      });
    });

    req.on('error', reject);
    req.on('timeout', () => {
      req.destroy();
      reject(new Error('Timeout'));
    });
  });
}

module.exports = ddgSearch;
