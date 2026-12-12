// SEMA v1.5 lexicon: 60 concept roots + 3 deictics (spec §8).
// Digit roots live in ./digits.js.
//
// This file is pure data. To add a root, append an entry; nothing else needs to change.
//
// Fields
//   root   SEMA root (C...C, lowercase, no q/x/y)
//   group  spec section the root belongs to (for the dictionary UI)
//   cls    default classifier when translating INTO SEMA: ka thing, pe person, sa abstract, lo place
//   concept  short English concept label from the spec
//   en     English forms used for glossing (SEMA -> EN) and lookup (EN -> SEMA)
//            v: base verb, past: past tense, n: noun, adj: adjective/adverb (for `la` phrases)
//            syn: extra words/phrases that should map to this root (lemmas, lowercase)
//   hu     Hungarian forms
//            inf: infinitive, v: 3sg present, past: 3sg past, n: noun (nominative), adj: adjective
//            acc / pl: optional irregular accusative / plural
//            stems: stems used for suffix-stripping lookup (HU -> SEMA); n/v/inf are added automatically
//
// Hungarian verbs whose meaning depends on a separable particle (kapcsold BE / kapcsold KI)
// are handled by HU_PARTICLE_VERBS below.
//
// Glosses are deliberately literal. They tell the user what something could mean,
// not how a native speaker would say it.

