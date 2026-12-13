// SEMA v1.6 specifikáció, magyar szöveg. Ugyanaz a tartalom, mint text-en.js; a {{helyőrzőket}}
// a src/ui/spec.js tölti ki az adatokból. Minden " ."-ra végződő <code> elemezhető (tests/spec.test.js).

export const SPEC_HU = {
  title: 'SEMA v1.6 specifikáció',
  lead: 'A v1.5 és az azóta elfogadott változások. A táblázatok az elemző adataiból készülnek.',
  chapters: [
    {
      id: 'changes', title: 'Mi változott a v1.6-ban',
      html: `
<ul>
  <li><b>Hatókör: hétköznapi beszéd.</b> A SEMA már nem csak gépvezérlésre szolgál, hanem hétköznapi beszédre is (emberek, étel, otthon, érzések, idő, gondolatok). A nyelvtan nem változott, csak a szókincs bővült.</li>
  <li><b>Szókincs: {{rootCount}} fogalmi gyök</b> (v1.5: 60), plusz 3 mutató-gyök és 11 számjegy-gyök. A felső korlát továbbra is 300 fogalmi gyök.</li>
  <li><b>Szabad jelzősorrend a blokkon belül.</b> <code>tesada</code> = <code>tedasa</code>, <code>devaparu</code> = <code>rupadeva</code>. Kiírásnál továbbra is a kánoni sorrend érvényes (4.5).</li>
  <li><b>A jelzők külön is írhatók.</b> <code>te da sa konekt</code> = <code>tedasa konekt</code>. Egymást követő különálló CV szótagok egy blokkot alkotnak (4.6).</li>
  <li><b>Az a kiejtése.</b> Az <i>a</i> mindig ugyanaz a nyílt /a/ hang, minden helyzetben és minden szóban (2. fejezet).</li>
  <li><b>Hangsúly.</b> A v1.5 <i>kon-FIRM</i> alakot írt; a saját szabálya szerint a hangsúly az első szótagon van: <i>KON-firm</i>.</li>
  <li><b>JSON-keret bővítései</b> ismétlődő esetekhez, összekapcsolt tagmondatokhoz, feltételekhez és beágyazott <code>of</code>/<code>which</code> mezőkhöz (6. fejezet).</li>
  <li><b>Egységes angol és magyar szöveg.</b> A v1.5 két változata eltért egymástól (JSON-értékek, zajszintek, elemzőméret); a v1.6-ban egy tényhalmaz van.</li>
  <li><b>Ellenőrizetlen számok törölve.</b> A v1.5 a specifikáción kívül mért adatokat közölt (tokenszámok, elemzési idő, tévesztési arányok). Ezek nem részei a v1.6-nak (7. fejezet).</li>
</ul>`,
    },
    {
      id: 'intro', title: '1. Áttekintés',
      html: `
<p>A SEMA logikus beszédre tervezett mesterséges nyelv. Gépeknek szóló beszélt parancsnyelvként indult; a v1.6-tól a hétköznapi beszédet is lefedi.</p>
<ul>
  <li>23 ékezet nélküli latin kisbetű; a <i>q</i>, <i>x</i> és <i>y</i> tilos.</li>
  <li>Teljesen fonetikus: egy betű, egy hang. Nincs néma betű, nincs helyesírási kivétel.</li>
  <li>Nincs igeragozás, névszóragozás, nyelvtani nem, sem tegezés/magázás. Minden fogalom változatlan <b>gyök</b>, amely mássalhangzóval kezdődik és végződik (<code>lern</code> = tanulás, <code>makin</code> = gép).</li>
  <li>A gyök elé illesztett rövid, mássalhangzó-magánhangzó szótagokból álló <b>blokk</b> adja meg a szerepét:
    <code>va lern</code> „tanul”, <code>teka lern</code> „a tananyagot”, <code>supe lern</code> „a tanuló”, <code>nilo lern</code> „az iskolában”.</li>
  <li>A hangsúly mindig a gyök első szótagjára esik, a blokkok hangsúlytalanok: <i>de-va START te-da-ka MA-kin</i>.</li>
  <li>Alany nélküli mondatban az alany „én”; <code>de</code> parancsmóddal „te”: <code>va konfirm .</code> „Megerősítem.”, <code>deva start tedaka makin .</code> „Indítsd el a gépet!”</li>
  <li>Az összetételek fej-végiek: az utolsó gyök a fő fogalom, az előzők szűkítik. <code>sol vid</code> (nap + látás) = napszemüveg.</li>
</ul>
<h4>Hatókör</h4>
<table><thead><tr><th>Célterület</th><th>Nem cél</th></tr></thead><tbody>
<tr><td>Determinisztikus gépvezérlés, automatizálás, robotika</td><td>Költészet, szólások, szójátékok</td></tr>
<tr><td>Hétköznapi kijelentések, kérdések és kérések (új a v1.6-ban)</td><td>Bárki anyanyelvének kiváltása</td></tr>
<tr><td>Determinisztikus LL(2) nyelvtan, ellenőrizhető AST és JSON</td><td>Valószínűségi, kétértelmű értelmezés</td></tr>
</tbody></table>`,
    },
    {
      id: 'phonology', title: '2. Hangok és írás',
      html: `
<p>Pontosan 23 ASCII kisbetű: 5 magánhangzó (a e i o u) és 18 mássalhangzó. Minden betűnek egyetlen, változatlan hangja van.</p>
{{alphabet}}
<h4>Hangsúly és írásmód</h4>
<ul>
  <li><b>Hangsúly</b>: a blokkok (<code>va</code>, <code>tedaka</code>) és a szerkezeti szavak (<code>ke</code>, <code>ze</code>, <code>ce</code>, <code>jo</code>) hangsúlytalanok; a főhangsúly minden gyök és számjegy-gyök első szótagjára esik (<i>START</i>, <i>MA-kin</i>, <i>KON-firm</i>, <i>PRIM</i>).</li>
  <li><b>Kisbetű</b>: a SEMA szöveg kisbetűs. Nagybetű és a záró ponton kívüli írásjel csak idézőjeles literálban állhat (<code>"config.yaml"</code>).</li>
  <li><b>Szóhatár</b>: a tokeneket egy szóköz választja el; beszédben rövid szünet. Egy blokk jelzői szóközzel is elválaszthatók (4.6).</li>
  <li><b>Mondatvég</b>: szóközzel elválasztott, önálló pont.</li>
</ul>
<h4>Akusztikai távolság</h4>
<ul>
  <li>Két azonos helyiértékű jelző nem különbözhet csupán egyetlen hangtani jegyben (nyelvállás, zöngésség vagy képzési hely).</li>
  <li>Az egyetlen kivételeket, a ke/ku és zo/ze párt, a helyzetük választja szét: a ke és a zo csak nyit, a ze csak zár, a ku mondatot nyit.</li>
  <li>Az ru az egyetlen r-rel, a hi az egyetlen h-val, a we az egyetlen w-vel kezdődő jelző.</li>
</ul>`,
    },
    {
      id: 'tokens', title: '3. Az öt tokentípus',
      html: `
<p>Minden token pusztán az alakja alapján, szótár nélkül besorolható.</p>
<table><thead><tr><th>Típus</th><th>Minta</th><th>Példák</th></tr></thead><tbody>
<tr><td>Blokk</td><td>Csak CV szótagok: <code>^([bcdfghjklmnprstvwz][aeiou])+$</code>. Mindig magánhangzóra végződik.</td><td><code>va</code> <code>pava</code> <code>tedaka</code> <code>rudeva</code></td></tr>
<tr><td>Gyök</td><td>Legalább 3 betű, mássalhangzóval kezdődik és végződik: <code>^[bcdfghjklmnprstvwz].*[bcdfghjklmnprstvwz]$</code></td><td><code>lern</code> <code>makin</code> <code>min</code> <code>prim</code></td></tr>
<tr><td>Szám</td><td>Számjegyek legfeljebb egy tizedesponttal, vagy kimondott számjegy-gyökök</td><td><code>3</code> <code>21.5</code> <i>dus prim dec pent</i></td></tr>
<tr><td>Literál</td><td>Idézőjeles szöveg, vagy <code>we</code> és <code>ze</code> közé zárt betűzés</td><td><code>"Anna"</code> <i>we kilo oskar ze</i></td></tr>
<tr><td>Mondatzáró</td><td>Önálló pont</td><td><code>.</code></td></tr>
</tbody></table>`,
    },
    {
      id: 'modifiers', title: '4. A 33 jelző és a blokkok',
      html: `
<p>Minden jelző egyetlen mássalhangzó-magánhangzó szótag; pontosan 33 különböző van. A jelzők blokkokká állnak össze; a nyolc szerkezeti szó önállóan áll.</p>
<h4>4.1 Névszói blokk: eset, [határozottság], [mennyiség], osztályozó</h4>
<p>Az eset és az osztályozó kötelező, a határozottság és a mennyiség elhagyható.</p>
{{mod:nom}}
<h4>4.2 Állítmányblokk: [ru] [idő] [aspektus] [mód] va</h4>
<p>A <code>va</code> kötelező, minden más elhagyható.</p>
{{mod:pred}}
<h4>4.3 Tulajdonságblokk: [ru] la</h4>
<p>Az állítmányt írja le (mód, sebesség, minőség), esetjelző nélkül: <code>la rapid</code> „gyorsan”, <code>rula bon</code> „nem jól”.</p>
{{mod:prop}}
<h4>4.4 Szerkezeti szavak</h4>
<p>Nyolc funkció hét hangalakkal: a <code>ku</code> önálló szóként eldöntendő kérdést nyit, névszói blokkon belül kérdő határozottság.</p>
{{mod:struct}}
<h4>4.5 Jelzősorrend a blokkon belül (új a v1.6-ban)</h4>
<ul>
  <li>Egy blokk jelzői <b>tetszőleges sorrendben</b> állhatnak. A <code>tedasa</code>, <code>tesada</code>, <code>datesa</code> és <code>sadate</code> ugyanaz a blokk.</li>
  <li>A blokk fajtáját a horgonya adja: <code>va</code> → állítmány, <code>la</code> → tulajdonság, esetjelző → névszó.</li>
  <li>Ez egyértelmű, mert egy blokkfajtán belül egyetlen szótag sem tartozik két helyiértékhez.</li>
  <li>Minden helyiérték legfeljebb egyszer tölthető ki (a <code>papava</code> hibás), és egy blokk nem keverheti a fajtákat (a <code>suva</code> hibás).</li>
  <li>Kiírásnál (visszaírás, fordítás, visszaolvasás) mindig a 4.1–4.3-ban látható kánoni sorrend szerepel.</li>
  <li>{{blockCount}}</li>
</ul>
<h4>4.6 Különírt jelzők (új a v1.6-ban)</h4>
<ul>
  <li>Egy blokk írható egy szóként vagy külön szótagokként: a <code>te da sa konekt</code>, a <code>teda sa konekt</code> és a <code>tedasa konekt</code> ugyanaz a frázis. A sorrend továbbra is szabad: <code>de va ru test</code> = <code>rudeva test</code>.</li>
  <li>Szabály: <b>egymás melletti CV szavak sorozata mindig egy blokk.</b> Ez egyértelmű, mert blokk után mindig gyök, szám vagy literál áll, így két blokk sosem kerül egymás mellé. A gyökök mássalhangzóra végződnek, ezért egy CV szó sosem gyök.</li>
  <li>A <code>ke hi zo ze ce jo we</code> szerkezeti szavak sosem jelzők, ezért mindig lezárják a sorozatot.</li>
  <li>A <code>ku</code> mindkettő lehet. <b>Mondat elején álló önálló <code>ku</code> mindig a kérdőszó</b>; máshol annak a blokknak a kérdő határozottsága, amelyben áll. A <code>ku su da pe …</code> eldöntendő kérdés; „melyik személy” jelentéshez mondat elején <code>su ku pe …</code> vagy <code>sukupe …</code> írandó.</li>
  <li>Kiírásnál minden blokk egy szóként jelenik meg (<code>te da sa</code> → <code>tedasa</code>).</li>
</ul>`,
    },
    {
      id: 'syntax', title: '5. Mondattan',
      html: `
<h4>Frázisok és összetételek</h4>
<ul>
  <li>Minden frázis blokkal kezdődik. Blokk nélküli, „csupasz” gyök szintaktikai hiba.</li>
  <li>Az összetétel fej-végi: a jobb szélső gyök a fej, az előzők szűkítik. <code>nilo buten lern</code> „a szép iskolában”, <code>tenuka sol vid</code> „egy napszemüveget”.</li>
  <li>A mutató-gyökök, <code>min</code> (én), <code>tun</code> (te) és <code>dit</code> (az, ő), soha nem részei többgyökű összetételnek.</li>
</ul>
<h4>Tagmondat és rejtett alany</h4>
<ul>
  <li>Egy tagmondatban pontosan egy állítmányblokk, legfeljebb egy <code>su</code> és legfeljebb egy <code>te</code> frázis van. A többi eset (ga fo ni vi di) ismétlődhet.</li>
  <li>A frázisok sorrendje szabad, mert a blokkok minden szerepet jelölnek.</li>
  <li>Nincs <code>su</code> és nincs <code>de</code>: az alany a beszélő. <code>va konfirm .</code> „Megerősítem.”</li>
  <li>Nincs <code>su</code>, de van <code>de</code>: az alany a megszólított. <code>deva start tedaka makin .</code> „Indítsd el a gépet!”</li>
  <li>A <code>di</code> birtokos frázis közvetlenül a birtokolt névszói frázis előtt áll: <code>dipe min sudaka makin va zen la rapid .</code> „Az én gépem gyors.”</li>
</ul>
<h4>Beágyazás, logika és kérdések</h4>
<ul>
  <li>A <code>ke … ze</code> állítmány után tartalmi mellékmondat (<code>va sav ke … ze</code> „Tudom, hogy …”), névszói frázis után vonatkozó mellékmondat, amely <code>dit</code>-tel utal vissza. <code>la</code> frázis után nem állhat.</li>
  <li>A <code>hi … ze</code> a feltételt fogja közre, utána pontosan egy következmény-egység áll; több tagmondatot <code>zo … ze</code> fog egybe.</li>
  <li>A <code>ce</code> (ÉS) erősebben köt, mint a <code>jo</code> (VAGY). Ha gyök, szám vagy literál követi őket, frázison belül kötnek (<code>tedaka makin ce serv</code>), egyébként tagmondatokat.</li>
  <li>A mondatkezdő <code>ku</code> (eldöntendő) és a névszói <code>ku</code> (kiegészítendő) soha nem áll ugyanabban a mondatban, a beágyazott tagmondatokat is beleértve.</li>
</ul>
<h4>Számok és literálok</h4>
<ul>
  <li>Összetételen belül a fej előtti szám darabszám, és egész kell legyen: <code>deva pren teka 3 leg .</code> „Végy el 3 könyvet!” A <i>teka 2.5 leg</i> hibás.</li>
  <li>Fejként, illetve elvont vagy helyet jelölő főnév után tizedes is állhat: <code>gasa 21.5</code>, <code>nilo kamer 3</code>.</li>
  <li>Kimondott számokhoz számjegy-gyökök kellenek; a <code>dec</code> a tizedesvessző: <i>dus prim dec pent</i> = 21,5.</li>
  <li>Literál (<code>"config.yaml"</code>, <i>we kilo oskar ze</i>) csak frázis feje (utolsó eleme) lehet.</li>
</ul>`,
    },
    {
      id: 'frame', title: '6. AST → JSON-keret',
      html: `
<p>Minden mondat determinisztikusan JSON-keretté fordul.</p>
<table><thead><tr><th>Mező</th><th>Típus</th><th>Forrás</th></tr></thead><tbody>
<tr><td>action</td><td>{head, modifiers}</td><td>Az állítmány feje és szűkítő gyökei</td></tr>
<tr><td>neg</td><td>boolean</td><td><code>ru</code> az állítmányblokkban</td></tr>
<tr><td>tense</td><td>"present" | "past" | "future"</td><td>na / pa / fu (alapból "present")</td></tr>
<tr><td>aspect</td><td>null | "progressive" | "perfect"</td><td>go / ja</td></tr>
<tr><td>mood</td><td>null | "can" | "must"</td><td>li / de</td></tr>
<tr><td>subject</td><td>objektum</td><td><code>su</code> frázis, vagy {"implicit": "speaker" | "addressee"}</td></tr>
<tr><td>object, to, from, at, with_tool</td><td>objektum | null</td><td>te, ga, fo, ni, vi frázisok</td></tr>
<tr><td>manner</td><td>{head, neg} | null</td><td><code>la</code> frázis</td></tr>
<tr><td>that</td><td>keret | null</td><td><code>ke … ze</code> az állítmány után</td></tr>
<tr><td>which, of</td><td>null (legfelső szinten)</td><td>Abba a névszói frázisba ágyazva, amelyhez tartoznak (v1.6)</td></tr>
<tr><td>is</td><td>{head, modifiers}</td><td>A névszói frázis feje</td></tr>
<tr><td>question</td><td>null | "yes_no" | "wh"</td><td>mondatkezdő ku / névszói ku</td></tr>
</tbody></table>
<h4>A v1.6 bővítései</h4>
<ul>
  <li>Ha egy eset többször szerepel (két <code>ni</code> frázis), a mező tömb lesz.</li>
  <li>Összekapcsolt tagmondatok: <code>{logic: "and" | "or", items}</code>. Feltétel: <code>{logic: "if", condition, then}</code>. Több mondat: keretek tömbje. A <code>zo … ze</code> nem hagy nyomot.</li>
  <li>Az <code>of</code> és a <code>which</code> abba a névszói frázisba kerül, amelyet módosít (<code>object.of</code>); a legfelső szintű <code>of</code>/<code>which</code> <code>null</code> marad.</li>
  <li>Frázison belüli felsorolás: az <code>is</code> értéke <code>{logic, items: [{head, modifiers}]}</code>.</li>
</ul>
<h4>1. példa: <code>rudeva start tedaka makin .</code></h4>
{{frame:rudeva start tedaka makin .}}
<h4>2. példa: <code>deva fiks tesa varm gasa 21.5 nilo kamer 3 .</code></h4>
{{frame:deva fiks tesa varm gasa 21.5 nilo kamer 3 .}}`,
    },
    {
      id: 'safety', title: '7. Biztonság és visszaolvasás',
      html: `
<ul>
  <li><b>Pozitív leállítás.</b> Vészleállításnál tilos tagadásra hagyatkozni: egy elveszett <code>ru</code> megfordítja a jelentést. A pozitív gyököt kell használni: <code>deva stop .</code></li>
  <li><b>Zárt hurkú visszaolvasás.</b> A gép visszafordíthatatlan műveletet soha nem hajt végre szó nélkül: a dekódolt parancsot a kezelő saját nyelvén visszaolvassa.</li>
  <li><b>Jóváhagyás vagy megszakítás.</b> A kezelő <code>va konfirm .</code> („Megerősítem.”) válasszal indítja, <code>deva stop .</code> („Állj!”) válasszal megszakítja, a légiforgalmi rádiózás AFFIRM / NEGATIVE gyakorlatához hasonlóan.</li>
  <li><b>Hibafelismerés.</b> A legtöbb egyszótagos tévesztés nem elemezhető blokkot vagy mondatot ad, így a rendszer elutasítja, nem hajtja végre.
    A v1.5 tévesztési adatai (418 érvényes blokk, 410 078 torzításból 0 észrevétlen, 91,3%, 62,5%) kötött jelzősorrendre vonatkoztak; a v1.6-hoz újra kell mérni őket.</li>
</ul>
<h4>Nyitott ellenőrzések</h4>
<ul>
  <li>Beszédfelismerési teszt legalább 10, különböző anyanyelvű beszélővel, csendben, 65 dB és 85 dB zajban.</li>
  <li>Tanulhatóság: két óra oktatás után 90% elsőre helyes mondat.</li>
  <li>Fordítás: 100 természetes nyelvű parancs érvényes SEMA-ra fordítása kötött dekódolással.</li>
</ul>`,
    },
    {
      id: 'grammar', title: '8. Formális nyelvtan (LL(2) EBNF)',
      html: `
<pre>Szoveg          ::= Mondat+
Mondat          ::= ["ku"] Kifejezes "."
Kifejezes       ::= EsTag ("jo" EsTag)*
EsTag           ::= Egyseg ("ce" Egyseg)*
Egyseg          ::= "zo" Kifejezes "ze"
                  | "hi" Kifejezes "ze" Egyseg
                  | Tagmondat
Tagmondat       ::= Frazis+
Frazis          ::= Blokk Felsorolas ["ke" Kifejezes "ze"]
Felsorolas      ::= Osszetetel (("ce" | "jo") Osszetetel)*
Osszetetel      ::= (Gyok | EgeszSzam)* (Gyok | Szam | Literal)
Blokk           ::= AllitmanyBlokk | TulajdonsagBlokk | NevszoiBlokk
AllitmanyBlokk  ::= tetszőleges sorrendben { ["ru"], [Ido], [Aspektus], [Mod], "va" }
TulajdonsagBlokk::= tetszőleges sorrendben { ["ru"], "la" }
NevszoiBlokk    ::= tetszőleges sorrendben { Eset, [Hatarozottsag], [Mennyiseg], Osztalyozo }
Eset            ::= "su" | "te" | "ga" | "fo" | "ni" | "vi" | "di"
Ido             ::= "na" | "pa" | "fu"
Aspektus        ::= "go" | "ja"
Mod             ::= "li" | "de"
Hatarozottsag   ::= "da" | "nu" | "ku"
Mennyiseg       ::= "mo" | "to"
Osztalyozo      ::= "ka" | "pe" | "sa" | "lo"
Gyok            ::= C (C | V)+ C
EgeszSzam       ::= Szamjegy+ | SzamjegyGyok+
Szam            ::= Szamjegy+ ["." Szamjegy+] | SzamjegyGyok+ ["dec" SzamjegyGyok+]
Literal         ::= '"' karakter* '"' | "we" token* "ze"</pre>
<p>A „tetszőleges sorrendben {…}” azt jelenti, hogy minden felsorolt elem legfeljebb egyszer szerepel (a szögletes zárójelesek elhagyhatók, a többi kötelező), bármilyen sorrendben. A kánoni sorrend a felsorolt. Egy blokk írható egy szóként vagy külön CV szótagokként; egymás melletti CV szavak mindig egy blokkot alkotnak (4.6).</p>
<h4>Környezetfüggő szabályok</h4>
<ol>
  <li>Egy tagmondatban pontosan egy állítmányblokk van.</li>
  <li>Egy tagmondatban legfeljebb egy <code>su</code> és legfeljebb egy <code>te</code> frázis van.</li>
  <li>A <code>di</code> frázist közvetlenül a módosított névszói frázis követi.</li>
  <li>Frázison belüli <code>ce</code>/<code>jo</code> csak gyök, szám vagy literál előtt; egyébként tagmondatokat köt.</li>
  <li><code>la</code> frázis után nem állhat <code>ke … ze</code>.</li>
  <li>A mutató-gyökök (<code>min</code>, <code>tun</code>, <code>dit</code>) nem állhatnak többgyökű összetételben.</li>
  <li>A fej előtti darabszám csak egész lehet.</li>
  <li>A mondatkezdő és a névszói <code>ku</code> kizárja egymást az egész mondatban.</li>
  <li>Blokkon belül minden helyiérték legfeljebb egyszer töltődik ki, és a blokknak pontosan egy fajtája van (új a v1.6-ban).</li>
</ol>
<h4>Megfelelőség</h4>
<ul>
  <li>Körbejárás: minden érvényes bemenetre a <code>parse(serialize(ast))</code> pontosan egyezik az <code>ast</code>-tal.</li>
  <li>A 10. fejezet érvényes mondatait el kell fogadni, a hibásakat el kell utasítani. A játszótér „Run self-test” gombja ezt ellenőrzi.</li>
</ul>`,
    },
    {
      id: 'lexicon', title: '9. Szókincs',
      html: `
<p>Minden gyök megfelel a C…C szabálynak (legalább 3 betű, mássalhangzóval kezdődik és végződik, nincs benne q/x/y), minden más gyöktől legalább 2 betűben különbözik, és egyetlen fogalmat jelöl. A v1.6-ban {{rootCount}} fogalmi gyök van (korlát: 300).</p>
<h4>Számjegy-gyökök</h4>
{{digits}}
<h4>Mutató-gyökök</h4>
{{deictics}}
<h4>Fogalmi gyökök</h4>
<p>Az osztály a gyök főnévi használatának szokásos osztályozója.</p>
{{lexicon}}`,
    },
    {
      id: 'examples', title: '10. Mintamondatok',
      html: `
<h4>Érvényes</h4>
{{valid}}
<h4>Elutasítandó</h4>
{{invalid}}`,
    },
  ],
};
