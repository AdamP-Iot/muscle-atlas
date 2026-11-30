import type { Group, GroupId } from '../data/types';
import type { Principle } from '../data/science';

export const CS_GROUPS: Record<GroupId, Pick<Group, 'name' | 'tagline' | 'overview' | 'keys'>> = {
  chest: {
    name: 'Prsa',
    tagline: 'Tlač a objímej: přitáhni paže přes tělo.',
    overview:
      'Velký sval prsní je vějíř: horní (klíční) vlákna vedou šikmo nahoru k rameni, dolní (hrudní) vlákna vedou napříč. Změníš úhel tlaku a změníš, která vlákna jsou v linii se zátěží. Kombinuj jeden tlak na šikmé lavici, jeden na rovné a jedno rozpažování s hlubokým protažením.',
    keys: ['Tlak na šikmé lavici pro horní část prsou', 'Jednoručky nebo stroj na rovné lavici pro střed a spodek', 'Rozpažování pro zatížené protažení', 'Lopatky dozadu a dolů v každém opakování'],
  },
  shoulders: {
    name: 'Ramena',
    tagline: 'Tři hlavy, tři směry.',
    overview:
      'Deltový sval má tři hlavy, které hýbou paží dopředu (přední), do strany (střední) a dozadu (zadní). Tlaky už trénují přední hlavu, takže většina lidí potřebuje přímý trénink jen pro střední a zadní: upažování a zadní rozpažování, ideálně dvakrát týdně.',
    keys: ['Střední ramena: upažování 2× týdně', 'Zadní ramena: zadní rozpažování a přítahy k obličeji', 'Přední ramena: pokryjí je tlaky', 'Lehké váhy, čistá technika, 12–20 opakování'],
  },
  back: {
    name: 'Záda',
    tagline: 'Vertikální tahy pro šířku, horizontální pro tloušťku.',
    overview:
      'Široký sval zádový a sval oblý velký táhnou paži dolů a dozadu: dávají šířku. Trapézy, rombické svaly a zadní ramena hýbou lopatkami: dávají tloušťku. Trénuj jeden vertikální tah (shyby / stahování kladky) a jeden až dva přítahy a nech lopatky volně pracovat v celém rozsahu.',
    keys: ['Vertikální tah: lokty k bokům', 'Přítahy: lopatky v protažení dopředu, nahoře dozadu', 'Přítahy k obličeji pro zadní ramena a rotátorovou manžetu', 'Zpevni střed těla, aby vzpřimovače držely záda neutrálně'],
  },
  biceps: {
    name: 'Biceps',
    tagline: 'Ohni loket, otoč dlaň nahoru.',
    overview:
      'Biceps ohýbá loket a otáčí předloktí dlaní nahoru; jeho dlouhá hlava vede i přes rameno. Sval pažní pod ním ohýbá loket v jakémkoli úchopu. Kombinuj zdvih s dlaní nahoru v protažené poloze (bayesiánský nebo na šikmé lavici) s kladivovým zdvihem v neutrálním úchopu.',
    keys: ['Zdvihy v protažení pro dlouhou hlavu', 'Kladivové zdvihy pro sval pažní a vřetenní pažní', 'Lokty v klidu, pomalá excentrická fáze', 'Trénink zad přidává nepřímý objem'],
  },
  triceps: {
    name: 'Triceps',
    tagline: 'Dvě třetiny tvé paže.',
    overview:
      'Triceps tvoří asi dvě třetiny objemu paže. Dlouhá hlava vede přes rameno a je protažená jen s paží nad hlavou, proto zařaď extenzi nad hlavou. Stahování kladky a tlaky pokryjí boční a střední hlavu.',
    keys: ['Nejdřív extenze nad hlavou (dlouhá hlava, protažení)', 'Stahování kladky pro boční hlavu', 'Tlaky dávají nepřímou práci', 'Každé opakování plně propnout'],
  },
  forearms: {
    name: 'Předloktí',
    tagline: 'Úchop, zápěstí a ohybač lokte, o kterém se nemluví.',
    overview:
      'Předloktí dostanou hodně práce z těžkých tahů a výdrží. Sval vřetenní pažní trénují kladivové zdvihy; ohybače a natahovače zápěstí můžeš doplnit lehkými zdvihy zápěstí s vyšším počtem opakování, když zaostává úchop nebo objem.',
    keys: ['Kladivové zdvihy pro sval vřetenní pažní', 'Zdvihy zápěstí dlaněmi nahoru i dolů, 15–25 opakování', 'Mrtvý tah bez trhaček, kdykoli to jde'],
  },
  core: {
    name: 'Břicho a střed těla',
    tagline: 'Ohni, otoč a odolej.',
    overview:
      'Přímý sval břišní ohýbá páteř, šikmé svaly ji otáčejí a uklánějí. Trénuj je se zátěží a progresí jako každý jiný sval: zkracovačky se zátěží, zvedání nohou s podsazením pánve a dřevorubce. Jestli je uvidíš, závisí na tělesném tuku, a ten řídí strava.',
    keys: ['Zatížená flexe páteře (zkracovačky na kladce)', 'Zvedání nohou: podsaď pánev', 'Rotace pro šikmé svaly', 'Břicho se dělá v posilovně, odhaluje se v kuchyni'],
  },
  legs: {
    name: 'Nohy a hýždě',
    tagline: 'Natahovače kolene, natahovače kyčle a lýtka.',
    overview:
      'Nohy mají čtyři úkoly: propnout koleno (čtyřhlavý sval), propnout kyčel (hýždě, zadní stehenní svaly, velký přitahovač), ohnout koleno (zadní stehenní svaly) a propnout chodidlo (lýtka). Dřep nebo hex osa plus rumunský mrtvý tah pokryjí většinu; předkopávání a zakopávání vsedě zaplní mezery, které vícekloubové cviky nechávají.',
    keys: ['Dřep / hex osa pro čtyřhlavý sval, hýždě a přitahovače', 'Rumunský mrtvý tah + zakopávání vsedě pro obě funkce zadních stehen', 'Předkopávání pro přímý sval stehenní', 'Lýtka: pauza v protažení'],
  },
};

