/* Changing Room - turns config.js (made with setup.html) into the catalog the 3D engine reads:
   window.WARDROBE (one record per product) and window.SHOP_MAPS (colours, sizes, colour photos).
   Also applies the shop's name, links and labels to the page. Runs before the engine loads. */
(function () {
  'use strict';
  var C = window.CHANGINGROOM_CONFIG || {};
  var LIST = Array.isArray(C.products) ? C.products : [];

  /* kind -> [slot, garment blank, sub, prop]. Blanks and props are the engine's own (cr/specs.js). */
  var KIND = {
    tee: ['TOP', 'basicTee', 'shirt'], aoptee: ['TOP', 'aopTee', 'shirt'], crop: ['TOP', 'crop', 'shirt'],
    tank: ['TOP', 'tank', 'shirt'], buttonup: ['TOP', 'buttonup', 'shirt'], hoodie: ['TOP', 'sweatshirt', 'sweatshirt'],
    jersey: ['TOP', 'aopJersey', 'shirt'], dress: ['DRESS', 'teeDress', 'dress'], bodycon: ['DRESS', 'bodycon', 'dress'],
    pants: ['BOTTOM', 'pants', 'pants'], joggers: ['BOTTOM', 'joggers', 'pants'],
    cap: ['HEAD', null, 'hat', 'dadCap'], fivepanel: ['HEAD', null, 'hat', 'fivePanel'], bucket: ['HEAD', null, 'hat', 'bucket'],
    booney: ['HEAD', null, 'hat', 'booney'], shoes: ['FEET', null, 'shoes', 'highTop'], tote: ['CARRY', null, 'bag', 'tote']
  };

  function slug(s) { return String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'item'; }
  function okLink(u) { var t = String(u || '').replace(/[\s\u0000-\u001f\u007f]/g, ''); return !!t && /^https?:\/\//i.test(t); }
  function okImg(u) { return typeof u === 'string' && /^[\w\-. %/]+\.(png|jpe?g|webp)$/i.test(u) && u.indexOf('..') === -1 && u.charAt(0) !== '/'; }

  var seen = {}, WARDROBE = [], COLORS = {}, SIZES_BY_DESIGN = {}, IMAGES = {};
  LIST.forEach(function (p, i) {
    var k = KIND[p && p.kind];
    var photos = ((p && p.photos) || []).filter(function (x) { return x && okImg(x.src); });
    if (!k || !photos.length || !p.name) return;
    var id = slug(p.name);
    while (seen[id]) id += '-2';
    seen[id] = 1;
    var named = photos.filter(function (x) { return x.colour; });
    if (named.length) {
      COLORS[id] = [];
      IMAGES[id] = {};
      named.forEach(function (x) { if (!IMAGES[id][x.colour]) { COLORS[id].push(String(x.colour)); IMAGES[id][x.colour] = x.src; } });
    }
    var sizes = (p.sizes || []).map(String).filter(Boolean);
    if (sizes.length) SIZES_BY_DESIGN[id] = sizes;
    var rec = {
      id: id, design: id, name: String(p.name), label: String(p.name), slot: k[0], type: p.kind, sub: k[2],
      price: Math.max(0, +p.price || 0), priceId: '', added: LIST.length - i,
      img: photos[0].src, gallery: photos.map(function (x) { return x.src; }),
      card: okLink(p.buy) ? p.buy : '', crypto: okLink(p.buy2) ? p.buy2 : ''
    };
    if (k[1]) rec.blank = k[1];
    if (k[3]) rec.prop = k[3];
    WARDROBE.push(rec);
  });

  window.WARDROBE = WARDROBE;
  window.SHOP_MAPS = {
    COLORS: COLORS, SIZES: { 'default': ['XS', 'S', 'M', 'L', 'XL', '2XL'], hat: ['One Size'] },
    SIZES_BY_DESIGN: SIZES_BY_DESIGN, AUG7_IMAGES: IMAGES, AUGUST: {}
  };

  /* page text from the config (textContent only) */
  var shop = String(C.shop || '').slice(0, 60);
  document.title = shop ? 'Changing Room | ' + shop : 'Changing Room';
  var back = document.getElementById('backLink');
  if (back && okLink(C.shopLink)) { back.href = C.shopLink; back.hidden = false; }
  var cur = document.querySelector('#recBody .cur');
  if (cur) cur.textContent = String(C.currency || 'USD').slice(0, 4);
  var b1 = document.getElementById('btnCard'), b2 = document.getElementById('btnCrypto');
  if (b1) b1.textContent = String(C.buyLabel || 'Buy').slice(0, 24);
  if (b2) b2.textContent = String(C.buy2Label || 'Pay another way').slice(0, 24);
  if (!WARDROBE.length) {
    var t = document.getElementById('toast');
    if (t) { t.textContent = 'No products yet. Open setup.html to add yours.'; t.classList.add('on'); }
  }
})();
