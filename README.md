# Forma

Osebna aplikacija za trening, prehrano in počutje. Teče v brskalniku, na iPhone se doda na začetni zaslon in deluje brez interneta. Vsi podatki ostanejo v napravi; računa, strežnika in oglasov ni.

## Kaj zna

- **Trening:** neomejeno predlog in map, štirje pripravljeni programi, samodejni počitek, ogrevalne serije, superserije, RPE, izračun plošč, rekordi, ocenjen 1RM, koledar, uvoz in izvoz CSV iz aplikacije Strong.
- **Vaje:** 127 izbranih vaj s slovenskimi navodili in risano animacijo giba, še 770 v razširjeni knjižnici z angleškimi navodili. Od teh jih 156 pokaže animacijo sorodnega giba, druge zemljevid mišic, kadar je mišica znana.
- **Prehrana:** dnevnik po obrokih, cilji, črtna koda, 17.907 izdelkov in 233 osnovnih živil brez interneta, recepti, shranjeni obroki, kopiranje dni.
- **Počutje:** teža, mere, voda, spanec, razpoloženje, energija in navade.

## Zagon

```bash
npm install
npm run dev      # razvoj, http://localhost:5199
npm test
npm run build    # rezultat v dist/
npm run preview  # pregled zgrajene različice, http://localhost:5198
```

Aplikacija je objavljena na <https://maticsin.github.io/forma/>. Novo različico objavi `npm run objavi`: požene teste, zgradi aplikacijo in vsebino `dist/` pošlje na vejo `gh-pages`. Nameščena aplikacija se posodobi sama, ko jo odpreš s povezavo.

Mapa `dist/` je navadna statična stran in deluje tudi v podmapi (npr. GitHub Pages). Kamera in delovanje brez interneta zahtevata HTTPS ali `localhost`.

## Namestitev na iPhone

1. V Safariju odpri <https://maticsin.github.io/forma/>.
2. V meniju ob naslovu strani tapni Deli, razširi seznam in izberi »Dodaj na začetni zaslon«.
3. Aplikacijo odpiraj z ikone. Safari in nameščena aplikacija imata ločene podatke.

Podatki so samo v telefonu, zato občasno naredi varnostno kopijo: Profil → Shrani varnostno kopijo.

Omejitve spletne aplikacije na iPhonu: ne bere Apple Zdravja in ne opozori na konec počitka, kadar je zaslon zaklenjen (zato med treningom ostane prižgan).

## Preizkus z drugimi

Predstavitvena stran z navodili je `predstavitev.html`, objavljena na <https://maticsin.github.io/forma/predstavitev.html>. Mnenje uporabnik odda v aplikaciji (Profil → Povej mnenje o aplikaciji): Forma sestavi besedilo, pošlje pa ga uporabnik sam prek menija za deljenje. Na to ga spomni po enem in po štirih tednih. Strežnika in merjenja obiska ni.

Posnetke na strani obnovi `node scripts/posnetki.mjs <začasna mapa>`, ko teče `npm run dev` (potrebuje Google Chrome in `cwebp`).

## Zgradba

| Mapa | Vsebina |
| --- | --- |
| `src/screens`, `src/ui` | zasloni in gradniki |
| `src/lib` | izračuni, iskanje, uvoz, varnostna kopija |
| `src/figure` | risana figura: `rig.ts` (kinematika in risanje), `moves.ts` (drže za vsako vajo), `like.ts` (sorodni gibi) |
| `src/sw.js` | delovanje brez interneta |
| `public/data` | vaje, živila, izdelki |
| `scripts` | priprava podatkov |

Vse animacije naenkrat izriše `npx vite-node scripts/figure_sheet.ts pregled.svg`. Skripte `build_*.py` in `usda_extract.py` so bile uporabljene za enkratno pripravo podatkov in jih za delo z aplikacijo ne potrebuješ. Poganjajo se iz mape, ki ima izvorne podatke v `ex/`, `usda/` in `off/`, seznama `exercises_sl.txt` in `foods_sl.txt` pa kot `py/ex.txt` in `py/map.txt`.

## Viri in licence

- Izdelki: [Open Food Facts](https://openfoodfacts.org), [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). `public/data/products.json` je izpeljana zbirka in je na voljo pod isto licenco. Podatke vnašajo uporabniki, zato so lahko napačni.
- Osnovna živila: USDA FoodData Central, SR Legacy, javna last. Ogljikovi hidrati so prikazani brez vlaknin.
- Seznam vaj in angleška navodila: [free-exercise-db](https://github.com/yuhonas/free-exercise-db), Unlicense.
- Pisava: Archivo, SIL Open Font License 1.1.

Slovenska navodila in animacije so narejeni za to aplikacijo. Izračuni kalorij so ocene in ne nadomeščajo nasveta zdravnika ali dietetika.
