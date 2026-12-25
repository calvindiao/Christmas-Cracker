// The English card: every word of the four pages. Loaded only on /en, before the first page.
// It writes over the Chinese text in the config.js of each page. Artwork, timings and behaviour stay in those files and are shared by both languages.
// After changing text: python3 tools/fonts.py. After changing a fortune slip or the receipt stamp also: python3 tools/english_art.py
import cracker from './pages/cracker/config.js';
import stamps from './pages/stamps/config.js';
import { CONFIG as squishy } from './pages/squishy/config.js';
import { CONFIG as fortune } from './pages/fortune/config.js';

const art = f => new URL('../assets/en/' + f, import.meta.url).href;
/** Goes into nested objects. Everything else, lists included, replaces what was there. To change single entries of a list, use an object with their numbers */
function put(into, from) {
  for (const [k, v] of Object.entries(from)) {
    if (v && typeof v === 'object' && !Array.isArray(v) && into[k]) put(into[k], v); else into[k] = v;
  }
}

/* ---------- Page 1: the cracker ---------- */
put(cracker.text, {
  sub: 'A little surprise from a snowy night',
  note: ['A cracker is a British Christmas', 'tradition. Give it a good pull', 'and see what’s hiding inside.'],
  hint: 'Tap to pull',
  almost: 'A little harder!',
  sideways: 'Pull it sideways',
  popped: 'Surprise, unwrapped!',
  button: 'Next surprise',
  slipHead: 'One paper crown, one bad joke',
  slipAgain: 'Here’s another one',
  slipMore: 'Tap the slip for one more',
  slipEnd: 'That’s all. The rest are for next year',
  jokes: [
    ['Why are Christmas trees so bad at knitting?', 'They keep dropping their needles.'],
    ['What do you call an old snowman?', 'Water.'],
    ['Why does Santa always take the chimney?', 'Because it soots him.'],
    ['What do you get if you cross a snowman with a vampire?', 'Frostbite.'],
  ],
  cracker: 'Pull the Christmas cracker',
});

/* ---------- Page 2: the stamp ---------- */
put(stamps, {
  title: 'The Night Post',
  intro: 'Christmas stamps, napping in the wind.\nOne of them is meant for you.',
  drawLabel: 'Let the wind pick one',
  flying: ['Don’t blink, here it comes…', 'Shh, it’s choosing where to land', 'The wind took ages to pick this one'],
  received: 'It’s yours!\nOne twirl, and it landed in your hands.',
  another: ['The wind made another trip.\nIt says this one suits you too.', 'The postman knows you by now.\nHe slipped you this one.', 'A new stamp, and more good luck.\nThe last one still counts too.'],
  againLabel: 'One more',
  nextLabel: 'Next surprise',
  worth: v => `Worth ${v}`,
  late: 'The stamp is still on its way. Check your connection, then tap again',
  stamps: {
    0: { alt: 'A stamp with Santa and a little reindeer', name: 'Santa Special', value: 'sweet dreams',
      text: ['There’s a whole winter of warmth tucked into his beard. Tonight, the little reindeer is bringing it to your door.'] },
    1: { alt: 'A stamp with two gingerbread men. One of them has a bite taken out of his head', name: 'Ginger Express', value: 'a sweet bite',
      text: ['“I didn’t fall,” says the one on the right. “Someone took a bite to check I was good enough for you.”'] },
    2: { alt: 'A stamp with a snowman and a little penguin holding up a star', name: 'Snow Mail', value: 'one big hug',
      text: ['The little penguin is on tiptoe, holding out your star. Please sign for your wish. It never expires.'] },
  },
});

