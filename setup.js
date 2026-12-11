/* Changing Room builder: turns this form into config.js. Runs only in the owner's browser. */
(function () {
  var KINDS = [
    ['tee', 'T-shirt'], ['aoptee', 'All-over print T-shirt'], ['crop', 'Crop top'], ['tank', 'Tank top'],
    ['buttonup', 'Button-up shirt'], ['hoodie', 'Hoodie or sweatshirt'], ['jersey', 'Sports jersey (all-over print)'],
    ['dress', 'T-shirt dress'], ['bodycon', 'Fitted (bodycon) dress'], ['pants', 'Pants'], ['joggers', 'Joggers'],
    ['cap', 'Cap'], ['fivepanel', 'Five-panel cap'], ['bucket', 'Bucket hat'], ['booney', 'Boonie hat'],
    ['shoes', 'Shoes'], ['tote', 'Tote bag']
  ];

  function lines(t) { return String(t || '').split('\n').map(function (l) { return l.trim(); }).filter(Boolean); }
  function parts(l) { return l.split('|').map(function (p) { return p.trim(); }); }
  function okLink(u) { var t = String(u || '').replace(/[\s\u0000-\u001f\u007f]/g, ''); return !!t && /^https?:\/\//i.test(t); }
  function okImg(u) { return /^[\w\-. %/]+\.(png|jpe?g|webp)$/i.test(u) && u.indexOf('..') === -1 && u.charAt(0) !== '/'; }
  /* "Black | products/tee-black.png" or just "products/tee.png" */
  function photo(l) { var p = parts(l); return p.length > 1 ? { colour: p[0], src: p[1] } : { colour: '', src: p[0] }; }

  BuildKit.start({
    mount: document.getElementById('builder'),
    file: 'config.js',
    varName: 'CHANGINGROOM_CONFIG',
    current: window.CHANGINGROOM_CONFIG,
    sections: [
      { heading: 'Your shop', fields: [
        { id: 'shop', type: 'text', label: 'Shop name', max: 60 },
        { id: 'sign', type: 'text', label: 'Neon sign on the studio wall (short, leave empty for none)', max: 16, placeholder: 'e.g. OPEN' },
        { id: 'cross', type: 'check', label: 'Glowing cross on the studio wall' },
        { id: 'shopLink', type: 'text', label: 'Back link to your shop (optional)', max: 300, placeholder: 'https://...' },
        { id: 'site', type: 'text', label: 'Web address printed on saved outfit photos', max: 60, placeholder: 'yourshop.com' },
        { id: 'currency', type: 'text', label: 'Currency shown next to prices', max: 4, placeholder: 'USD' },
        { id: 'buyLabel', type: 'text', label: 'Buy button', max: 24, placeholder: 'Buy' },
        { id: 'buy2Label', type: 'text', label: 'Second payment button, if you use one', max: 24, placeholder: 'e.g. Pay with crypto' }
      ] },
      { heading: 'Products', hint: 'Put each product\'s front photo in the products folder first: a flat photo on a plain white or see-through background, about 1000 px. The print is read off that photo.', fields: [
        { id: 'products', type: 'list', label: 'Products', item: 'Product', max: 80, fields: [
          { id: 'name', type: 'text', label: 'Name', max: 60 },
          { id: 'kind', type: 'select', label: 'What it is', options: KINDS },
          { id: 'price', type: 'text', label: 'Price', max: 10, placeholder: '30' },
          { id: 'buy', type: 'text', label: 'Buy link (a Stripe Payment Link, your shop\'s product page...)', max: 400, placeholder: 'https://...' },
          { id: 'buy2', type: 'text', label: 'Second payment link (optional)', max: 400, placeholder: 'https://...' },
          { id: 'sizes', type: 'text', label: 'Sizes, comma separated (empty: XS to 2XL, or One Size for hats)', max: 120 },
          { id: 'photos', type: 'textarea', label: 'Front photos, one per colour', max: 3000, placeholder: 'Colour | products/tee-black.png\nWhite | products/tee-white.png' }
        ] }
      ] }
    ],
    fromConfig: function (c) {
      var v = Object.assign({}, c);
      v.products = (c.products || []).map(function (p) {
        return Object.assign({}, p, {
          price: p.price == null ? '' : String(p.price), sizes: (p.sizes || []).join(', '),
          photos: (p.photos || []).map(function (x) { return (x.colour ? x.colour + ' | ' : '') + x.src; }).join('\n')
        });
      });
      return v;
    },
    validate: function (v) {
      if (!v.products.length) return 'Add at least one product.';
      if (v.shopLink && !okLink(v.shopLink)) return 'The back link must be a full https:// address.';
      var bad = '';
      v.products.forEach(function (p, i) {
        if (bad) return;
        var n = p.name || 'Product ' + (i + 1);
        if (!p.name) bad = 'Product ' + (i + 1) + ' needs a name.';
        else if (p.price && !isFinite(+p.price)) bad = n + ': the price should be a number, like 30 or 29.99.';
        else if (p.buy && !okLink(p.buy)) bad = n + ': the buy link must be a full https:// address.';
        else if (p.buy2 && !okLink(p.buy2)) bad = n + ': the second payment link must be a full https:// address.';
        else if (!lines(p.photos).length) bad = n + ': add at least one front photo.';
        else lines(p.photos).forEach(function (l, j) {
          if (!bad && !okImg(photo(l).src)) bad = n + ', photo line ' + (j + 1) + ': use a file in the products folder, like products/tee.png.';
        });
      });
      return bad;
    },
    toConfig: function (v) {
      return {
        shop: v.shop, sign: v.sign, cross: !!v.cross, shopLink: v.shopLink, site: v.site,
        currency: v.currency || 'USD', buyLabel: v.buyLabel || 'Buy', buy2Label: v.buy2Label || '',
        products: v.products.map(function (p) {
          return {
            name: p.name, kind: p.kind, price: +p.price || 0, buy: p.buy, buy2: p.buy2,
            sizes: String(p.sizes || '').split(',').map(function (s) { return s.trim(); }).filter(Boolean),
            photos: lines(p.photos).map(photo)
          };
        })
      };
    }
  });
})();
