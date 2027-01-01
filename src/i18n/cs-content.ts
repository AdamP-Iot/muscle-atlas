import type { Group, GroupId } from '../data/types';
import type { Principle } from '../data/science';

export const CS_GROUPS: Record<GroupId, Pick<Group, 'name' | 'tagline' | 'overview' | 'keys'>> = {
  chest: {
    name: 'Prsa',
    tagline: 'Prsní sval táhne paži dopředu a přes tělo.',
    overview:
      'Velký sval prsní má tvar vějíře: horní (klíční) vlákna vedou šikmo nahoru k rameni, dolní (hrudní) vedou napříč. Sklon lavice rozhoduje, která z nich dostanou víc zátěže. Na celá prsa stačí jeden tlak na šikmé lavici, jeden na rovné a jedno rozpažování.',
    keys: ['Tlak na šikmé lavici na horní část prsou', 'Jednoručky nebo stroj na rovné lavici na střed a spodek', 'Rozpažování do hlubokého protažení', 'Lopatky při každém opakování dozadu a dolů'],
  },
  shoulders: {
    name: 'Ramena',
    tagline: 'Přední, střední a zadní část deltového svalu hýbou paží každá jiným směrem.',
    overview:
      'Přední hlava zvedá paži dopředu, střední do strany a zadní ji táhne dozadu. Přední hlavu trénují už tlaky, takže většině lidí stačí přidat cviky na střední a zadní: upažování a zadní rozpažování.',
    keys: ['Střední delty: upažování', 'Zadní delty: zadní rozpažování a přítahy lana k obličeji', 'Přední delty: stačí jim tlaky', 'Taková váha, se kterou dáš 12–20 čistých opakování'],
  },
  back: {
    name: 'Záda',
    tagline: 'Široký sval zádový táhne paži dolů, trapézy a rombické svaly stahují lopatky dozadu.',
    overview:
      'Široký sval zádový a sval oblý velký táhnou paži dolů a dozadu a rozšiřují záda. Trapézy a rombické svaly hýbou lopatkami, zadní delty táhnou paži dozadu a společně dávají zádům tloušťku. Zařaď jeden vertikální tah (shyby nebo stahování kladky) a jeden až dva přítahy. Lopatky nech pracovat v celém rozsahu.',
    keys: ['Vertikální tah: lokty táhni k bokům', 'Přítahy: v protažení pusť lopatky dopředu, na konci je stáhni dozadu', 'Přítahy lana k obličeji na zadní delty a rotátorovou manžetu', 'Zpevni břicho, ať udržíš rovná záda'],
  },
  biceps: {
    name: 'Biceps',
    tagline: 'Biceps ohýbá loket a otáčí dlaň nahoru. Sval pažní pod ním loket jen ohýbá.',
    overview:
      'Obě hlavy bicepsu vedou i přes rameno, takže jejich protažení záleží na poloze paže. Sval pažní ohýbá loket v každém úchopu. Na oba svaly stačí jeden zdvih s dlaní nahoru a jeden kladivový.',
    keys: ['Jeden zdvih s dlaní nahoru (bayesiánský, na šikmé nebo na Scottově lavici)', 'Kladivové zdvihy na sval pažní a vřetenní pažní', 'Lokty v klidu, spouštěj pomalu', 'Přítahy a stahování kladky počítej jako půl série'],
  },
  triceps: {
    name: 'Triceps',
    tagline: 'Triceps natahuje loket a tvoří o něco víc než polovinu svalů paže.',
    overview:
      'Dlouhá hlava vede i přes rameno a úplně se protáhne jen s paží nad hlavou, proto zařaď extenze nad hlavou. Ve srovnání z roku 2023 po nich triceps narostl víc než po stejném cviku s paží u těla. Boční a střední hlavu trénují stahování kladky a tlaky.',
    keys: ['Začni extenzemi nad hlavou', 'Přidej stahování kladky', 'Tlaky počítej jako půl série', 'Loket při každém opakování úplně propni'],
  },
  forearms: {
    name: 'Předloktí',
    tagline: 'Svaly předloktí drží činku a hýbou zápěstím. Sval vřetenní pažní navíc ohýbá loket.',
    overview:
      'Dost práce dostanou už při těžkých tazích a držení činek. Sval vřetenní pažní trénují kladivové zdvihy. Když ti zaostává úchop nebo objem předloktí, přidej zdvihy zápěstí s lehkou váhou a vysokým počtem opakování.',
    keys: ['Kladivové zdvihy na sval vřetenní pažní', 'Zdvihy zápěstí dlaněmi nahoru i dolů, 15–25 opakování', 'Mrtvý tah bez trhaček, dokud osu udržíš'],
  },
  core: {
    name: 'Břicho a střed těla',
    tagline: 'Přímý sval břišní ohýbá trup dopředu, šikmé svaly ho otáčejí a uklánějí.',
    overview:
      'Břicho trénuj se zátěží jako každý jiný sval: zkracovačky na kladce, zvedání nohou s podsazením pánve a dřevorubec. Jestli je vidět, záleží hlavně na tělesném tuku, tedy na tom, co jíš.',
    keys: ['Zkracovačky na kladce se zátěží', 'Zvedání nohou s podsazením pánve nahoře', 'Dřevorubec na šikmé svaly', 'O tom, jestli je břicho vidět, rozhoduje tělesný tuk'],
  },
  legs: {
    name: 'Nohy a hýždě',
    tagline: 'Kvadricepsy natahují koleno, hýždě a hamstringy kyčel a lýtka zvedají patu.',
    overview:
      'Většinu nohou pokryje dřep nebo tah s hex osou a k tomu rumunský mrtvý tah. V desetitýdenní studii ale po dřepech nenarostl přímý sval stehenní ani hamstringy, proto přidej předkopávání a zakopávání vsedě.',
    keys: ['Dřep nebo hex osa na kvadricepsy, hýždě a přitahovače', 'Rumunský mrtvý tah a zakopávání vsedě na hamstringy', 'Předkopávání na přímý sval stehenní', 'Lýtka: dole v protažení vydrž'],
  },
};