/* ---------- Page 3: the squishy toy. Spoken lines have to fit on one line of the note, about 35 characters ---------- */
const STAMP = ['STRESS FREE', 'SQUISHED', 'NO REFUNDS'];
put(squishy, {
  title: 'You Break It, We Buy It',
  sub: 'Let it fall to pieces so you don’t have to',
  skip: 'Skip to the next surprise',
  next: 'Next surprise',
  whole: ['Squish', 'it all'],
  renew: ['One', 'more'],
  retry: ['Try', 'again'],
  tips: {
    load: 'Packing it up', open: 'Sealing the bag', tap: 'Press and hold to squeeze', hold: 'Keep holding, don’t let go', whole: 'Feeling lazy? Hold the round sticker',
    grip: 'That’s it, don’t let go', knead: 'Hold and rub it around to crush it', late: 'Nearly there, now get the corners', done: 'Go again, or move on below',
    early: 'Almost ready, hands off for a second', error: 'The network dozed off. Please try again',
  },
  toys: {
    gingerbread: {
      name: 'gingerbread man', tag: ['Net contents', 'a year of worries'],
      load: 'Fixing my bow tie, one second',
      lines: [
        [0, 'Fresh from the oven. Go on, squeeze'],
        ['tap', 'See that? Premium crunch'],
        [.04, 'I’m cracking up. Really, I’m fine'],
        [.14, 'Left a bit, that’s all work stress'],
        [.30, 'There goes my shape. Feel better?'],
        [.48, 'I’m all crumbs, but I smell amazing'],
        [.66, 'Finer! I could be a cheesecake base'],
        [.84, 'Don’t stop, one last grump to go'],
        ['done', 'All gone, and so are your worries'],
      ],
      idle: ['Daydreaming? I’m still in one piece', 'Don’t feel bad, this is my job', 'Tired hand? You have a spare one'],
    },
    sock: {
      name: 'stocking', tag: ['Ingredients', 'assorted worries'],
      load: 'Nearly ready. Yes, I’ve been washed',
      lines: [
        [0, 'No presents in here. Have a squeeze'],
        ['tap', 'Crispy? I froze on the washing line'],
        [.04, 'Careful, that’s my toe'],
        [.14, 'That crunch? Just an old walnut'],
        [.30, 'New size: one size fits nobody'],
        [.48, 'Santa can only fit a gift card now'],
        [.66, 'I’m nice and loose. Your turn, relax'],
        [.84, 'Nearly! Squash Monday in there too'],
        ['done', 'Flat as can be. No room for worries'],
      ],
      idle: ['My other half is still in the wash', 'Try the toe, it’s still crunchy', 'Don’t stop, I don’t smell'],
    },
    snowman: {
      name: 'snowman', tag: ['Best before', 'you cheer up'],
      load: 'Icy roads, snowman on the way',
      lines: [
        [0, 'Quick, squeeze me before I melt'],
        ['tap', 'Frozen solid. Put your back into it'],
        [.04, 'Is my nose crooked? It suits me'],
        [.14, 'Mind the scarf. Belly’s all yours'],
        [.30, 'Such warm hands, I’ve gone all soft'],
        [.48, 'Deep down, I’m just whipped cream'],
        [.66, 'Where’s my carrot? Oh, never mind'],
        [.84, 'A bit more and I’m off to see spring'],
        ['done', 'I’ve melted. Now you can let go too'],
      ],
      idle: ['Don’t just stand there, I’m not cold', 'Squeeze harder, I’ve got no bones', 'The hat is squishy too, help yourself'],
    },
  },
  bell: 'The bell rings too, give it a tap',
  frame: name => `Squishy ${name}. Press and hold to crush it`,
  canvas: name => `Squishy ${name}. Press and hold to crush it. Keyboard: Space or Enter squeezes all of it, R brings a new one`,
  poster: name => `A ${name} in a little clear bag`,
  stuck: name => `The ${name} got held up`,
  receipt: {
    shop: 'The Squish Shop',
    rows: [['Item', d => d.name.replace(' man', '')], ['Presses', d => String(d.count)], ['Pieces', d => d.pieces.toLocaleString('en')], ['Time', d => d.secs + ' sec']],
    foot: [['Worries', () => 'crushed'], ['Change', () => 'peace of mind'], ['Paid by', d => d.from]],
    close: 'Tap to put it away',
    stamp: art('squish-stamp.webp'),
  },
});

