/* =========================================================================
   ALL SITE CONTENT LIVES HERE.
   Change names, prices, hours, nights, offers... without touching layout.

   Photos:
   - Every item has a `photo: 'assets/....webp'`. Swap in your own file to change it.
     Remove the `photo` line and the item falls back to the drawn illustration.
   - Dish photos are shown as round plates: use a square, top-down shot.
   - Kitchen / fire / steam: photos below get live embers & steam drawn on top.
     Set the `...Video` entries to use real video clips instead.
   - Photo credits: assets/CREDITS.md (Unsplash License).
   ========================================================================= */
window.DATA = {
  brand: {
    top: 'JADE',
    word: 'WOK',
    name: 'Jade Wok',
    tagline: 'Chinese kitchen by the sea',
    cn: '镬气',
    phone: '+91 98765 43210',
    email: 'hello@jadewok.example',
    address: '14 Lighthouse Road, Beachfront',
    site: 'www.jadewok.example',
    currency: '₹'
  },

  media: {
    kitchenPhoto: 'assets/kitchen.webp',
    firePhoto: 'assets/fire.webp',
    steamPhoto: 'assets/steam.webp',
    kitchenVideo: null,       // e.g. { src: 'assets/wok.mp4', phone: 'assets/wok-540.mp4', poster: 'assets/wok.webp' }
    fireVideo: null,
    steamVideo: null
  },

  /* real ingredient cut-outs in assets/props/<name>.png (transparent PNG) */
  propPhotos: ['chilli', 'chilli2', 'chillihalf', 'chillipair', 'lime', 'garlic', 'clove', 'anise', 'spice', 'ginger', 'ginger2'],

  /* left-hand photo pages in the menu book */
  bookPhotos: {
    welcome: 'assets/dimsum-table.webp',
    wok: 'assets/wok-flame.webp',
    roast: 'assets/duck-kitchen.webp',
    noodles: 'assets/noodle-bowls.webp',
    bar: 'assets/bar-glasses.webp',
    tasting: 'assets/xlb-steamer.webp'
  },

  /* 0 = Sunday ... 6 = Saturday. null = closed. */
  hours: {
    0: ['12:00', '23:30'],
    1: null,
    2: ['12:00', '23:00'],
    3: ['12:00', '23:00'],
    4: ['12:00', '23:00'],
    5: ['12:00', '23:30'],
    6: ['12:00', '23:30']
  },
  slots: ['12:30', '13:00', '13:30', '14:00', '14:30', '19:00', '19:30', '20:00', '20:30', '21:00', '21:30', '22:00'],

  ticker: [
    'Sunset tables open from 5:45 PM',
    'Private beach cabanas for celebrations',
    'Tea pairing menu now pouring',
    'Live wok station every evening',
    'Dim sum brunch · Saturday & Sunday'
  ],

  categories: [
    { id: 'start', label: 'To start', cn: '点心' },
    { id: 'wok', label: 'From the wok', cn: '镬炒' },
    { id: 'roast', label: 'From the roast', cn: '烧味' },
    { id: 'noodles', label: 'Noodles & rice', cn: '面饭' },
    { id: 'sweet', label: 'Something sweet', cn: '甜品' }
  ],

  /* `signature: true` dishes sit on the rotating hero table (keep it to 8). */
  dishes: [
    { id: 'xlb', photo: 'assets/dish-xlb.webp', cat: 'start', name: 'Truffle xiao long bao', cn: '松露小笼包', price: 595, veg: false, art: 'xlb', signature: true,
      desc: 'Six soup dumplings, eighteen pleats each, a shaving of black truffle on top.',
      line: 'Soup dumplings, black truffle, ginger vinegar',
      props: ['ginger', 'clove', 'chillihalf', 'lime'] },
    { id: 'wontons', photo: 'assets/dish-wontons.webp', cat: 'start', name: 'Red oil wontons', cn: '红油抄手', price: 475, veg: false, art: 'wontons', signature: true,
      desc: 'Silky pork wontons in Sichuan chilli oil and black vinegar, crushed peanuts.',
      line: 'Pork & chive, Sichuan chilli oil, black vinegar',
      props: ['chilli', 'clove', 'anise', 'chillipair'] },
    { id: 'rolls', photo: 'assets/dish-rolls.webp', cat: 'start', name: 'Crispy spring rolls', cn: '春卷', price: 345, veg: true, art: 'rolls',
      desc: 'Golden rolls of cabbage, carrot and glass noodles with sweet chilli dip.',
      line: 'Cabbage, carrot, glass noodle, sweet chilli' },
    { id: 'hargow', photo: 'assets/dish-hargow.webp', cat: 'start', name: 'Crystal prawn har gow', cn: '虾饺', price: 545, veg: false, art: 'hargow',
      desc: 'Translucent crystal-skin dumplings filled with whole prawn and bamboo shoot.',
      line: 'Translucent wheat-starch skin, bamboo shoot' },
    { id: 'potstickers', photo: 'assets/dish-potstickers.webp', cat: 'start', name: 'Golden pot stickers', cn: '锅贴', price: 445, veg: false, art: 'potstickers',
      desc: 'Pan-crisped dumplings with a lacy golden base and sesame soy dip.',
      line: 'Pan-crisped, lacy base, sesame soy dip' },
    { id: 'jade', photo: 'assets/dish-jade.webp', cat: 'start', name: 'Jade spinach dumplings', cn: '翡翠饺', price: 425, veg: true, art: 'jade',
      desc: 'Spinach-green skins around water chestnut, shiitake and glass noodle.',
      line: 'Water chestnut, shiitake, glass noodle' },

    { id: 'kungpao', photo: 'assets/dish-kungpao.webp', cat: 'wok', name: 'Kung pao prawns', cn: '宫保虾球', price: 895, veg: false, art: 'kungpao', signature: true,
      desc: 'Tiger prawns tossed at full flame with dried chillies, cashews and numbing Sichuan pepper.',
      line: 'Tiger prawns, dried chilli, cashew, Sichuan pepper',
      props: ['chilli', 'chillipair', 'anise', 'garlic', 'chillihalf'] },
    { id: 'greens', photo: 'assets/dish-greens.webp', cat: 'wok', name: 'Fire-tossed pak choi', cn: '炒白菜', price: 395, veg: true, art: 'greens', signature: true,
      desc: 'Baby pak choi charred at the edges with golden fried garlic and a few dried chillies.',
      line: 'Wok-charred baby pak choi, fried garlic',
      props: ['garlic', 'chilli', 'ginger', 'clove'] },
    { id: 'mapo', photo: 'assets/dish-mapo.webp', cat: 'wok', name: 'Mapo tofu', cn: '麻婆豆腐', price: 445, veg: true, art: 'mapo',
      desc: 'Silken tofu in a fiery fermented bean sauce with mushroom mince and Sichuan pepper.',
      line: 'Silken tofu, doubanjiang, mushroom, peppercorn' },
    { id: 'chicken', photo: 'assets/dish-chicken.webp', cat: 'wok', name: 'Chongqing chilli chicken', cn: '辣子鸡', price: 695, veg: false, art: 'chicken',
      desc: 'Crisp chicken lost in a mountain of dried chillies, the way Chongqing does it.',
      line: 'Crisp chicken, dried chilli, sesame' },

    { id: 'duck', photo: 'assets/dish-duck.webp', cat: 'roast', name: 'Cantonese roast duck', cn: '烧鸭', price: 1150, veg: false, art: 'duck', signature: true,
      desc: 'Mahogany lacquered skin, fanned and glossy, with plum sauce and cucumber.',
      line: 'Half duck, plum sauce, cucumber, scallion',
      props: ['anise', 'spice', 'ginger', 'lime'] },
    { id: 'charsiu', photo: 'assets/dish-charsiu.webp', cat: 'roast', name: 'Honey char siu', cn: '蜜汁叉烧', price: 795, veg: false, art: 'charsiu',
      desc: 'Pork shoulder glazed with honey and five-spice, roasted until the edges catch.',
      line: 'Honey glaze, five-spice, charred edges' },
    { id: 'porkbelly', photo: 'assets/dish-porkbelly.webp', cat: 'roast', name: 'Crackling pork belly', cn: '脆皮烧肉', price: 845, veg: false, art: 'porkbelly',
      desc: 'Blistered crackling over soft layers, with hot mustard on the side.',
      line: 'Blistered crackling, hot mustard' },

    { id: 'dandan', photo: 'assets/dish-dandan.webp', cat: 'noodles', name: 'Dan dan noodles', cn: '担担面', price: 545, veg: false, art: 'dandan', signature: true,
      desc: 'Noodles under red chilli-sesame sauce, crispy minced chicken, peanuts and bok choy.',
      line: 'Chilli-sesame sauce, crispy chicken, peanut',
      props: ['chilli', 'anise', 'garlic', 'chillipair'] },
    { id: 'friedrice', photo: 'assets/dish-friedrice.webp', cat: 'noodles', name: 'Prawn wok fried rice', cn: '虾仁炒饭', price: 495, veg: false, art: 'friedrice', signature: true,
      desc: 'Smoky jasmine rice with egg, pink prawns, spring onion and a spoon of XO sauce.',
      line: 'Jasmine rice, egg, prawn, XO sauce',
      props: ['lime', 'clove', 'chilli2', 'ginger2'] },
    { id: 'chowmein', photo: 'assets/dish-chowmein.webp', cat: 'noodles', name: 'Hand-pulled chow mein', cn: '炒面', price: 465, veg: true, art: 'chowmein',
      desc: 'Hand-pulled noodles, cabbage, carrot and bean sprouts, tossed with dark soy.',
      line: 'Hand-pulled noodles, dark soy, sprouts' },

    { id: 'mango', photo: 'assets/dish-mango.webp', cat: 'sweet', name: 'Mango pomelo sago', cn: '杨枝甘露', price: 395, veg: true, art: 'mango', signature: true,
      desc: 'Bright mango cream with sago pearls, mango cubes and pomelo.',
      line: 'Mango cream, sago pearls, pomelo',
      props: ['lime', 'spice', 'ginger'] },
    { id: 'sesameballs', photo: 'assets/dish-sesameballs.webp', cat: 'sweet', name: 'Sesame balls', cn: '煎堆', price: 295, veg: true, art: 'sesameballs',
      desc: 'Crisp, hollow sesame balls with a molten red bean centre.',
      line: 'Red bean, crisp sesame shell' },
    { id: 'custardbao', photo: 'assets/dish-custardbao.webp', cat: 'sweet', name: 'Molten custard bao', cn: '流沙包', price: 325, veg: true, art: 'bao',
      desc: 'Pillowy buns that spill salted egg-yolk custard when torn.',
      line: 'Salted egg-yolk custard, steamed' }
  ],

  combos: [
    { tag: "Chef's pick", cat: 'Steamer', name: 'Dim sum party box', items: '4 baskets · 2 teas · for 2', rating: 4.9, reviews: '3.8K', was: 2180, price: 1690,
      scene: { dish: 'xlb', bg: ['#3a2312', '#0f0805'], steam: true, table: 'wood', seed: 11, photo: 'assets/dimsum-table.webp' } },
    { tag: 'Signature', cat: 'Roast', name: 'Roast duck feast', items: 'Half duck · fried rice · 2 cocktails', rating: 4.9, reviews: '2.1K', was: 3450, price: 2750,
      scene: { dish: 'duck', bg: ['#2b1a12', '#0b0604'], table: 'stone', seed: 12, photo: 'assets/duck-kitchen.webp' } },
    { tag: 'Date night', cat: 'Wok', name: 'Wok & spritz for two', items: '2 wok mains · noodles · 2 spritz', rating: 4.8, reviews: '1.6K', was: 2690, price: 2190,
      scene: { dish: 'kungpao', bg: ['#1a0c07', '#050202'], flame: true, seed: 13, photo: 'assets/wok-flame.webp' } },
    { tag: 'Group', cat: 'Sharing', name: 'Sunset table for six', items: 'Hotpot · 6 mains · pitcher', rating: 5.0, reviews: '940', was: 8900, price: 6990,
      scene: { dish: 'mapo', bg: ['#33221a', '#100a07'], table: 'wood', lights: 'warm', seed: 14, photo: 'assets/long-table.webp' } }
  ],

  dining: [
    { name: 'Roast duck', scene: { dish: 'duck', bg: ['#3d1d0e', '#0c0503'], table: 'wood', seed: 21, photo: 'assets/duck-kitchen.webp' } },
    { name: 'Dim sum', scene: { dish: 'xlb', bg: ['#2a2018', '#070504'], steam: true, table: 'linen', seed: 22, photo: 'assets/xlb-steamer.webp' } },
    { name: 'Wok station', scene: { flame: true, bg: ['#2a0e05', '#000'], seed: 23, photo: 'assets/fire.webp' } },
    { name: 'Hand-pulled', scene: { dish: 'chowmein', bg: ['#2f2a20', '#080706'], table: 'stone', seed: 24, photo: 'assets/noodles-stove.webp' } },
    { name: 'Oolong service', scene: { teapot: true, bg: ['#12302a', '#020807'], steam: true, seed: 25, photo: 'assets/tea-pour.webp' } },
    { name: 'Sichuan pantry', scene: { dish: 'chicken', bg: ['#4a120a', '#100302'], table: 'wood', seed: 26, photo: 'assets/chilli-chicken.webp' } },
    { name: 'Dumpling bar', scene: { dish: 'hargow', bg: ['#25303a', '#06080a'], steam: true, table: 'stone', seed: 27, photo: 'assets/gyoza-table.webp' } },
    { name: 'The bar', scene: { glass: { glass: 'coupe', liquid: ['#ffb347', '#d9641c'], garnish: 'orange' }, bg: ['#3a1d08', '#060300'], lights: 'warm', seed: 28, photo: 'assets/bartender-red.webp' } },
    { name: 'Long tables', scene: { dish: 'friedrice', bg: ['#2c1a2a', '#080408'], table: 'linen', lights: 'warm', seed: 29, photo: 'assets/asian-spread.webp' } }
  ],

  cocktails: [
    { name: 'Lychee spritz', photo: 'assets/cocktail-row.webp', price: 595, desc: 'Lychee, elderflower, prosecco', glass: 'wine', liquid: ['#ffd6e0', '#f29bb3'], garnish: 'lychee', bg: ['#5a1530', '#14040b'] },
    { name: 'Neon sour', photo: 'assets/cocktail-sour.webp', price: 645, desc: 'Bourbon, yuzu, egg white, cherry', glass: 'coupe', liquid: ['#ff7a4a', '#c6201f'], garnish: 'cherry', bg: ['#6a0d1c', '#12020a'], lights: 'neon' },
    { name: 'Jasmine negroni', photo: 'assets/bartender-red.webp', price: 695, desc: 'Jasmine gin, Campari, vermouth', glass: 'rocks', liquid: ['#e8462e', '#8d0e14'], garnish: 'orange', bg: ['#3d2215', '#0e0604'] },
    { name: 'Oolong fashioned', photo: 'assets/bar-two-drinks.webp', price: 745, desc: 'Oolong-washed rye, demerara, bitters', glass: 'rocks', liquid: ['#e8a24a', '#9b4a12'], garnish: 'peel', bg: ['#2a1a10', '#070403'] },
    { name: 'Yuzu sunset', photo: 'assets/beach-dinner.webp', price: 625, desc: 'Tequila, yuzu, blood orange, chilli salt', glass: 'coupe', liquid: ['#ffc24a', '#f0681c'], garnish: 'orange', bg: ['#4a2410', '#0f0603'], lights: 'sunset' },
    { name: 'Sichuan rita', photo: 'assets/cocktail-purple.webp', price: 645, desc: 'Blanco, lime, Sichuan pepper salt', glass: 'martini', liquid: ['#e9f2a0', '#a6c83c'], garnish: 'lime', bg: ['#1f3020', '#050a05'] },
    { name: 'Plum highball', photo: 'assets/cocktail-hands.webp', price: 575, desc: 'Umeshu, Japanese whisky, soda', glass: 'highball', liquid: ['#ffd7b0', '#d98845'], garnish: 'peel', bg: ['#22162e', '#07040b'], lights: 'neon' },
    { name: 'Lotus martini', photo: 'assets/cocktail-martini.webp', price: 725, desc: 'Vodka, lotus tea, dry vermouth', glass: 'martini', liquid: ['#f6f2e4', '#d8cfae'], garnish: 'flower', bg: ['#14202e', '#03060a'] }
  ],

  offers: [
    { kicker: 'Hand-folded', title: 'Dim sum', title2: 'brunch feast', script: 'Saturday & Sunday', badge: ['Up to', '30%', 'off'], cta: 'Order now', note: '24/7', note2: 'Home delivery', art: 'xlb', photo: 'assets/dish-xlb.webp' },
    { kicker: 'Golden hour', title: 'Happy', title2: 'hour', script: 'Tue – Fri · 5 to 8 PM', badge: ['Two for', '1', 'cocktails'], cta: 'See the bar', note: '5–8', note2: 'every weekday', art: 'wontons', photo: 'assets/dish-wontons.webp' },
    { kicker: 'Fire & smoke', title: 'Roast duck', title2: 'Sundays', script: 'Whole bird for the table', badge: ['Save', '20%', 'on duck'], cta: 'Book a table', note: 'Sun', note2: 'lunch & dinner', art: 'duck', photo: 'assets/dish-duck.webp' }
  ],

  bar: [
    { name: 'Lychee spritz', line: 'Lychee, elderflower, prosecco', price: 595, veg: true },
    { name: 'Jasmine negroni', line: 'Jasmine gin, Campari, vermouth', price: 695, veg: true },
    { name: 'Oolong fashioned', line: 'Oolong-washed rye, demerara', price: 745, veg: true },
    { name: 'Tie guan yin', line: 'Iron goddess oolong, gongfu pour', price: 345, veg: true },
    { name: 'Aged pu-erh', line: 'Earthy, dark, ten-year leaf', price: 395, veg: true }
  ],

  tasting: {
    price: 3450,
    courses: [
      { name: 'Truffle xiao long bao', line: 'Ginger vinegar, black truffle' },
      { name: 'Crystal prawn har gow', line: 'Bamboo shoot, chilli crisp' },
      { name: 'Kung pao prawns', line: 'Dried chilli, cashew, Sichuan pepper' },
      { name: 'Cantonese roast duck', line: 'Plum sauce, cucumber' },
      { name: 'Mango pomelo sago', line: 'Sago pearls, pomelo' }
    ]
  },

  nights: [
    { day: 'Tuesday', tag: 'The lounge', title: 'Red room', desc: 'Low light, slow vinyl and a red-lit lounge. Two-for-one on the house negroni.', scene: { glass: { glass: 'rocks', liquid: ['#e8462e', '#8d0e14'], garnish: 'orange' }, bg: ['#6a0c16', '#140205'], lights: 'warm', seed: 41, photo: 'assets/bar-glasses.webp' } },
    { day: 'Signature', tag: 'Signature', title: 'Sichuan rita', desc: 'Blood orange, chilli salt rim, a sprig of fire.', scene: { glass: { glass: 'martini', liquid: ['#ffb24a', '#e2361f'], garnish: 'lime' }, bg: ['#a8320c', '#2a0802'], lights: 'warm', seed: 42, photo: 'assets/cocktail-purple.webp' } },
    { day: 'Weekends', tag: 'Weekends', title: 'Late night', desc: 'The kitchen stays open late with a short night menu and the bar pours till close.', scene: { dish: 'dandan', bg: ['#30241c', '#090605'], table: 'linen', lights: 'warm', seed: 43, photo: 'assets/neon-rooftop.webp' } },
    { day: 'Friday', tag: 'Friday', title: 'Neon Fridays', desc: 'Neon, a resident DJ from 9 PM and a pink-lit bar.', scene: { glass: { glass: 'highball', liquid: ['#ff9ad8', '#c2187a'], garnish: 'flower' }, bg: ['#3a0a3a', '#06020a'], lights: 'neon', seed: 44, photo: 'assets/neon-sign.webp' } },
    { day: 'Sunday', tag: 'Sunday', title: 'Sunset sessions', desc: 'Acoustic sets on the deck as the sun goes down. Sunset tables from 5:45 PM.', scene: { glass: { glass: 'wine', liquid: ['#ffd6a0', '#f29b4a'], garnish: 'peel' }, bg: ['#f08a3a', '#3a1208'], lights: 'sunset', seed: 45, photo: 'assets/beach-sunset.webp' } },
    { day: 'Thursday', tag: 'Thursday', title: 'Ladies night', desc: 'Complimentary first cocktail for the table, all evening.', scene: { glass: { glass: 'coupe', liquid: ['#ffd6e0', '#f06a8a'], garnish: 'cherry' }, bg: ['#5a1530', '#12040a'], lights: 'warm', seed: 46, photo: 'assets/cocktail-hands.webp' } },
    { day: 'Wednesday', tag: 'Live', title: 'Live sets', desc: 'Live band from 8:30 PM. Tables near the stage go first.', scene: { glass: { glass: 'rocks', liquid: ['#e8a24a', '#9b4a12'], garnish: 'peel' }, bg: ['#20263a', '#05060c'], lights: 'neon', seed: 47, photo: 'assets/bartender-pour.webp' } },
    { day: 'Saturday', tag: 'Brunch', title: 'Dim sum brunch', desc: 'Bottomless baskets and tea from noon till four.', scene: { dish: 'hargow', bg: ['#3a2a1c', '#0b0805'], steam: true, table: 'wood', seed: 48, photo: 'assets/dimsum-table.webp' } }
  ],

  zones: [
    { id: 'bar', name: 'Bar counter', note: 'Watch the pour', scene: { glass: { glass: 'coupe', liquid: ['#ffb347', '#d9641c'], garnish: 'orange' }, bg: ['#3a1d08', '#060300'], lights: 'warm', seed: 51, photo: 'assets/bar-two-drinks.webp' } },
    { id: 'terrace', name: 'Terrace', note: 'Sea breeze', scene: { dish: 'greens', bg: ['#2f4a52', '#0b1416'], table: 'linen', lights: 'sunset', seed: 52, photo: 'assets/terrace-sea.webp' } },
    { id: 'lounge', name: 'Lounge', note: 'Low & cosy', scene: { glass: { glass: 'rocks', liquid: ['#e8462e', '#8d0e14'], garnish: 'orange' }, bg: ['#5a0c18', '#120205'], lights: 'warm', seed: 53, photo: 'assets/lounge-candle.webp' } },
    { id: 'deck', name: 'Sunset deck', note: 'Golden hour', scene: { glass: { glass: 'wine', liquid: ['#ffd6a0', '#f29b4a'], garnish: 'peel' }, bg: ['#f08a3a', '#3a1208'], lights: 'sunset', seed: 54, photo: 'assets/beach-restaurant.webp' } }
  ]
};