export const CS_PROGRAM: Record<string, { day: string; title: string; cardio: string }> = {
  day1: { day: 'Pondělí', title: 'Záda a biceps', cardio: 'Chůze na pásu do kopce, sklon 12 %, 20 min' },
  day2: { day: 'Středa', title: 'Nohy a ramena', cardio: 'Regenerace: když chceš, procházka nebo lehké kolo' },
  day3: { day: 'Pátek', title: 'Prsa a triceps', cardio: 'Plavání, aspoň 6 h po posilování nebo jiný den' },
};

export const CS_RULES = [
  { title: 'Rozcvička', text: '1–2 lehké série před prvním cvikem na každý sval.' },
  { title: 'Úsilí', text: 'Skonči 1–2 opakování před selháním. Poslední série izolovaného cviku může jít až do selhání.' },
  { title: 'Progrese', text: 'Když ve všech sériích dáš horní hranici opakování, příště přidej váhu.' },
  { title: 'Pauzy', text: '2–3 min u vícekloubových cviků, asi 1,5 min u izolovaných.' },
  { title: 'Odlehčení', text: 'Když se zasekneš nebo jsi unavený, obvykle po 6–8 týdnech: stejné dny, poloviční počet sérií.' },
  { title: 'Výživa', text: 'Bílkoviny 1,6–2,2 g/kg denně, 7–9 h spánku a pro růst malý přebytek (+200–300 kcal).' },
];

