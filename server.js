// API anahtarı telefonda değil, burada durur.
const http = require('http');
const KEY = process.env.ANTHROPIC_API_KEY;

http.createServer((req, res) => {
  const yanit = (kod, veri) => {
    res.writeHead(kod, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(veri));
  };
  if (req.method !== 'POST' || req.url !== '/sohbet') return yanit(404, { hata: 'Bulunamadı' });

  let govde = '';
  req.setEncoding('utf8');
  req.on('data', (p) => { govde += p; if (govde.length > 100000) req.destroy(); });
  req.on('end', async () => {
    try {
      const { mesajlar } = JSON.parse(govde);
      const r = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: { 'x-api-key': KEY, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
        body: JSON.stringify({
          model: 'claude-haiku-5-5',
          max_tokens: 1024,
          system: 'Adın Nova. Samimi, kısa ve net Türkçe cevap ver.',
          messages: mesajlar,
        }),
      });
      const veri = await r.json();
      if (!r.ok) return yanit(502, { hata: veri.error?.message || 'Model hatası' });
      yanit(200, { cevap: veri.content.filter((b) => b.type === 'text').map((b) => b.text).join('') });
    } catch (e) {
      yanit(500, { hata: e.message });
    }
  });
}).listen(3000, () => console.log('Sunucu hazır: port 3000'));
