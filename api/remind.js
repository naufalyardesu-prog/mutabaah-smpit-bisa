// Kirim notifikasi ke santri.
//  - Pengingat malam (default): "Sudahkah kamu melengkapi mutaba'ah hari ini?" → hanya yang belum lengkap.
//    Dijalankan Vercel Cron (vercel.json), atau manual: /api/remind?key=PUSH_SECRET  (tambah &all=1 untuk kirim ke semua, buat tes)
//  - Waktu sholat: /api/remind?type=sholat&p=dzuhur → dipanggil pemicu Google Apps Script tepat di waktu sholat
//    (kunci dikirim lewat header X-Push-Key). Tes manual: /api/remind?type=sholat&p=ashar&key=PUSH_SECRET
const webpush = require('web-push');
const PL = { subuh: 'Subuh', dzuhur: 'Dzuhur', ashar: 'Ashar', maghrib: 'Maghrib', isya: 'Isya' };

async function callGas(fn, args) {
  const r = await fetch(process.env.APPS_SCRIPT_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ fn, args }),
    redirect: 'follow'
  });
  if (!r.ok) throw new Error('Apps Script error ' + r.status);
  return r.json();
}

function payloadFor(type, p, jk) {
  if (type === 'sholat') {
    return {
      title: 'Waktu sholat ' + (PL[p] || '') + ' 🕌',
      body: 'Udah masuk waktu sholat nih, anak ' + (jk === 'P' ? 'sholehah' : 'sholeh') + ' sholat dulu yuk 😊',
      tag: 'mutabaah-sholat-' + (p || 'x'),
      url: '/'
    };
  }
  return { title: "Mutaba'ah Harian", body: "Sudahkah kamu melengkapi mutaba'ah hari ini?", tag: 'mutabaah-pengingat', url: '/' };
}

module.exports = async (req, res) => {
  const env = process.env;
  const q = req.query || {};
  const auth = req.headers['authorization'] || '';
  const key = q.key || req.headers['x-push-key'] || '';
  const fromCron = !!env.CRON_SECRET && auth === 'Bearer ' + env.CRON_SECRET;
  const manual = !!env.PUSH_SECRET && key === env.PUSH_SECRET;
  if (!fromCron && !manual) return res.status(401).json({ ok: false, msg: 'Tidak diizinkan.' });

  const missing = ['VAPID_PUBLIC_KEY', 'VAPID_PRIVATE_KEY', 'APPS_SCRIPT_URL', 'PUSH_SECRET'].filter((k) => !env[k]);
  if (missing.length) return res.status(500).json({ ok: false, msg: 'Environment variable belum diisi: ' + missing.join(', ') });

  const type = q.type === 'sholat' ? 'sholat' : 'lengkap';
  const p = PL[q.p] ? q.p : '';
  if (type === 'sholat' && !p) return res.status(400).json({ ok: false, msg: 'Parameter p harus subuh/dzuhur/ashar/maghrib/isya.' });

  try {
    webpush.setVapidDetails(env.VAPID_SUBJECT || 'mailto:admin@smpitbisa.sch.id', env.VAPID_PUBLIC_KEY, env.VAPID_PRIVATE_KEY);
    const t = await callGas('apiPushTargets', [env.PUSH_SECRET, type === 'sholat' ? 'sholat' : q.all === '1']);
    if (!t.ok) return res.status(500).json(t);

    let sent = 0;
    const gone = [], failed = [];
    await Promise.all(t.targets.map(async (x) => {
      try {
        const body = JSON.stringify(payloadFor(type, p, x.jk));
        await webpush.sendNotification(JSON.parse(x.sub), body, { TTL: type === 'sholat' ? 40 * 60 : 4 * 3600, urgency: type === 'sholat' ? 'high' : 'normal' });
        sent++;
      } catch (e) {
        if (e.statusCode === 404 || e.statusCode === 410) gone.push(x.endpoint);
        else failed.push({ nis: x.nis, status: e.statusCode || 0 });
      }
    }));
    if (gone.length) await callGas('apiPushRemove', [env.PUSH_SECRET, gone]);
    return res.status(200).json({ ok: true, jenis: type, sholat: p || undefined, tanggal: t.date, berlangganan: t.total, target: t.targets.length, terkirim: sent, dihapus: gone.length, gagal: failed, catatan: t.catatan });
  } catch (e) {
    return res.status(500).json({ ok: false, msg: String(e && e.message || e) });
  }
};
