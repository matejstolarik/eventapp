# 094: Prieskum alternatívnych kultúrnych podnikov (divadlo, performance, kultúrne centrá)

## Zadanie

Zadal: hlavný chat (Matej), 2026-12-04. **Len prieskum** – žiadne adaptéry, `venues.json`, pipeline ani appka. Nič sa nepridáva; o pridaní rozhodne Matej podľa reportu. Spustiť **po 093**.

**Prečo:** appka má zatiaľ prevažne hudobné podniky; Matej chce aj **vyslovene kultúrne miesta – alternatívne/nezávislé divadlá, performance a kultúrne centrá**, ktoré sedia k charakteru appky (malé, nezávislé, scéna; nie veľké kamenné divadlá typu Národné divadlo či Vinohrady, nie komerčné muzikálové scény). Tanec/nový cirkus, kiná a galérie **nie sú** cieľ (môžu byť súčasťou programu kultúrneho centra).

**Metóda a pravidlá ako `083-venue-survey-v1-expansion.md`** (prečítaj zadanie a report 083 a 088): body 1–14 pre každý podnik, vzorky do `tests/fixtures/survey3/`, ra.co nikdy, GoOut/predpredaj/IG/FB nie sú zdroj programu, ohľaduplne (1 požiadavka/s, cache, max ~15 požiadaviek na podnik), nič nedomýšľať, nový typ zdroja len popísať.

### Krok 1 – užší výber (rýchly, max ~3 požiadavky na kandidáta)
Isté (Matej ich chce): **Venuše ve Švehlovce** (`venuse-ve-svehlovce.cz`, Slavíkova 22), **Divadlo X10**.
Ďalší kandidáti (zoznam hlavného chatu, **neoverený** – over, či fungujú a kde majú program; môžeš pridať vlastných, ak lepšie sedia): Studio Hrdinů, Alfred ve dvoře, NoD (nad ROXY), Punctum, Vnitroblock, Pragovka, Žižkostel, La Fabrika, Atrium Žižkov, KC Klubovna, Divadlo Na zábradlí, Švandovo divadlo, Jatka78, Studio ALTA.
Pre každého: funguje? (aktuálny program na vlastnom webe), charakter (alternatívny/nezávislý vs. kamenný/komerčný), čo prevažuje v programe (divadlo/performance/diskusie/koncerty). Výsledok: **poradie 10 najvhodnejších vrátane Venuše a X10** so zdôvodnením a zoznam vyradených s dôvodom (1 riadok).

### Krok 2 – plný prieskum 10 vybraných (body 1–14 ako 083)
Navyše pre kultúrne podniky:
- **Repertoár:** počet predstavení vs. počet jedinečných titulov v okne 180 dní (reprízy) – dôležité pre počet akcií v appke aj náklady AI (cena ~0,005 $ na akciu pri prvom doplnení).
- **Typ a podtyp kultúry** podľa nášho modelu (`docs/data-model.md`, podtypy kultúry) – navrhni, ako by sa akcie zaradili; čo by sa nezmestilo.
- **Jazyk predstavení** (napr. „v angličtine“, titulky) – ak web uvádza.
- **Viac scén/sál** v podniku – ako sa líšia v programe.
- Kapacita so zdrojom, obrázok miesta (fotka/logo, rozmery), IG, návrh štítkov (typ, charakter vrátane `queer-friendly` len s doloženým zdrojom – pri Venuši napr. festival WILD!).

## Report
- Výsledok kroku 1 (poradie + vyradení).
- Tabuľka bodov 1–14 + stĺpce navyše; **Excel `docs/tasks/094/culture-venues-survey.xlsx`** v rovnakom formáte ako 083/088 (náročnosť farebne).
- Pre každý z 10: **odporúčanie** pridať / pridať s výhradou (aká) / nepridávať (prečo), odhad počtu akcií za 180 dní a odhad nákladov AI na prvé doplnenie.
- Súhrn: koľko akcií by všetkých 10 pridalo do appky a ako by to zmenilo pomer hudba/kultúra (z posledného `events.json`, uveď príkaz).
- Pipeline sa nespúšťa; čísla sú z prieskumu webov (uveď dátum).
