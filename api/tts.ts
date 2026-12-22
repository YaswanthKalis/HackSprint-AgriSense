export default async function handler(req: any, res: any) {
  const rawText = req?.query?.text;
  const rawLang = req?.query?.lang;

  const text = typeof rawText === 'string' ? rawText.trim().slice(0, 200) : '';
  const lang = typeof rawLang === 'string' ? rawLang.trim() : 'en';
  const allowed = ['en', 'ta', 'hi', 'te', 'kn', 'ml'];
  const tl = allowed.includes(lang) ? lang : 'en';

  if (!text) {
    res.status(400).json({ error: 'Missing text parameter.' });
    return;
  }

  try {
    const ttsUrl = `https://translate.google.com/translate_tts?ie=UTF-8&q=${encodeURIComponent(
      text
    )}&tl=${tl}&client=tw-ob`;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);

    const upstream = await fetch(ttsUrl, {
      signal: controller.signal,
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
        Referer: 'https://translate.google.com/',
      },
    });
    clearTimeout(timer);

    if (!upstream.ok) {
      res.status(502).json({ error: 'TTS upstream unavailable.' });
      return;
    }

    const buf = Buffer.from(await upstream.arrayBuffer());
    res.setHeader('Content-Type', 'audio/mpeg');
    res.setHeader('Cache-Control', 'no-store');
    res.status(200).send(buf);
  } catch {
    res.status(502).json({ error: 'TTS fetch failed.' });
  }
}
