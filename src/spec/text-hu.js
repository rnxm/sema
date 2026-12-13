// SEMA v2.0 specifikáció, magyar szöveg. Ugyanaz a tartalom, mint text-en.js; a {{helyőrzőket}}
// a src/ui/spec.js tölti ki az adatokból. Minden " ."-ra végződő <code> elemezhető (tests/spec.test.js).

export const SPEC_HU = {
  title: 'SEMA v2.1 specifikáció',
  lead: 'A v1.5 és az azóta elfogadott változások. A táblázatok az elemző adataiból készülnek.',
  chapters: [
    {
      id: 'changes', title: 'Mi változott a v2.1-ben és a v2.0-ban',
      html: `
<p><b>v2.1:</b> új írott forma, a SEMA-english, a SEMA-wire gyakorisági kódokkal rövidített változata (12. fejezet). Karaktert spórol, tokent nem.</p>
<h4>v2.0</h4>
<p>A v2.0-tól a SEMA MI-ügynökök közötti üzenetnyelvként is használható: olyan determinisztikus, mint a JSON, és kevesebb tokenbe kerül, mint az angol.</p>
<ul>
  <li><b>Két felszíni forma, egy nyelvtan.</b> A SEMA-voice a v1.6 beszélt formája. A SEMA-wire tömör írott forma ügynököknek. Mindkettő ugyanarra a szintaxisfára elemződik, és átalakíthatók egymásba (11. fejezet).</li>
  <li><b>Wire szókincs.</b> Minden fogalmi gyöknek van wire szava: egy angol szótő, amely a gyakori LLM-tokenizálókban egyetlen token (<code>makin</code> → <code class="wire">machine</code>). Minden más kisbetűs szó nyitott osztályú gyök.</li>
  <li><b>Értékek.</b> Negatív számok és kitevők (<code>-5</code>, <code>1.5e3</code>; kimondva <i>negat pent</i>), hivatkozás korábbi üzenetre (<code>#12</code>) és beágyazott JSON-érték (3. és 5. fejezet).</li>
  <li><b>Összehasonlítás.</b> Hat gyök: <code>mazor subor mazeg meneg bilanc dispar</code> (&gt; &lt; ≥ ≤ = ≠), wire formában <code class="wire">gt lt ge le eq ne</code> (5. fejezet).</li>
  <li><b>Hatóköri szabály.</b> A tagadás, a kvantorok és a <code>ku</code> a tagmondatban utánuk következő részre hatnak (5. fejezet).</li>
  <li><b>Ügynökkeret.</b> Ritka, típusos JSON-keret JSON Schemával, és leképezés eszközhívásokra (11.4).</li>
  <li><b>Mérés.</b> 60 tipikus ügynöküzeneten a SEMA-wire 9%-kal kevesebb tokent használ, mint a tömör angol, és 46%-kal kevesebbet, mint a kézzel írt, tömörített JSON (o200k és cl100k, <code class="wire">npm run bench</code>).</li>
</ul>
<h4>Változások a v1.6-ban</h4>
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
<p>Minden voice token pusztán az alakja alapján, szótár nélkül besorolható. (A wire forma helyette a funkciószavak zárt listáját használja, 11. fejezet.)</p>
<table><thead><tr><th>Típus</th><th>Minta</th><th>Példák</th></tr></thead><tbody>
<tr><td>Blokk</td><td>Csak CV szótagok: <code>^([bcdfghjklmnprstvwz][aeiou])+$</code>. Mindig magánhangzóra végződik.</td><td><code>va</code> <code>pava</code> <code>tedaka</code> <code>rudeva</code></td></tr>
<tr><td>Gyök</td><td>Legalább 3 betű, mássalhangzóval kezdődik és végződik: <code>^[bcdfghjklmnprstvwz].*[bcdfghjklmnprstvwz]$</code></td><td><code>lern</code> <code>makin</code> <code>min</code> <code>prim</code></td></tr>
<tr><td>Szám</td><td>Számjegyek elöl opcionális mínusszal, legfeljebb egy tizedesponttal és opcionális kitevővel; vagy kimondott számjegy-gyökök</td><td><code>3</code> <code>21.5</code> <code>-5</code> <code>1.5e3</code> <i>dus prim dec pent</i></td></tr>
<tr><td>Literál</td><td>Idézőjeles szöveg, vagy <code>we</code> és <code>ze</code> közé zárt betűzés</td><td><code>"Anna"</code> <i>we kilo oskar ze</i></td></tr>
<tr><td>JSON-érték (v2.0)</td><td>Soron belül írt JSON-objektum vagy -tömb. A literálhoz hasonlóan csak frázis feje lehet.</td><td><code>{"retries":3}</code></td></tr>
<tr><td>Hivatkozás (v2.0)</td><td><code>#</code>, utána betűk, számjegyek, <code>_ . -</code>: korábbi üzenet vagy ismert entitás</td><td><code>#12</code> <code>#run-7</code></td></tr>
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
  <li>Kimondott számokhoz számjegy-gyökök kellenek; a <code>dec</code> a tizedesvessző: <i>dus prim dec pent</i> = 21,5. Az elöl álló <code>negat</code> negatívvá teszi a számot: <i>negat pent</i> = -5 (v2.0).</li>
  <li>Kitevő (<code>1.5e3</code>) csak írásban létezik.</li>
  <li>Literál (<code>"config.yaml"</code>, <i>we kilo oskar ze</i>) és JSON-érték csak frázis feje (utolsó eleme) lehet.</li>
</ul>
<h4>Összehasonlítás (v2.0)</h4>
<p>Az összehasonlítás állítmány: az alanyt veti össze a tárggyal. <code>hi susa power va mazor teka 90 ze deva stop tetosa task .</code> „Ha a teljesítmény 90 fölött van, állíts le minden feladatot.”</p>
<table><thead><tr><th>Gyök</th><th>Wire</th><th>Jelentés</th></tr></thead><tbody>
<tr><td><code>mazor</code></td><td><code class="wire">gt</code></td><td>nagyobb, mint</td></tr>
<tr><td><code>subor</code></td><td><code class="wire">lt</code></td><td>kisebb, mint</td></tr>
<tr><td><code>mazeg</code></td><td><code class="wire">ge</code></td><td>legalább</td></tr>
<tr><td><code>meneg</code></td><td><code class="wire">le</code></td><td>legfeljebb</td></tr>
<tr><td><code>bilanc</code></td><td><code class="wire">eq</code></td><td>egyenlő</td></tr>
<tr><td><code>dispar</code></td><td><code class="wire">ne</code></td><td>nem egyenlő</td></tr>
</tbody></table>
<h4>Hatókör (v2.0)</h4>
<ul>
  <li><b>Lineáris hatókör.</b> A <code>ru</code>, a <code>mo</code> és <code>to</code> kvantor, a <code>nu</code> és <code>ku</code> határozószó a tagmondatban mindarra hat, ami utánuk jön, és semmire, ami előttük áll.</li>
  <li><code>rudeva delet tenuka fail .</code> „Ne törölj egyetlen fájlt se.” <code>rudeva delet tetoka fail .</code> „Ne töröld az összes fájlt” (néhány törölhető).</li>
  <li>Egy <code>ke … ze</code>, <code>hi … ze</code> vagy <code>zo … ze</code> tagmondat saját hatókör: a kinti operátorok nem hatnak bele, a bentiek nem hatnak ki.</li>
  <li>A <code>ce</code> erősebben köt, mint a <code>jo</code>; a <code>hi … ze</code> pontosan egy egységre vonatkozik (5. fejezet, változatlan).</li>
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
Osszetetel      ::= (Gyok | EgeszSzam | Hivatkozas)* (Gyok | Szam | Literal | Hivatkozas)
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
EgeszSzam       ::= ["-"] Szamjegy+ | ["negat"] SzamjegyGyok+
Szam            ::= ["-"] Szamjegy+ ["." Szamjegy+] [("e" | "E") ["+" | "-"] Szamjegy+]
                  | ["negat"] SzamjegyGyok+ ["dec" SzamjegyGyok+]
Literal         ::= '"' karakter* '"' | "we" token* "ze" | Json
Json            ::= JSON-objektum vagy -tömb (RFC 8259)
Hivatkozas      ::= "#" (betű | számjegy | "_" | "." | "-")+</pre>
<p>Hivatkozás állhat bárhol, ahol gyök; JSON-érték, mint minden literál, csak fejként.</p>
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
    {
      id: 'wire', title: '11. SEMA-wire: írott forma MI-ügynököknek',
      html: `
<p>A SEMA-wire a SEMA tokeneket olvasó és író gépeknek szánt írott formája. Nyelvtana és szintaxisfája ugyanaz, mint a beszélt SEMA-é (SEMA-voice), három különbséggel: a jelzők külön szavak, az alapértékek elhagyhatók, a gyököket angol szótövek jelölik. Minden üzenetnek továbbra is pontosan egy elemzése van.</p>
<table><thead><tr><th>Voice</th><th>Wire</th></tr></thead><tbody>
<tr><td><code>deva start tedaka makin .</code></td><td><code class="wire">de start da machine</code></td></tr>
<tr><td><code>rudeva delet tenuka fail .</code></td><td><code class="wire">ru de delete nu file</code></td></tr>
<tr><td><code>hi susa power va mazor teka 90 ze deva stop tetosa task .</code></td><td><code class="wire">hi power gt 90 ze de stop to task</code></td></tr>
<tr><td><code>va konfirm .</code></td><td><code class="wire">confirm</code></td></tr>
</tbody></table>
<h4>11.1 Szavak</h4>
<ul>
  <li>A <b>funkciószavak</b> zárt listát alkotnak: a jelzők <code class="wire">su te ga fo ni vi di da nu ku mo to ka pe sa lo na pa fu go ja li de va ru la</code>, a szerkezeti szavak <code class="wire">ke ze hi zo ce jo</code> és az összehasonlítások <code class="wire">gt lt ge le eq ne</code>. A <code>we</code> foglalt (a betűzés csak beszélt formában létezik).</li>
  <li><b>Minden más kisbetűs szó gyök.</b> A listázott wire szó (11.6) a voice gyökét jelenti; minden más szó <b>nyitott osztályú gyök</b> a szokásos jelentésével (<code class="wire">summarize</code>). Nyitott gyöknek nincs voice alakja, hacsak nem érvényes, foglalatlan voice gyök.</li>
  <li><code>-</code> jellel összekötött gyökök egy összetételt alkotnak: <code class="wire">sun-glass</code>. Több gyökből álló igét így kell írni.</li>
  <li><b>Értékek</b>: számok (<code>-5</code>, <code>1.5e3</code>), hivatkozások (<code>#12</code>), JSON (<code>{"retries":3}</code>), idézőjeles szöveg (<code>"two words"</code>) és <b>csupasz azonosítók</b>: nagybetűt, számjegyet, <code>. _ / : @ +</code> vagy <code>-</code> jelet tartalmazó szó idézőjel nélküli literál (<code>config.yaml</code>, <code>Anna</code>, <code>/tmp/out.csv</code>).</li>
  <li><b>Sortörés</b> vagy önálló <code>.</code> zárja az üzenetet.</li>
</ul>
<h4>11.2 Szegmensek</h4>
<p>A tagmondat szegmensek sora. A szegmens jelzők sora és utána az értéke. A jelzők döntik el a szegmens szerepét:</p>
<table><thead><tr><th>Jelzők</th><th>Szegmens</th><th>Példa</th></tr></thead><tbody>
<tr><td>esetjelző (su te ga fo ni vi di)</td><td>az az eset</td><td><code class="wire">de copy app.py ga staging server</code></td></tr>
<tr><td>la, ru la</td><td>tulajdonság</td><td><code class="wire">server va be la down</code></td></tr>
<tr><td>va, ru, idő, aspektus, mód vagy összehasonlító szó</td><td>állítmány: a következő szó az ige</td><td><code class="wire">task 42 pa fail</code></td></tr>
<tr><td>nincs, vagy csak da nu ku mo to ka pe sa lo</td><td>helyzeti: az ige előtt alany, utána tárgy</td><td><code class="wire">anna-bot va send report</code></td></tr>
</tbody></table>
<ul>
  <li>Ha a tagmondatban nincs állítmányjelző és összehasonlítás, <b>az első jelző nélküli szó az ige</b>: <code class="wire">test file</code> „tesztelem a fájlt”, <code class="wire">confirm</code> „megerősítem”. Ha az alany áll elöl, az ige kapjon jelzőt: <code class="wire">build va pass</code>.</li>
  <li>Az <b>ige egy szó</b> (vagy egy kötőjeles összetétel). Az utána jövő szavak a tárgyat kezdik: <code class="wire">de start machine</code>.</li>
  <li>Jelző nélkül egymást követő értékek <b>egy összetételt</b> alkotnak, a fej a végén, mint a voice formában: <code class="wire">de set temperature ga -5 ni room 3</code>.</li>
  <li>Az <b>osztályozó</b> elhagyható; alapértéke a frázis utolsó szótári gyökének szokásos osztálya (ha nincs, dolog). A <b>határozottság</b> íratlanul meghatározatlan.</li>
  <li><code class="wire">ce</code> vagy <code class="wire">jo</code> után az érték a frázist folytatja (<code class="wire">de stop machine ce server</code>); a jelző új tagmondatot kezd (<code class="wire">de stop machine ce de start server</code>). Ezért ce/jo után a tagmondatnak jelzővel kell kezdődnie: <code class="wire">confirm ce su task 42 va be la done</code>.</li>
  <li>Mondat elején álló magányos <code class="wire">ku</code> eldöntendő kérdést nyit (<code class="wire">ku backup pa finish</code>). Más jelző után a <code class="wire">ku</code> jelentése „melyik” (<code class="wire">su ku pe be pa write app.py</code>), mint a voice 4.6-ban.</li>
</ul>
<h4>11.3 Átalakítás</h4>
<ul>
  <li>Voice → wire mindig lehetséges és veszteségmentes, kivéve, hogy a kimondott számjegyek és betűzések számjegyként és idézett szövegként íródnak.</li>
  <li>Wire → voice akkor lehetséges, ha minden gyök szótári gyök vagy érvényes voice gyök.</li>
  <li>A kimenet kánoni: a jelzők a 4. fejezet sorrendjében, az osztályozó csak ha eltér az alapértéktől, az esetjelző elhagyva, ahol a helyzet megmondja.</li>
</ul>
<h4>11.4 Ügynökkeret és eszközhívások</h4>
<p>Az ügynökkeret a 6. fejezet végrehajtási keretének tömör változata: a null, hamis és alapértékek kimaradnak, a gyökök wire szavak, a számok JSON-számok, a beágyazott JSON értelmezve kerül be, az egyrészes érték skalár, a <code class="wire">task 42</code> pedig <code>{"task": 42}</code> lesz. JSON Schema: <code>src/agent/schema.js</code>.</p>
{{agentFrame:hi cpu load gt 90 ze de stop to task}}
<p>A kérés eszközhívásra képezhető: a cselekvés az eszköz neve, a többi mező az argumentumai, a keret mezőin kívüli argumentumok egy JSON-értékként a <code class="wire">vi</code> mezőben utaznak: <code class="wire">de repeat task 42 vi {"delay_min":5}</code> ↔ <code>{"name":"repeat","arguments":{"object":{"task":42},"with_tool":{"delay_min":5}}}</code>.</p>
<h4>11.5 Tokenköltség</h4>
<p>Mérve az <code class="wire">npm run bench</code> paranccsal a <code>bench/corpus.js</code> 60 üzenetén (o200k; a cl100k 1%-on belül):</p>
<table><thead><tr><th>Forma</th><th>Token</th><th>Angolhoz képest</th></tr></thead><tbody>
<tr><td>Angol, tömör</td><td>499</td><td>0%</td></tr>
<tr><td>JSON, kézzel írt, tömörített</td><td>843</td><td>+69%</td></tr>
<tr><td>SEMA-wire</td><td>456</td><td>−9%</td></tr>
</tbody></table>
<p>Minden wire szó és funkciószó a kezdő szóközzel együtt egyetlen token az o200k és cl100k tokenizálóban (<code class="wire">npm run bench -- --check</code>). A Claude-tokenizáló API-kulccsal mérhető.</p>
<h4>11.6 Wire szavak</h4>
{{wireWords}}`,
    },
    {
      id: 'english', title: '12. SEMA-english: gyakorisági kódokkal rövidített wire',
      html: `
<p>A SEMA-english olyan SEMA-wire, amelyben a leggyakoribb elemeket rövid kódok helyettesítik, mint egy gyorsírásban. Ugyanarra a szintaxisfára elemződik. A dekódolás szóról szóra visszabontja SEMA-wire-ra, ezért determinisztikus marad.</p>
<table><thead><tr><th>Wire</th><th>SEMA-english</th></tr></thead><tbody>
<tr><td><code class="wire">ru de delete nu file</code></td><td><code>i delete h file</code></td></tr>
<tr><td><code class="wire">hi da power gt 90 ze de stop to task</code></td><td><code>hi d power gt 90 ze a stop to task</code></td></tr>
<tr><td><code class="wire">de wait ce su me va be la busy</code></td><td><code>a wait ce j n e m g busy</code></td></tr>
</tbody></table>
<h4>12.1 Szabályok</h4>
<ul>
  <li><b>Egy magányos kisbetű mindig kód.</b> Az <code>a</code>–<code>j</code> a SEMA-wire üzenetek 10 leggyakoribb jelzősorát jelöli; a <code>k</code>–<code>z</code> azt a 16 SEMA-wire szót, amely az angolban a leggyakoribb. A jelzőkódok és a szókódok sosem osztoznak betűn, így egy kód jelentése nem függ a helyétől.</li>
  <li><b>Nincs kétbetűs kód.</b> A két betű jelző. A ritkább szavak saját betűikből képzett hárombetűs kódot kapnak (<code>rit</code> = right), vagy megtartják a wire alakjukat.</li>
  <li>A jelzőkód egy teljes jelzősort helyettesít: <code>i</code> = <code class="wire">ru de</code>. A kód nélküli jelzősor wire jelzőkkel íródik.</li>
  <li>Minden más úgy íródik, mint a SEMA-wire-ban: a többi jelző és szó, számok, hivatkozások, idézett szöveg, JSON. A nagybetűs szavak literálok, így a <code>Table</code> a „Table” név, nem kód.</li>
  <li>Kóddal azonos alakú szónak nincs SEMA-english alakja; írd SEMA-wire-ban, vagy idézőjelben literálként.</li>
</ul>
<h4>12.2 A kódok kiválasztása</h4>
<ul>
  <li>A jelzősorok sorrendje a benchmark-korpuszban és a mintamondatokban (wire formában) mért gyakoriságuk.</li>
  <li>A szavak sorrendje az angol szógyakoriság (wordfreq, Zipf-skála). Hárombetűs kód csak akkor kerül be, ha a kezdő szóközzel együtt egy token az o200k és cl100k tokenizálóban, és nem gyakori angol szó, így egy kód sosem kerül több tokenbe, mint a szava.</li>
  <li>A táblázatokat a <code>scripts/english-codes.py</code> készíti.</li>
</ul>
<h4>12.3 Költség</h4>
<p>A 60 benchmark-üzeneten a SEMA-english 455 tokent használ (wire: 456, angol: 499) és 1662 karaktert (wire: 1836, angol: 2035). A gyakori szavak és jelzők már eleve egy tokenek, ezért a kódok karaktert spórolnak (a wire-hoz képest 9%-ot, az angolhoz képest 18%-ot), tokent nem.</p>
<h4>12.4 Jelzőkódok</h4>
{{englishFlags}}
<h4>12.5 Szókódok</h4>
{{englishWords}}`,
    },
  ],
};
