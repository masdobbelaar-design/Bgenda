// Haalt een iCal-agenda op namens Bgenda, zodat de browser hem mag lezen (lost de CORS-blokkade op).
// Draait als gratis Vercel-functie op jouw eigen site: /api/ics?url=...
export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');

  const raw = String(req.query.url || '').trim().replace(/^webcal:\/\//i, 'https://');
  let target;
  try { target = new URL(raw); } catch { return res.status(400).send('Dit is geen geldige link.'); }
  if (!/^https?:$/.test(target.protocol)) return res.status(400).send('Alleen links met https://, http:// of webcal:// werken.');
  const host = target.hostname;
  if (host === 'localhost' || host.endsWith('.internal') || /^(127\.|10\.|0\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.)/.test(host)) {
    return res.status(400).send('Deze link is niet toegestaan.');
  }

  try {
    const r = await fetch(target, {
      headers: { 'User-Agent': 'Bgenda/1.0', Accept: 'text/calendar, */*' },
      redirect: 'follow',
      signal: AbortSignal.timeout(15000)
    });
    if (!r.ok) return res.status(502).send('De agenda-server gaf fout ' + r.status + '. Controleer of de link nog geldig is.');
    const text = await r.text();
    if (text.length > 4000000) return res.status(413).send('Deze agenda is te groot.');
    if (!/BEGIN:VCALENDAR/i.test(text)) return res.status(422).send('Deze link geeft geen agenda terug. Kopieer de iCal-link opnieuw.');
    res.setHeader('Content-Type', 'text/calendar; charset=utf-8');
    return res.status(200).send(text);
  } catch (e) {
    return res.status(504).send('De agenda-server reageerde niet. Probeer het later opnieuw.');
  }
}
