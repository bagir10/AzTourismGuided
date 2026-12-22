// POST /uploads → {url}. Gövdə: {dataUrl} və ya xam image/jpeg|png|webp. Daxil olmuş istifadəçi/biznes üçün.
const express = require('express');
const A = require('../auth');
const { storeImage, saveBuffer } = require('../services/images');
const { invalid } = require('../utils');
const router = express.Router();

async function anyAuth(req, res, next) {
  if (await A.currentUser(req)) return next();
  return A.requireBiz(req, res, next);
}

router.post('/', A.limiter(60, 15), anyAuth, express.raw({ type: 'image/*', limit: '4mb' }), (req, res) => {
  if (Buffer.isBuffer(req.body)) return res.status(201).json({ url: saveBuffer(req.body) });
  const v = (req.body || {}).dataUrl;
  if (typeof v !== 'string' || !v.startsWith('data:')) invalid('dataUrl və ya şəkil faylı göndərin');
  res.status(201).json({ url: storeImage(v) });
});

module.exports = router;
