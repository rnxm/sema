// SEMA-wire vocabulary (v2.0, see docs/decisions.md). Pure data.
//
// SEMA-wire is the compact written form for AI agents. It parses to the same AST as spoken SEMA (SEMA-voice),
// but writes each concept root as an English lemma that is a single token, with a leading space, in the
// o200k and cl100k tokenizers (checked by `npm run bench -- --check`). Voice roots stay unchanged.
//
// WIRE_WORDS: voice root -> wire word. Every value is unique, lowercase a-z, and not a wire function word.
// A wire word that is not listed here is an open-class root: it is kept as written and has no voice form
// unless it happens to be a valid, unused voice root.

export const WIRE_WORDS = {
  start: 'start', stop: 'stop', pauz: 'pause', funk: 'work', fiks: 'set', lod: 'load', konfirm: 'confirm',
  send: 'send', liber: 'enable', kloz: 'disable', kreat: 'create', duplik: 'copy', delet: 'delete',
  cerk: 'search', test: 'test', tranz: 'move', rekord: 'record', donat: 'give', makin: 'machine',
  serv: 'server', konekt: 'connect', kodik: 'code', fail: 'file', dokum: 'document', raport: 'report',
  mesag: 'message', komand: 'command', task: 'task', parl: 'speak', sonid: 'sound', dom: 'house',
  kamer: 'room', varm: 'temperature', kold: 'cool', lumen: 'light', power: 'power', hidor: 'water', sol: 'sun',
  temp: 'time', dag: 'day', hor: 'hour', minut: 'minute', pas: 'past', post: 'next', zen: 'be', homin: 'human',
  grup: 'group', lern: 'learn', skrib: 'write', leg: 'read', sav: 'know', vid: 'see', pren: 'take',
  kalkul: 'compute', bon: 'good', mal: 'bad', buten: 'beautiful', rapid: 'fast', grand: 'big', petit: 'small',
  renov: 'update', restor: 'restore', monitor: 'monitor', blok: 'block', permit: 'allow', vokat: 'call',
  ripet: 'repeat', tard: 'wait', help: 'help', sort: 'sort', filtr: 'filter', kompar: 'compare',
  mesur: 'measure', print: 'print', montaz: 'install', sinkron: 'sync', vorn: 'warn', sensor: 'sensor',
  fotog: 'photo', displej: 'screen', memor: 'memory', datum: 'data', klav: 'key', kont: 'use', siren: 'alarm',
  portal: 'door', fenest: 'window', ventil: 'fan', klim: 'climate', humid: 'humidity', pluv: 'rain',
  brez: 'wind', jardin: 'garden', kuzin: 'cook', vehik: 'car', nokt: 'night', morgen: 'morning',
  vesper: 'evening', sekund: 'second', vek: 'week', mens: 'month', kind: 'child', medik: 'doctor',
  kamrad: 'friend', nomen: 'name', numer: 'number', volun: 'want', verit: 'verify', falsk: 'false',
  modern: 'new', vetus: 'old', plenum: 'full', vakant: 'empty', slov: 'slow', min: 'me', tun: 'you', dit: 'it',
  nutrit: 'eat', bib: 'drink', spat: 'sleep', somn: 'dream', despert: 'wake', mars: 'trip', pridit: 'come',
  kamin: 'walk', kur: 'run', sedent: 'sit', stan: 'stand', dintr: 'enter', partir: 'leave', retorn: 'return',
  manen: 'stay', viaj: 'travel', letat: 'fly', natar: 'swim', brin: 'bring', pozit: 'put', fakt: 'do',
  kambiar: 'change', prob: 'try', finit: 'finish', relaks: 'rest', lavat: 'wash', kupel: 'bath',
  vestir: 'dress', kupit: 'buy', vendit: 'sell', pagar: 'pay', rog: 'ask', respon: 'answer', sluh: 'hear',
  sentim: 'feel', pensar: 'think', zabud: 'forget', liub: 'love', gust: 'like', hejt: 'hate', speran: 'hope',
  tim: 'fear', ludik: 'play', kantar: 'sing', dans: 'dance', smeh: 'laugh', plor: 'cry', mitin: 'meet',
  vizit: 'visit', magist: 'teach', vivent: 'live', mortis: 'die', partaj: 'share', selekt: 'choose',
  gubit: 'lose', vinkat: 'win', batal: 'fight', romp: 'break', rezat: 'cut', dakuj: 'thank', salud: 'greet',
  pardon: 'apologize', trabaj: 'labor', mater: 'mother', patr: 'father', frat: 'brother', sorel: 'sister',
  rodin: 'family', muz: 'man', femin: 'woman', student: 'student', vodit: 'lead', vezin: 'neighbor',
  faun: 'animal', psik: 'dog', gat: 'cat', ptis: 'bird', pisk: 'fish', drev: 'tree', florid: 'flower',
  fok: 'fire', meteor: 'weather', nivit: 'snow', mund: 'world', nebes: 'sky', pelag: 'sea', berg: 'mountain',
  panis: 'bread', karn: 'meat', frukt: 'fruit', legum: 'vegetable', mlek: 'milk', kafen: 'coffee',
  tisan: 'tea', dolc: 'sugar', vinum: 'wine', tabl: 'table', sedil: 'seat', lekt: 'bed', telefon: 'phone',
  komput: 'computer', muzik: 'music', film: 'film', farb: 'colour', monet: 'money', valor: 'price',
  podar: 'gift', botin: 'shoe', torb: 'bag', polis: 'city', land: 'land', strad: 'route', magazin: 'shop',
  kontor: 'office', hospit: 'hospital', restoran: 'restaurant', stanic: 'station', banjer: 'bathroom',
  korp: 'body', kefal: 'head', manus: 'hand', ped: 'foot', glaz: 'eye', kordis: 'heart', dolor: 'hurt',
  zdrav: 'heal', morbid: 'ill', fatig: 'tire', famet: 'hungry', feliz: 'cheer', tristes: 'sad', zlob: 'angry',
  kalm: 'calm', blagor: 'kind', lehk: 'ease', dificil: 'hard', blizk: 'near', dalek: 'far', dlug: 'long',
  kurtis: 'short', mult: 'many', paukit: 'few', samit: 'same', drugot: 'other', dekstr: 'right',
  sinistr: 'left', supr: 'up', nizk: 'down', rubr: 'red', zelen: 'green', blaw: 'blue', blank: 'white',
  negr: 'black', zolt: 'yellow', godis: 'year', tepr: 'now', tardiv: 'late', ranit: 'early', semper: 'always',
  festiv: 'celebrate', ferien: 'vacation', problem: 'problem', konsept: 'idea', verb: 'word', ling: 'language',
  narat: 'tell', novost: 'news', motiv: 'reason', porcion: 'part', regul: 'rule', pomoc: 'emergency',
  pacem: 'peace',
};

/** Comparison words. In wire form they are function words and always the verb: `cpu load gt 90`. */
export const WIRE_COMPARE = { gt: 'mazor', lt: 'subor', ge: 'mazeg', le: 'meneg', eq: 'bilanc', ne: 'dispar' };