export const CS_PRINCIPLES: Record<string, Pick<Principle, 'title' | 'short' | 'body' | 'takeaway'>> = {
  tension: {
    title: 'Mechanické napětí',
    short: 'Svalová vlákna rostou, když tvrdě pracují proti zátěži.',
    body:
      'Hlavní podnět k růstu je napětí ve svalových vláknech, když se stahují proti zátěži. V posledních opakováních těžké série pracuje nejvíc vláken najednou, takže na úsilí záleží víc než na přesné váze na ose.',
    takeaway: 'Vezmi váhu, kterou máš pod kontrolou, a každou sérii dotáhni blízko k selhání.',
  },
  failure: {
    title: 'Trénuj blízko selhání',
    short: 'Většinu sérií ukonči s 0–3 opakováními v rezervě.',
    body:
      'Po sériích ukončených daleko od selhání svaly rostou míň, ale až do selhání chodit nemusíš. V osmitýdenní studii s trénovanými lidmi narostly kvadricepsy stejně, i když série skončila 1–2 opakování předem, a únava byla menší. Rozumné je nechat si u vícekloubových cviků 1–2 opakování v rezervě a do selhání jít jen v poslední sérii izolovaného cviku.',
    takeaway: 'Když ti na konci série zbývá ještě 5 opakování, příště přidej váhu nebo opakování.',
  },
  volume: {
    title: 'Týdenní objem',
    short: 'Asi 10–20 těžkých sérií na sval týdně.',
    body:
      'Víc sérií týdně znamená větší růst, ale každá další přidá míň. Dobrý začátek je kolem 10 těžkých sérií na sval týdně. Přehled studií na mladých trénovaných mužích doporučuje 12–20. Pár svalů je v plánu těsně pod deseti. I míň sérií funguje, jen sval roste o něco pomaleji.',
    takeaway: 'Počítej těžké série na každý sval. U plánu výše už jsou sečtené.',
  },
  frequency: {
    title: 'Frekvence',
    short: 'Do dvou tréninků týdně se série vejdou snáz.',
    body:
      'Na počtu sérií za týden záleží víc než na tom, do kolika dnů je rozdělíš. Dva tréninky pomůžou hlavně tehdy, když je sérií tolik, že by ty poslední už stály za málo. V tomhle plánu mají boční a zadní ramena a břicho přímou práci ve dvou dnech, většina ostatních svalů v jednom.',
    takeaway: 'Když na jeden sval vychází víc než asi 10 těžkých sérií za den, přesuň část na jiný den.',
  },
  length: {
    title: 'Rozsah a protažení',
    short: 'Zátěž v protažení některým svalům pomáhá.',
    body:
      'Některé cviky, které zatěžují sval v protažení, vedly k většímu růstu: zakopávání vsedě oproti vleže, triceps nad hlavou oproti paži u těla, výpony ve stoje oproti vsedě (u dvojhlavého svalu lýtkového) a hluboké dřepy oproti polovičním (u hýždí). Jinde to rozdíl neudělalo, třeba u bicepsových zdvihů, upažování nebo dřepů na kvadricepsy. U trénovaných lidí vyšla podobně i částečná opakování v protažení a plný rozsah.',
    takeaway: 'Cvič v plném rozsahu a protažení nezkracuj.',
  },
  reps: {
    title: 'Počet opakování',
    short: 'Svaly rostou po pěti i po třiceti opakováních, když je série těžká.',
    body:
      'Těžká i lehká váha přidá podobně svalů, když série končí blízko selhání. Na maximální sílu jsou lepší těžké váhy. 6–12 opakování u vícekloubových cviků a 10–20 u izolovaných je praktický střed: váhy se dají zvládnout a série se nevlečou.',
    takeaway: 'Na vícekloubové cviky ber těžší váhy, na malé svaly lehčí, a makej v obou případech.',
  },
  overload: {
    title: 'Progresivní přetížení',
    short: 'Jak sílíš, přidávej opakování nebo váhu.',
    body:
      'Svaly se přizpůsobí tomu, co po nich chceš, takže zátěž musí časem růst. V osmitýdenní studii fungovalo přidávání opakování i přidávání váhy. Tenhle plán používá dvojitou progresi: přidávej opakování, dokud ve všech sériích nedáš horní hranici, a pak přidej váhu.',
    takeaway: 'Zapisuj si váhy a opakování, ať víš, co máš příště překonat.',
  },
  recovery: {
    title: 'Regenerace a bílkoviny',
    short: 'Jez dost bílkovin a spi 7–9 hodin.',
    body:
      'Kolem 1,6 g bílkovin na kilo tělesné váhy denně stačí většině lidí. Někdo jde pro jistotu až na 2,2 g/kg, ale nutné to není. Spi 7–9 hodin, a když chceš nabírat, jez o trochu víc, než spálíš. Siloví sportovci a kulturisté v jednom průzkumu zařazovali lehčí týden zhruba po 5–6 týdnech, aby zvládli únavu. V kontrolované studii týden úplného volna žádné svaly nepřidal, takže ho ber jako odpočinek.',
    takeaway: 'Při 75 kg tělesné váhy je 1,6 g/kg celkem 120 g bílkovin denně.',
  },
};
