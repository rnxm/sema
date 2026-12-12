// Spec §9 (25 verified sentences) and §10.4 (10 required rejections).
// The test suite and the in-browser Conformance Runner both read this file.

export const VALID_EXAMPLES = [
  { en: 'I confirm.', hu: 'Megerősítem.', sema: 'va konfirm .' },
  { en: 'Confirm!', hu: 'Erősítsd meg!', sema: 'deva konfirm .' },
  { en: 'Start the machine!', hu: 'Indítsd el a gépet!', sema: 'deva start tedaka makin .' },
  { en: 'Do not start the machine!', hu: 'Ne indítsd el a gépet!', sema: 'rudeva start tedaka makin .' },
  { en: 'Stop all machines!', hu: 'Állítsd le az összes gépet!', sema: 'deva stop tetoka makin .' },
  { en: 'Stop! / Cancel!', hu: 'Állj!', sema: 'deva stop .' },
  { en: 'Set the temperature to 21.5 in room 3.', hu: 'Állítsd a hőmérsékletet 21.5-re a 3-as szobában.', sema: 'deva fiks tesa varm gasa 21.5 nilo kamer 3 .' },
  { en: 'Set the temperature to 21.5 in room 3 (spoken digits).', hu: 'Ugyanez kimondott számjegyekkel.', sema: 'deva fiks tesa varm gasa dus prim dec pent nilo kamer tris .' },
  { en: 'Turn on the light in room 2.', hu: 'Kapcsold be a lámpát a 2-es szobában.', sema: 'deva liber tedaka lumen nilo kamer 2 .' },
  { en: 'Lock the house at 22:00.', hu: 'Zárd be a házat 22 órakor.', sema: 'deva kloz tedaka dom nisa hor 22 .' },
  { en: 'Pause the audio for 10 minutes.', hu: 'Szüneteltesd a hangot 10 percre.', sema: 'deva pauz tesa sonid nisa 10 minut .' },
  { en: 'Take 3 books.', hu: 'Vegyél el 3 könyvet.', sema: 'deva pren teka 3 leg .' },
  { en: 'Load the file "config.yaml".', hu: 'Töltsd be a "config.yaml" fájlt.', sema: 'deva lod teka fail "config.yaml" .' },
  { en: 'Load the spelled file K-O-N.', hu: 'Töltsd be a K-O-N betűzött fájlt.', sema: 'deva lod teka fail we kilo oskar november ze .' },
  { en: 'Copy "app.py" to the server environment.', hu: 'Másold az "app.py"-t a szerverre.', sema: 'deva duplik tedaka fail "app.py" galo serv .' },
  { en: 'Do not delete "config.yaml"!', hu: 'Ne töröld a "config.yaml"-t!', sema: 'rudeva delet tedaka fail "config.yaml" .' },
  { en: 'Start the server and test the connection.', hu: 'Indítsd el a szervert és teszteld a kapcsolatot.', sema: 'deva start tedaka serv ce deva test tesa konekt .' },
  { en: 'Create a report and send it to Anna.', hu: 'Készíts egy jelentést és küldd el Annának.', sema: 'deva kreat tenuka raport ce deva send teka dit gape "Anna" .' },
  { en: 'If the server is not working, start it or send a message to Anna.', hu: 'Ha a szerver nem működik, indítsd el vagy küldj üzenetet Annának.', sema: 'hi sudaka serv ruva funk ze zo deva start tedaka serv jo deva send tenuka mesag gape "Anna" ze .' },
  { en: 'If power is low, stop all tasks.', hu: 'Ha az energia alacsony, állíts le minden feladatot.', sema: 'hi sudasa power va zen la petit ze deva stop tetosa task .' },
  { en: 'I know that you have already tested the code.', hu: 'Tudom, hogy már tesztelted a kódot.', sema: 'va sav ke supe tun pajava test tedaka kodik ze .' },
  { en: 'I am reading the report that the machine created yesterday.', hu: 'Olvasom a jelentést, amit a gép tegnap készített.', sema: 'va leg tedaka raport ke sudaka makin pava kreat teka dit nisa pas dag ze .' },
  { en: 'Is the connection working well right now?', hu: 'Jól működik most a kapcsolat?', sema: 'ku sudasa konekt gova funk la bon .' },
  { en: 'Who wrote the code?', hu: 'Ki írta a kódot?', sema: 'sukupe zen pava skrib tedaka kodik .' },
  { en: 'My machine is fast.', hu: 'A gépem gyors.', sema: 'dipe min sudaka makin va zen la rapid .' },
];

export const INVALID_EXAMPLES = [
  { sema: 'tun pava lern .', why: 'Bare root used as subject without nominal block' },
  { sema: 'pa lern .', why: 'Bare tense modifier lacking predicate anchor va' },
  { sema: 'va sav ke supe tun pava lern .', why: 'Missing subordinate closer ze' },
  { sema: 'supe tun pava lern va skrib .', why: 'Two predicates in a single clause without coordination' },
  { sema: 'ku va sav ke sukupe zen pava lern ze .', why: 'Simultaneous sentence-initial ku and wh-determiner ku' },
  { sema: 'deva pren teka 2.5 leg .', why: 'Decimal number used as a pre-head count' },
  { sema: 'dipe min va zen .', why: 'Possessive di phrase not followed by a nominal phrase' },
  { sema: 'teka leg tun va zen .', why: 'Deictic tun used illegally inside a compound' },
  { sema: 'va lern teka xilo .', why: 'Forbidden letter x inside a root' },
  { sema: 'va lern la bon ke va zen ze .', why: 'Subordinate clause ke illegally attached to property block la' },
];
