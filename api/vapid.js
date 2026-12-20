// Mengembalikan kunci publik VAPID supaya aplikasi bisa mendaftar notifikasi.
module.exports = (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.status(200).json({ key: process.env.VAPID_PUBLIC_KEY || '' });
};