export const LEXICON = [
  // ── System & Command Actions (18) ──────────────────────────────────────────
  { root: 'start', group: 'actions', cls: 'sa', concept: 'Activation / Start',
    en: { v: 'start', past: 'started', n: 'start', syn: ['begin', 'activate', 'initiate', 'launch', 'boot'] },
    hu: { inf: 'elindítani', v: 'elindít', past: 'elindított', n: 'indítás', stems: ['indít', 'indul', 'aktivál', 'kezd'] } },
  { root: 'stop', group: 'actions', cls: 'sa', concept: 'Halting / Abort',
    en: { v: 'stop', past: 'stopped', n: 'stop', syn: ['halt', 'abort', 'terminate', 'cancel', 'end'] },
    hu: { inf: 'leállítani', v: 'leállít', past: 'leállított', n: 'leállítás', stems: ['állít le', 'leáll', 'áll', 'megszakít', 'szakít', 'töröl le'] } },
  { root: 'pauz', group: 'actions', cls: 'sa', concept: 'Suspension',
    en: { v: 'pause', past: 'paused', n: 'pause', syn: ['suspend', 'hold'] },
    hu: { inf: 'szüneteltetni', v: 'szüneteltet', past: 'szüneteltetett', n: 'szünet', stems: ['szüneteltet', 'szünetelte', 'felfüggeszt', 'szünet'] } },
  { root: 'funk', group: 'actions', cls: 'sa', concept: 'Operation',
    en: { v: 'work', past: 'worked', n: 'operation', syn: ['function', 'operate', 'run', 'running'] },
    hu: { inf: 'működni', v: 'működik', past: 'működött', n: 'működés', stems: ['működ', 'futtat', 'fut', 'üzemel'] } },
  { root: 'fiks', group: 'actions', cls: 'sa', concept: 'Fixing / Assignment',
    en: { v: 'set', past: 'set', n: 'setting', syn: ['fix', 'repair', 'configure', 'assign', 'adjust'] },
    hu: { inf: 'beállítani', v: 'beállít', past: 'beállított', n: 'beállítás', stems: ['beállít', 'állít', 'javít', 'konfigurál', 'rögzít'] } },
  { root: 'lod', group: 'actions', cls: 'sa', concept: 'Loading',
    en: { v: 'load', past: 'loaded', n: 'load', syn: ['fetch', 'retrieve', 'import'] },
    hu: { inf: 'betölteni', v: 'betölt', past: 'betöltött', n: 'betöltés', stems: ['tölt', 'lekér', 'importál'] } },
  { root: 'konfirm', group: 'actions', cls: 'sa', concept: 'Confirmation',
    en: { v: 'confirm', past: 'confirmed', n: 'confirmation', syn: ['verify', 'acknowledge', 'approve'] },
    hu: { inf: 'megerősíteni', v: 'megerősít', past: 'megerősített', n: 'megerősítés', stems: ['megerősít', 'erősít', 'jóváhagy', 'nyugtáz'] } },
  { root: 'send', group: 'actions', cls: 'sa', concept: 'Transmission',
    en: { v: 'send', past: 'sent', n: 'transmission', syn: ['transmit', 'dispatch', 'emit'] },
    hu: { inf: 'elküldeni', v: 'elküld', past: 'elküldött', n: 'küldés', stems: ['küld', 'továbbít'] } },
  { root: 'liber', group: 'actions', cls: 'sa', concept: 'Liberation / Release',
    en: { v: 'turn on', past: 'turned on', n: 'release', syn: ['open', 'release', 'unlock', 'clear', 'switch on', 'enable'] },
    hu: { inf: 'bekapcsolni', v: 'bekapcsol', past: 'bekapcsolt', n: 'bekapcsolás', stems: ['bekapcsol', 'kapcsol', 'kinyit', 'nyit', 'felold', 'enged'] } },
  { root: 'kloz', group: 'actions', cls: 'sa', concept: 'Closure / Locking',
    en: { v: 'turn off', past: 'turned off', n: 'closure', syn: ['close', 'shut', 'lock', 'switch off', 'disable'] },
    hu: { inf: 'kikapcsolni', v: 'kikapcsol', past: 'kikapcsolt', n: 'kikapcsolás', stems: ['kikapcsol', 'bezár', 'zár', 'lezár'] } },
  { root: 'kreat', group: 'actions', cls: 'sa', concept: 'Creation',
    en: { v: 'create', past: 'created', n: 'creation', syn: ['generate', 'make', 'produce', 'build'] },
    hu: { inf: 'létrehozni', v: 'létrehoz', past: 'létrehozott', n: 'létrehozás', stems: ['létrehoz', 'hoz létre', 'készít', 'generál', 'gyárt'] } },
  { root: 'duplik', group: 'actions', cls: 'sa', concept: 'Duplication',
    en: { v: 'copy', past: 'copied', n: 'copy', syn: ['duplicate', 'replicate', 'clone'] },
    hu: { inf: 'másolni', v: 'másol', past: 'másolt', n: 'másolat', stems: ['másol', 'duplikál', 'klónoz'] } },
  { root: 'delet', group: 'actions', cls: 'sa', concept: 'Erasure',
    en: { v: 'delete', past: 'deleted', n: 'deletion', syn: ['erase', 'remove', 'destroy'] },
    hu: { inf: 'törölni', v: 'töröl', past: 'törölt', n: 'törlés', stems: ['töröl', 'törl', 'eltávolít', 'megsemmisít'] } },
  { root: 'cerk', group: 'actions', cls: 'sa', concept: 'Searching',
    en: { v: 'search', past: 'searched', n: 'search', syn: ['find', 'seek', 'scan', 'look for'] },
    hu: { inf: 'keresni', v: 'keres', past: 'keresett', n: 'keresés', stems: ['keres', 'megtalál', 'talál', 'pásztáz'] } },
  { root: 'test', group: 'actions', cls: 'sa', concept: 'Verification',
    en: { v: 'test', past: 'tested', n: 'test', syn: ['check', 'validate', 'inspect'] },
    hu: { inf: 'tesztelni', v: 'tesztel', past: 'tesztelt', n: 'teszt', stems: ['tesztel', 'ellenőriz', 'ellenőrz', 'vizsgál'] } },
  { root: 'tranz', group: 'actions', cls: 'sa', concept: 'Transition',
    en: { v: 'move', past: 'moved', n: 'transition', syn: ['transfer', 'shift'] },
    hu: { inf: 'áthelyezni', v: 'áthelyez', past: 'áthelyezett', n: 'áthelyezés', stems: ['áthelyez', 'mozgat', 'átvisz', 'visz'] } },
  { root: 'rekord', group: 'actions', cls: 'sa', concept: 'Recording',
    en: { v: 'record', past: 'recorded', n: 'record', syn: ['log', 'save', 'register', 'store'] },
    hu: { inf: 'rögzíteni', v: 'rögzít', past: 'rögzített', n: 'felvétel', stems: ['ment', 'naplóz', 'regisztrál', 'felvesz'] } },
  { root: 'donat', group: 'actions', cls: 'sa', concept: 'Provision',
    en: { v: 'give', past: 'gave', n: 'provision', syn: ['provide', 'deliver', 'grant'] },
    hu: { inf: 'adni', v: 'ad', past: 'adott', n: 'adomány', stems: ['ad', 'biztosít', 'szállít'] } },

  // ── Technology, Files & Communication (12) ─────────────────────────────────
  { root: 'makin', group: 'tech', cls: 'ka', concept: 'Machine',
    en: { v: 'machine', past: 'machined', n: 'machine', syn: ['device', 'robot', 'engine'] },
    hu: { inf: 'gépesíteni', v: 'gépesít', past: 'gépesített', n: 'gép', stems: ['gép', 'eszköz', 'robot', 'motor'] } },
  { root: 'serv', group: 'tech', cls: 'ka', concept: 'Server',
    en: { v: 'serve', past: 'served', n: 'server', syn: ['host', 'backend', 'service'] },
    hu: { inf: 'kiszolgálni', v: 'kiszolgál', past: 'kiszolgált', n: 'szerver', stems: ['szerver', 'kiszolgáló', 'szolgáltatás'] } },
  { root: 'konekt', group: 'tech', cls: 'sa', concept: 'Connection',
    en: { v: 'connect', past: 'connected', n: 'connection', syn: ['link', 'network', 'pipeline'] },
    hu: { inf: 'csatlakozni', v: 'csatlakozik', past: 'csatlakozott', n: 'kapcsolat', stems: ['kapcsolat', 'csatlakoz', 'hálózat'] } },
  { root: 'kodik', group: 'tech', cls: 'ka', concept: 'Code',
    en: { v: 'code', past: 'coded', n: 'code', syn: ['script', 'program', 'firmware'] },
    hu: { inf: 'kódolni', v: 'kódol', past: 'kódolt', n: 'kód', stems: ['kód', 'szkript', 'program'] } },
  { root: 'fail', group: 'tech', cls: 'ka', concept: 'File',
    en: { v: 'file', past: 'filed', n: 'file', syn: [] },
    hu: { inf: 'iktatni', v: 'iktat', past: 'iktatott', n: 'fájl', stems: ['fájl', 'állomány'] } },
  { root: 'dokum', group: 'tech', cls: 'ka', concept: 'Documentation',
    en: { v: 'document', past: 'documented', n: 'document', syn: ['documentation', 'manual', 'cert'] },
    hu: { inf: 'dokumentálni', v: 'dokumentál', past: 'dokumentált', n: 'dokumentum', stems: ['dokumentum', 'dokumentáció', 'kézikönyv'] } },
  { root: 'raport', group: 'tech', cls: 'ka', concept: 'Report',
    en: { v: 'report', past: 'reported', n: 'report', syn: ['status brief'] },
    hu: { inf: 'jelenteni', v: 'jelent', past: 'jelentett', n: 'jelentés', stems: ['jelentés', 'riport'] } },
  { root: 'mesag', group: 'tech', cls: 'ka', concept: 'Message',
    en: { v: 'message', past: 'messaged', n: 'message', syn: ['packet', 'notification', 'signal'] },
    hu: { inf: 'üzenni', v: 'üzen', past: 'üzent', n: 'üzenet', stems: ['üzenet', 'értesítés', 'jel'] } },
  { root: 'komand', group: 'tech', cls: 'sa', concept: 'Command',
    en: { v: 'command', past: 'commanded', n: 'command', syn: ['instruction', 'directive', 'order'] },
    hu: { inf: 'parancsolni', v: 'parancsol', past: 'parancsolt', n: 'parancs', stems: ['parancs', 'utasítás'] } },
  { root: 'task', group: 'tech', cls: 'sa', concept: 'Task',
    en: { v: 'task', past: 'tasked', n: 'task', syn: ['job', 'process', 'routine'] },
    hu: { inf: 'feladatot adni', v: 'feladatot ad', past: 'feladatot adott', n: 'feladat', stems: ['feladat', 'folyamat', 'munka'] } },
  { root: 'parl', group: 'tech', cls: 'sa', concept: 'Speech',
    en: { v: 'speak', past: 'spoke', n: 'speech', syn: ['talk', 'voice', 'say'] },
    hu: { inf: 'beszélni', v: 'beszél', past: 'beszélt', n: 'beszéd', stems: ['beszél', 'mond'] } },
  { root: 'sonid', group: 'tech', cls: 'sa', concept: 'Sound',
    en: { v: 'sound', past: 'sounded', n: 'audio', syn: ['sound', 'tone'] },
    hu: { inf: 'hangzani', v: 'hangzik', past: 'hangzott', n: 'hang', stems: ['hang', 'audió'] } },

  // ── Environment, Smart Home & Time (14) ────────────────────────────────────
  { root: 'dom', group: 'environment', cls: 'ka', concept: 'Building',
    en: { v: 'house', past: 'housed', n: 'house', syn: ['building', 'facility', 'home'] },
    hu: { inf: 'lakni', v: 'lakik', past: 'lakott', n: 'ház', acc: 'házat', pl: 'házak', stems: ['ház', 'épület', 'otthon', 'létesítmény'] } },
  { root: 'kamer', group: 'environment', cls: 'lo', concept: 'Room',
    en: { v: 'room', past: 'roomed', n: 'room', syn: ['chamber', 'compartment', 'cell'] },
    hu: { inf: 'elszállásolni', v: 'elszállásol', past: 'elszállásolt', n: 'szoba', stems: ['szoba', 'terem', 'kamra', 'helyiség'] } },
  { root: 'varm', group: 'environment', cls: 'sa', concept: 'Thermal Heat',
    en: { v: 'heat', past: 'heated', n: 'temperature', adj: 'warm', syn: ['heat', 'warmth', 'thermal energy'] },
    hu: { inf: 'melegíteni', v: 'melegít', past: 'melegített', n: 'hőmérséklet', adj: 'meleg', stems: ['hőmérséklet', 'meleg', 'fűt', 'hő'] } },
  { root: 'kold', group: 'environment', cls: 'sa', concept: 'Thermal Cold',
    en: { v: 'cool', past: 'cooled', n: 'cold', adj: 'cold', syn: ['chill', 'cool', 'low temperature'] },
    hu: { inf: 'hűteni', v: 'hűt', past: 'hűtött', n: 'hideg', adj: 'hideg', stems: ['hideg', 'hűt', 'hűvös'] } },
  { root: 'lumen', group: 'environment', cls: 'ka', concept: 'Illumination',
    en: { v: 'light', past: 'lit', n: 'light', adj: 'bright', syn: ['lamp', 'illumination', 'brightness'] },
    hu: { inf: 'világítani', v: 'világít', past: 'világított', n: 'lámpa', adj: 'világos', stems: ['lámpa', 'fény', 'világít', 'világítás'] } },
  { root: 'power', group: 'environment', cls: 'sa', concept: 'Power',
    en: { v: 'power', past: 'powered', n: 'power', syn: ['energy', 'electricity', 'battery', 'battery level'] },
    hu: { inf: 'táplálni', v: 'táplál', past: 'táplált', n: 'energia', stems: ['energia', 'áram', 'akkumulátor', 'akku', 'teljesítmény'] } },
  { root: 'hidor', group: 'environment', cls: 'sa', concept: 'Fluid',
    en: { v: 'water', past: 'watered', n: 'water', syn: ['fluid', 'liquid', 'moisture'] },
    hu: { inf: 'locsolni', v: 'locsol', past: 'locsolt', n: 'víz', acc: 'vizet', stems: ['víz', 'viz', 'folyadék', 'nedvesség'] } },
  { root: 'sol', group: 'environment', cls: 'sa', concept: 'Sun',
    en: { v: 'sun', past: 'sunned', n: 'sun', syn: ['solar radiation', 'daylight'] },
    hu: { inf: 'napozni', v: 'napozik', past: 'napozott', n: 'nap', stems: ['napfény'] } },
  { root: 'temp', group: 'environment', cls: 'sa', concept: 'Time (General)',
    en: { v: 'time', past: 'timed', n: 'time', syn: ['duration', 'epoch', 'timing'] },
    hu: { inf: 'időzíteni', v: 'időzít', past: 'időzített', n: 'idő', stems: ['idő', 'időtartam', 'időzít'] } },
  { root: 'dag', group: 'environment', cls: 'sa', concept: 'Day',
    en: { v: 'day', past: 'dayed', n: 'day', syn: ['daytime'] },
    hu: { inf: 'napot tölteni', v: 'napot tölt', past: 'napot töltött', n: 'nap', stems: ['nap'] } },
  { root: 'hor', group: 'environment', cls: 'sa', concept: 'Hour',
    en: { v: 'time', past: 'timed', n: 'hour', syn: ['clock time', "o'clock"] },
    hu: { inf: 'órázni', v: 'óráz', past: 'órázott', n: 'óra', stems: ['óra'] } },
  { root: 'minut', group: 'environment', cls: 'sa', concept: 'Minute',
    en: { v: 'time', past: 'timed', n: 'minute', syn: [] },
    hu: { inf: 'percezni', v: 'percez', past: 'percezett', n: 'perc', stems: ['perc'] } },
  { root: 'pas', group: 'environment', cls: 'sa', concept: 'Past Elapsed',
    en: { v: 'pass', past: 'passed', n: 'past', adj: 'previous', syn: ['yesterday', 'previous', 'ago', 'last'] },
    hu: { inf: 'elmúlni', v: 'elmúlik', past: 'elmúlt', n: 'múlt', adj: 'előző', stems: ['múlt', 'előző'] } },
  { root: 'post', group: 'environment', cls: 'sa', concept: 'Future Coming',
    en: { v: 'follow', past: 'followed', n: 'future', adj: 'next', syn: ['next', 'tomorrow', 'following', 'after'] },
    hu: { inf: 'következni', v: 'következik', past: 'következett', n: 'jövő', adj: 'következő', stems: ['jövő', 'következő'] } },

  // ── Core Concepts, People & Properties (16) ────────────────────────────────
  { root: 'zen', group: 'core', cls: 'sa', concept: 'Existence / Identity',
    en: { v: 'be', past: 'was', n: 'entity', syn: ['exist', 'identity', 'is', 'are', 'am', 'was', 'were'] },
    hu: { inf: 'lenni', v: 'van', past: 'volt', n: 'létező', stems: ['van', 'vannak', 'volt', 'létez', 'lesz'] } },
  { root: 'homin', group: 'core', cls: 'pe', concept: 'Human',
    en: { v: 'staff', past: 'staffed', n: 'human', syn: ['person', 'human being', 'people', 'operator'] },
    hu: { inf: 'emberelni', v: 'emberel', past: 'emberelt', n: 'ember', stems: ['ember', 'személy', 'operátor', 'kezelő'] } },
  { root: 'grup', group: 'core', cls: 'sa', concept: 'Group',
    en: { v: 'group', past: 'grouped', n: 'group', syn: ['team', 'cluster', 'array'] },
    hu: { inf: 'csoportosítani', v: 'csoportosít', past: 'csoportosított', n: 'csoport', stems: ['csoport', 'csapat', 'fürt'] } },
  { root: 'lern', group: 'core', cls: 'lo', concept: 'Learning',
    en: { v: 'learn', past: 'learned', n: 'school', syn: ['study', 'education', 'learning'] },
    hu: { inf: 'tanulni', v: 'tanul', past: 'tanult', n: 'iskola', stems: ['tanul', 'iskola', 'oktatás'] } },
  { root: 'skrib', group: 'core', cls: 'sa', concept: 'Writing',
    en: { v: 'write', past: 'wrote', n: 'writing', syn: ['author', 'draft'] },
    hu: { inf: 'írni', v: 'ír', past: 'írt', n: 'írás', stems: ['ír', 'szerkeszt'] } },
  { root: 'leg', group: 'core', cls: 'ka', concept: 'Reading',
    en: { v: 'read', past: 'read', n: 'book', syn: ['parse', 'reading'] },
    hu: { inf: 'olvasni', v: 'olvas', past: 'olvasott', n: 'könyv', acc: 'könyvet', stems: ['olvas', 'könyv', 'elemez'] } },
  { root: 'sav', group: 'core', cls: 'sa', concept: 'Knowledge',
    en: { v: 'know', past: 'knew', n: 'knowledge', syn: ['understand', 'recognize'] },
    hu: { inf: 'tudni', v: 'tud', past: 'tudott', n: 'tudás', stems: ['tud', 'ért', 'felismer'] } },
  { root: 'vid', group: 'core', cls: 'sa', concept: 'Vision',
    en: { v: 'see', past: 'saw', n: 'vision', syn: ['look', 'watch', 'display', 'glasses'] },
    hu: { inf: 'látni', v: 'lát', past: 'látott', n: 'látás', stems: ['lát', 'néz', 'kijelző', 'szemüveg'] } },
  { root: 'pren', group: 'core', cls: 'sa', concept: 'Acquisition',
    en: { v: 'take', past: 'took', n: 'acquisition', syn: ['capture', 'receive', 'grab', 'get'] },
    hu: { inf: 'elvenni', v: 'elvesz', past: 'elvett', n: 'szerzés', stems: ['vesz', 'vegy', 'ven', 'fog meg', 'megkap', 'kap'] } },
  { root: 'kalkul', group: 'core', cls: 'sa', concept: 'Computation',
    en: { v: 'compute', past: 'computed', n: 'computation', syn: ['calculate', 'tally', 'count'] },
    hu: { inf: 'kiszámolni', v: 'kiszámol', past: 'kiszámolt', n: 'számítás', stems: ['számol', 'számít', 'kalkulál'] } },
  { root: 'bon', group: 'core', cls: 'sa', concept: 'Quality (Good)',
    en: { v: 'improve', past: 'improved', n: 'good', adj: 'good', adv: 'well', syn: ['good', 'well', 'positive', 'correct', 'optimal', 'fine'] },
    hu: { inf: 'javulni', v: 'javul', past: 'javult', n: 'jóság', adj: 'jó', adv: 'jól', stems: ['jó', 'jól', 'helyes', 'optimális'] } },
  { root: 'mal', group: 'core', cls: 'sa', concept: 'Quality (Bad)',
    en: { v: 'worsen', past: 'worsened', n: 'fault', adj: 'bad', adv: 'badly', syn: ['bad', 'badly', 'erroneous', 'defective', 'faulty', 'broken', 'wrong'] },
    hu: { inf: 'romlani', v: 'romlik', past: 'romlott', n: 'hiba', adj: 'rossz', adv: 'rosszul', stems: ['rossz', 'hibás', 'hiba', 'romlik'] } },
  { root: 'buten', group: 'core', cls: 'sa', concept: 'Aesthetics',
    en: { v: 'beautify', past: 'beautified', n: 'beauty', adj: 'beautiful', syn: ['beautiful', 'clean', 'well-formed', 'pretty', 'nice'] },
    hu: { inf: 'szépíteni', v: 'szépít', past: 'szépített', n: 'szépség', adj: 'szép', stems: ['szép', 'tiszta'] } },
  { root: 'rapid', group: 'core', cls: 'sa', concept: 'Velocity',
    en: { v: 'speed up', past: 'sped up', n: 'speed', adj: 'fast', adv: 'quickly', syn: ['fast', 'quick', 'quickly', 'rapid', 'speed', 'high-speed'] },
    hu: { inf: 'gyorsítani', v: 'gyorsít', past: 'gyorsított', n: 'sebesség', adj: 'gyors', adv: 'gyorsan', stems: ['gyors', 'sebesség'] } },
  { root: 'grand', group: 'core', cls: 'sa', concept: 'Magnitude (Large)',
    en: { v: 'grow', past: 'grew', n: 'size', adj: 'big', syn: ['big', 'large', 'high', 'strong', 'grand'] },
    hu: { inf: 'növelni', v: 'növel', past: 'növelt', n: 'méret', adj: 'nagy', stems: ['nagy', 'magas', 'erős', 'növel'] } },
  { root: 'petit', group: 'core', cls: 'sa', concept: 'Magnitude (Small)',
    en: { v: 'shrink', past: 'shrank', n: 'smallness', adj: 'low', syn: ['small', 'little', 'tiny', 'low', 'weak'] },
    hu: { inf: 'csökkenteni', v: 'csökkent', past: 'csökkentett', n: 'kicsiség', adj: 'alacsony', stems: ['kicsi', 'kis', 'alacsony', 'gyenge', 'csökkent'] } },

  // ── Deictic Pronouns (3) ───────────────────────────────────────────────────
  // Deictics are closed references: never modifiers inside compounds (spec §5).
  { root: 'min', group: 'deictic', cls: 'pe', deictic: true, concept: 'First person',
    en: { n: 'I', obj: 'me', poss: 'my', syn: ['i', 'me', 'my', 'mine', 'myself'] },
    hu: { n: 'én', obj: 'engem', poss: 'az én', stems: ['én', 'engem', 'nekem', 'enyém'] } },
  { root: 'tun', group: 'deictic', cls: 'pe', deictic: true, concept: 'Second person',
    en: { n: 'you', obj: 'you', poss: 'your', syn: ['you', 'your', 'yours', 'yourself'] },
    hu: { n: 'te', obj: 'téged', poss: 'a te', stems: ['te', 'téged', 'neked', 'tiéd', 'ön', 'önt'] } },
  { root: 'dit', group: 'deictic', cls: 'ka', deictic: true, concept: 'Third person / anaphoric',
    en: { n: 'it', obj: 'it', poss: 'its', syn: ['it', 'he', 'she', 'him', 'her', 'its', 'they', 'them', 'that', 'there', 'this'] },
    hu: { n: 'az', obj: 'azt', poss: 'annak a', stems: ['az', 'azt', 'azt', 'ő', 'őt', 'neki', 'azok', 'ott', 'ezt', 'ez', 'őket'] } },
];

/** Hungarian particle + verb combinations that change the root: { root: { particle: newRoot } }. */
export const HU_PARTICLE_VERBS = {
  liber: { ki: 'kloz', le: 'kloz' },  // kapcsold ki = turn off
  fiks: { le: 'stop' },               // állítsd le = stop
  kloz: { be: 'kloz' },
};

/** Words that are compounds in SEMA but single words in EN/HU (head-final: last root is the head). */
export const COMPOUNDS = [
  { roots: ['sol', 'vid'], en: 'sunglasses', hu: 'napszemüveg' },
];

export const DEICTICS = new Set(LEXICON.filter((e) => e.deictic).map((e) => e.root));

const byRoot = new Map(LEXICON.map((e) => [e.root, e]));
/** @param {string} root */
export function lookupRoot(root) {
  return byRoot.get(root) ?? null;
}