export const CS_PROGRAM: Record<string, { day: string; title: string; cardio: string }> = {
  day1: { day: 'Pondělí', title: 'Záda a biceps', cardio: 'Chůze na pásu do kopce, sklon 12 %, 20 min' },
  day2: { day: 'Středa', title: 'Nohy a ramena', cardio: 'Regenerace: volitelně procházka nebo lehké kolo' },
  day3: { day: 'Pátek', title: 'Prsa a triceps', cardio: 'Plavání, asi 2 h po posilování (nebo později týž den)' },
};

export const CS_RULES = [
  { title: 'Rozcvička', text: '1–2 lehké série před prvním cvikem na každý sval.' },
  { title: 'Úsilí', text: 'Skonči 1–2 opakování před selháním; poslední série izolovaných cviků může jít do selhání.' },
  { title: 'Progrese', text: 'Když všechny série dosáhnou horní hranice opakování, příště přidej váhu.' },
  { title: 'Pauzy', text: '2–3 min u vícekloubových cviků, 1–2 min u izolovaných.' },
  { title: 'Odlehčení', text: 'Každých 6–8 týdnů jeden lehký týden s polovičním počtem sérií.' },
  { title: 'Výživa', text: 'Bílkoviny 1,6–2,2 g/kg denně, 7–9 h spánku, malý přebytek (+200–300 kcal) pro růst.' },
];

