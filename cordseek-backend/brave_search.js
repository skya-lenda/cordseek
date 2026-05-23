const https = require('https');

function braveSearch(query) {
  return new Promise((resolve, reject) => {
    // Brave Search HTML
    const searchUrl = `https://search.brave.com/search?q=${encodeURIComponent(query)}&source=web`;
    
    const options = {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
      },
      timeout: 10000,
    };

    const req = https.get(searchUrl, options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          const results = [];
          // Extração básica de resultados do Brave
          const regex = /<div class="snippet[^>]*>[\s\S]*?<a href="([^"]+)"[^>]*>[\s\S]*?<span class="t">([\s\S]*?)<\/span>[\s\S]*?<div class="s">([\s\S]*?)<\/div>/g;
          let match;
          while ((match = regex.exec(data)) !== null) {
            results.push({
              title: match[2].replace(/<[^>]*>?/gm, '').trim(),
              url: match[1],
              snippet: match[3].replace(/<[^>]*>?/gm, '').trim(),
              source: match[1].replace(/^https?:\/\//, '').split('/')[0]
            });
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

module.exports = braveSearch;