/* ---------- Page 4: the fortune machine ---------- */
put(fortune.text, {
  title: 'Catch Some Luck',
  sub: 'No coins. Make a wish, turn the dial',
  subAgain: 'Back again? New wish, turn the dial',
  titleOne: 'This Luck Is Yours',
  subDone: 'Merry Christmas. Go enjoy your luck',
  knob: 'Turn the dial to catch a lucky capsule',
  glass: 'Tap the glass jar',
  spinFirst: 'Turn the dial and catch a capsule first',
  hint: 'A little lower. Try the dial in the middle',
  knob2: 'They’re all awake now! Quick, turn the dial below',
  more: 'A little further, it’s nearly out',
  turning: 'Hold on, the luck is queuing up',
  dropping: 'One of them just raised its hand',
  egg: 'That’s the one. Tap to open',
  opened: 'Merry Christmas to You',
  openedFrom: name => `Merry Christmas from ${name}`,
  openedRare: 'You found the secret one!',
  save: 'Save picture',
  home: 'Back to the machine',
  take: 'Next surprise',
  restart: 'Start over',
  saved: 'Saved. All the luck of the new year is yours',
  savedNote: 'Saved. There’s still a note waiting for you',
  savedBtn: 'Saved',
  saveAgain: 'Save again',
  look: 'Tap to read it up close',
  unlook: 'Tap again to put it back',
  stuck: 'Oh no, it’s stuck! The gingerbread man is on his way',
  kept: name => `Open ${name} again`,
  noteComing: 'Wait, see what the gingerbread man has for you',
  noteFrom: name => `The gingerbread man has a note from ${name.trim()}. Tap to open it`,
  noteAny: 'The gingerbread man has a note for you. Tap to open it',
  noteLands: 'Tap the note to read it up close',
  noteOpen: 'Open the note',
  reply: name => `Now go and text ${name.trim()} back`,
  replyAny: 'Now go and thank whoever sent this',
  keptOne: 'Your luck is in the snow. Tap it for another look',
  knobDone: 'Dial. Your luck is already in the snow',
  declined: 'No problem. Tap again if you change your mind',
  manual: 'Press and hold the picture to save or share it',
  manualClose: 'Done',
  saveFailed: 'Couldn’t save the picture. A screenshot works too',
  colon: ': ',
});
put(fortune, {
  quips: [
    'Turn the dial and see what drops',
    'Santa has just restocked. It’s all good news in there',
    'Tap the glass, it wakes the luck up faster',
    'Smile while you turn. It makes the luck sweeter',
    'You never know your luck until you turn it',
  ],
  note: { hello: name => `Dear ${name},`, text: 'So glad you made it all the way here. May the new year bring you a little joy every single day.', size: 21, longWord: 24, perChar: .06 },
  quipsAgain: ['Turn the dial to catch another one', 'Wish for something bigger this time', 'Smile while you turn. It makes the luck sweeter'],
  spent: [
    'Want another? Just open the card again',
    'One capsule at a time, and this one is yours',
    'The gingerbread man shakes his head. You’ve got your luck',
    'The rest have gone back to sleep. Shh, gently',
  ],
  knocks: ['Easy! The luck in there is getting dizzy', 'Now they’ve all swapped places', 'All right, all right! Picking the best one for you'],
  knocksDone: ['Easy! The luck in there is getting dizzy', 'Now they’ve all swapped places'],
  gingers: ['On tiptoe, the gingerbread man wishes you a merry Christmas', 'The gingerbread man ran all the way with that note', 'The gingerbread man smells delicious'],
  poster: {
    title: 'My Christmas Fortune',
    foot: 'Merry Christmas 2026',
    to: name => `For ${name}`,
    from: name => `From ${name}`,
    rows: s => s.replace(/([.!?,:]) /, '$1\n').split('\n'),   // Two lines under the slip
    file: name => `Christmas fortune - ${name}.png`,
  },
  img: { sign: id => art(`sign-${id}.webp`) },
});
// say is also the text painted on the slip
const signs = {
  'best-luck': { name: 'All the Luck', say: 'That plan in your notes? This is its year. Tick off every little step, and let the good news roll in!', quip: 'Start with the smallest step, maybe even tonight' },
  breakthrough: { name: 'Breakthrough', say: 'Stuck on something? The answer will turn up on a walk or over a good dinner. Trust the new idea and go for it!', quip: 'The key may be in your pocket. Have another look' },
  'easter-egg': { name: 'Secret Treat', say: 'You found the secret one! Send me a screenshot and claim your treat. Coffee, bubble tea or a midnight snack, it’s on me!', quip: 'The rarest one! Save it to claim your treat' },
  freedom: { name: 'Free Spirit', say: 'Laugh with friends till late, or curl up with a good show. Cancel the plans you never liked. This year, you make the rules!', quip: 'Rule number one: your happiness comes first' },
  health: { name: 'Good Health', say: 'Good food, deep sleep, and mornings full of energy. Your body will thank you, and your doctor will be bored all year!', quip: 'Early night tonight. This one starts at the pillow' },
  koi: { name: 'Perfect Timing', say: 'Green lights all the way. Home just before the rain. A text from the one you’re missing. Expect a whole year of that!', quip: 'It’s already on its way. Get ready to catch it' },
  travel: { name: 'Bon Voyage', say: 'Grab a bag and just go! New sunshine, streets you’ve never walked, sunsets worth stopping for. Take the whole world in.', quip: 'Your suitcase heard that. It’s waiting by the door' },
  wealth: { name: 'Good Fortune', say: 'Money keeps finding its way into your pocket. Order the big dinner, buy the little treat. This year is for enjoying it!', quip: 'Leave some room in your pocket. There’s more coming' },
};
for (const s of fortune.signs) put(s, signs[s.id]);

/** Words that are painted into pictures, for tools/english_art.py */
export const ART = { stamp: STAMP, signs: Object.fromEntries(Object.entries(signs).map(([id, s]) => [id, [s.name, s.say]])) };