export const CS_PRINCIPLES: Record<string, Pick<Principle, 'title' | 'short' | 'body' | 'takeaway'>> = {
  tension: {
    title: 'Mechanické napětí',
    short: 'Svaly rostou, když vyvíjejí velkou sílu.',
    body:
      'Hlavním signálem k růstu je napětí ve svalových vláknech, když se stahují proti dostatečně těžké zátěži. Posledních pár opakování těžké série je chvíle, kdy pracuje nejvíc vláken najednou. Proto na úsilí záleží víc než na přesné váze na ose.',
    takeaway: 'Vyber zátěž, kterou ovládáš, a každou sérii dotáhni blízko k selhání.',
  },
  failure: {
    title: 'Trénuj blízko selhání',
    short: '0–3 opakování v rezervě je ideál.',
    body:
      'Série ukončené daleko od selhání budují méně svalů. Jít úplně do selhání není nutné a stojí víc únavy. Rozumný kompromis: u vícekloubových cviků skonči 1–2 opakování před selháním, izolované cviky můžeš dotáhnout do selhání.',
    takeaway: 'Když bys zvládl ještě 5 opakování, série se skoro nepočítala.',
  },
  volume: {
    title: 'Týdenní objem',
    short: '~10–20 těžkých sérií na sval za týden.',
    body:
      'Víc týdenních sérií přináší víc růstu, ale jen do určité míry a s klesajícím přínosem. Asi 10 těžkých sérií na sval týdně je solidní základ; pokročilí mohou těžit z víc, pokud stíhají regenerovat.',
    takeaway: 'Počítej těžké série na sval, ne cviky na den. Použij mapu objemu výše.',
  },
  frequency: {
    title: 'Frekvence',
    short: 'Každý sval zhruba dvakrát týdně.',
    body:
      'Trénink svalu dvakrát týdně obvykle vychází lépe než jednou, když se objem rozloží, hlavně proto, že série jsou čerstvější a kvalitnější. Proto se střední ramena a břicho objevují v programu ve dvou dnech.',
    takeaway: 'Velký týdenní objem rozděl do 2 tréninků.',
  },
  length: {
    title: 'Trénuj v protažení',
    short: 'Dlouhá délka svalu je silný podnět.',
    body:
      'Cviky, které zatěžují sval v protažené poloze, opakovaně vedou k většímu růstu: zakopávání vsedě oproti vleže, triceps nad hlavou oproti stahování kladky, hluboký rozsah oproti mělkému. Spodní část každého opakování kontroluj, neodrážej se z ní.',
    takeaway: 'Vybírej cviky, které jsou nejtěžší, když je sval dlouhý, a nikdy nevynechávej spodní polovinu.',
  },
  reps: {
    title: 'Počet opakování',
    short: '5–30 opakování funguje, když jsou série těžké.',
    body:
      'Těžké i lehké zátěže budují podobně svaly, když série končí blízko selhání. 6–12 opakování u vícekloubových cviků a 10–20 u izolovaných je prostě nejefektivnější a ke kloubům nejšetrnější střední cesta.',
    takeaway: 'Těžší pro vícekloubové cviky, lehčí pro malé svaly; společné je úsilí.',
  },
  overload: {
    title: 'Progresivní přetížení',
    short: 'Udělej o kousek víc než minule.',
    body:
      'Svaly se přizpůsobují nárokům, které na ně klademe, takže nároky musí časem růst: víc opakování se stejnou váhou, pak víc váhy. Používej dvojitou progresi: když každá série dosáhne horní hranice opakování, přidej zátěž.',
    takeaway: 'Zapisuj si tréninky. Co se měří, to se zlepšuje.',
  },
  recovery: {
    title: 'Regenerace a bílkoviny',
    short: 'Růst se děje mezi tréninky.',
    body:
      'Příjem bílkovin kolem 1,6 g na kg tělesné hmotnosti denně pokryje většinu lidí, jako bezpečný horní cíl až ~2,2 g/kg. Spi 7–9 hodin a pro nabírání svalů jez v malém přebytku. Odlehčený týden každých 6–8 týdnů smaže nahromaděnou únavu.',
    takeaway: 'Cvič, jez dost bílkovin, spi. Opakuj.',
  },
};
