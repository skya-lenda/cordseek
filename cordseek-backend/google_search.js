const https = require('https');

function googleSearch(query) {
  return new Promise((resolve, reject) => {
    // Google Search via a more permissive endpoint or simpler scraping
    const searchUrl = `https://www.google.com/search?q=${encodeURIComponent(query)}&gbv=1&lr=lang_pt`;
    
    const options = {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
        'Accept-Language': 'pt-BR,pt;q=0.9,en-US;q=0.8,en;q=0.7',
      },
      timeout: 10000,
    };

    const req = https.get(searchUrl, options, (res) => {
      if (res.statusCode !== 200) return reject(new Error(`Google Status: ${res.statusCode}`));
      
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          const results = [];
          // Regex para o Google (versão básica gbv=1)
          const blocks = data.split('<div class="g">');
          for (let i = 1; i < blocks.length; i++) {
            const block = blocks[i];
            const urlMatch = block.match(/href="\/url\?q=([^&]+)/);
            const titleMatch = block.match(/<h3[^>]*>([\s\S]*?)<\/h3>/);
            const snippetMatch = block.match(/<div class="VwiC3b[^>]*>([\s\S]*?)<\/div>/) || block.match(/<span class="st">([\s\S]*?)<\/span>/);
            
            if (urlMatch && titleMatch) {
              const url = decodeURIComponent(urlMatch[1]);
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

module.exports = googleSearch;
