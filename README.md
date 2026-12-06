# Rütm

Järjepidevus enne kiirust. Mobiilirakendus, kus väike tiim täidab koos nädala liikumiseesmärki.

Mobiilirakenduste arendamise grupitöö · Expo · React Native · TypeScript

> See README on algversioon. Iga liige täiendab oma osa (vt "Tegijad").
> Tööjaotus, ajakava ja põhiotsused: [docs/PLAAN.md](docs/PLAAN.md)

---

## 1. Kiire start

### Projekt on loodud

Projekt on tehtud käsuga `npx create-expo-app@latest rutm --template blank-typescript`
(Expo SDK 58) ja sellele on lisatud expo-router ning meie kaustastruktuur.

### Iga liige

```bash
git clone <repo-url>
cd rutm
npm install
cp .env.example .env          # täida Supabase'i võtmed
npx expo start                # skanni QR-kood iPhone'i kaameraga, avaneb Expo Go's (vt punkt 8)
```

Lisateegid tulevad hiljem vastavalt osale:

| Teek | Milleks | Kes |
|---|---|---|
| `@supabase/supabase-js`, `@react-native-async-storage/async-storage` | taustasüsteem, sessioon | Liige 1, 2 |
| `expo-location` | GPS | Liige 3, 4 |
| `react-native-maps` | kaart (`RouteMap`) | Liige 4 |
| `expo-notifications` | teavitused | Liige 1, 3 |
| `expo-image-picker` | profiilipilt | Liige 2 |

Paigalda alati `npx expo install <teek>`, mitte `npm install`. Siis valitakse Expo SDK-ga sobiv versioon.

---

## Disain

Rakenduse disaini (kõik 21 ekraani ja logo) tegi Liige 1 (Marcus Puust). Ekraanid on kaustas [`docs/design/`](docs/design/). Ekraanide numbrid on samad, mis tööjaotuses ja koodifailide kommentaarides. Veerg "Vastutaja" näitab, kes ekraani koodis teostas.

| Nr | Ekraan | Pilt | Vastutaja |
|---|---|---|---|
| 01 | Alustus | [01-alustus.jpg](docs/design/01-alustus.jpg) | Liige 2 |
| 02 | Logi sisse | [02-logi-sisse.png](docs/design/02-logi-sisse.png) | Liige 2 |
| 03 | Registreeru | [03-registreeru-e-postiga.png](docs/design/03-registreeru-e-postiga.png) | Liige 2 |
| 04 | Nädala eesmärk | [04-nadala-eesmark.png](docs/design/04-nadala-eesmark.png) | Liige 3 |
| 05 | Õigus – asukoht | [05-oigus-asukoht.png](docs/design/05-oigus-asukoht.png) | Liige 3 |
| 06 | Õigus – terviseandmed | [06-oigus-terviseandmed.png](docs/design/06-oigus-terviseandmed.png) | Liige 3 |
| 07 | Õigus – teavitused | [07-oigus-teavitused.png](docs/design/07-oigus-teavitused.png) | Liige 3 |
| 08 | Kutsu tiimi | [08-kutsu-tiimi.png](docs/design/08-kutsu-tiimi.png) | Liige 3 |
| 09 | Täna | [09-tana.png](docs/design/09-tana.png) | Liige 3 |
| 10 | Vali tegevus | [10-vali-tegevus.png](docs/design/10-vali-tegevus.png) | Liige 4 |
| 11 | Salvestus – Rütm | [11-salvestus-rutm.png](docs/design/11-salvestus-rutm.png) | Liige 4 |
| 12 | Salvestus – paus | [12-salvestus-paus.png](docs/design/12-salvestus-paus.png) | Liige 4 |
| 13 | Salvestus – Kaart | [13-salvestus-kaart.png](docs/design/13-salvestus-kaart.png) | Liige 4 |
| 14 | Trenni kokkuvõte | [14-trenni-kokkuvote.png](docs/design/14-trenni-kokkuvote.png) | Liige 5 |
| 15 | Ajalugu | [15-ajalugu.png](docs/design/15-ajalugu.png) | Liige 5 |
| 16 | Tiim – ülevaade | [16-tiim-ulevaade.png](docs/design/16-tiim-ulevaade.png) | Liige 6 |
| 17 | Tiim – voog | [17-tiim-voog.png](docs/design/17-tiim-voog.png) | Liige 6 |
| 18 | Voo postitus | [18-voo-postitus.png](docs/design/18-voo-postitus.png) | Liige 6 |
| 19 | Profiil | [19-profiil.png](docs/design/19-profiil.png) | Liige 2 |
| 20 | Teavitused – lukustuskuva | [20-teavitused-lukustuskuva.jpg](docs/design/20-teavitused-lukustuskuva.jpg) | Liige 1 |
| 21 | Teavitus – avaekraan | [21-teavitus-avaekraan.png](docs/design/21-teavitus-avaekraan.png) | Liige 1 |

Logo: [`docs/design/logo.png`](docs/design/logo.png)

**Värvid, fondid ja vahed** on koodis failides `src/theme/` – kasuta neid, mitte värvikoode piltidelt.

---

## 2. Kaustastruktuur

```
rutm/
├── src/
│   ├── app/                          EKRAANID (expo-router: üks fail = üks ekraan)
│   │   ├── _layout.tsx               juur: fondid, suunamine
│   │   │
│   │   ├── (auth)/                   ── Liige 2 ──
│   │   │   ├── welcome.tsx           1  Alustus
│   │   │   ├── login.tsx             2  Logi sisse
│   │   │   └── register.tsx          3  Registreeru
│   │   │
│   │   ├── (onboarding)/             ── Liige 3 ──
│   │   │   ├── goal.tsx              4  Nädala eesmärk
│   │   │   ├── location.tsx          5  Asukoha luba
│   │   │   ├── health.tsx            6  Terviseandmed
│   │   │   ├── notifications.tsx     7  Teavitused
│   │   │   └── invite.tsx            8  Kutsu tiimi
│   │   │
│   │   ├── (tabs)/                   alumine menüü
│   │   │   ├── _layout.tsx           menüü + "+" nupp        ── Liige 1 ──
│   │   │   ├── index.tsx             9  Täna                 ── Liige 3 ──
│   │   │   ├── team/                                         ── Liige 6 ──
│   │   │   │   ├── index.tsx         16 Tiim – ülevaade
│   │   │   │   ├── feed.tsx          17 Tiim – voog
│   │   │   │   └── post/[id].tsx     18 Voo postitus
│   │   │   ├── history/                                      ── Liige 5 ──
│   │   │   │   ├── index.tsx         15 Ajalugu
│   │   │   │   └── [id].tsx          14 Trenni kokkuvõte (ajaloost)
│   │   │   └── profile.tsx           19 Profiil              ── Liige 2 ──
│   │   │
│   │   └── record/                   täisekraan menüü kohal
│   │       ├── select.tsx            10 Vali tegevus         ── Liige 4 ──
│   │       ├── active.tsx            11–13 Salvestus, paus, kaart
│   │       └── summary.tsx           14 Trenni kokkuvõte     ── Liige 5 ──
│   │
│   ├── theme/                        VÄRVID, FONDID, VAHED (üks allikas)
│   │   ├── colors.ts
│   │   ├── typography.ts
│   │   ├── spacing.ts
│   │   └── index.ts
│   │
│   ├── components/ui/                ÜHISED KOMPONENDID      ── Liige 1 ──
│   │   ├── Button.tsx                primary / secondary / dark / text
│   │   ├── Card.tsx                  light / dark
│   │   ├── Screen.tsx                ekraani ümbris
│   │   ├── TabBar.tsx                ovaalne menüü, "+" nupp
│   │   ├── PlaceholderScreen.tsx     ajutine, kustutatakse lõpuks
│   │   └── index.ts
│   │
│   ├── features/                     LOOGIKA (hook'id, arvutused, päringud)
│   │   ├── auth/                     sessioon, login          ── Liige 2 ──
│   │   ├── onboarding/               eesmärk, õigused, tiim   ── Liige 3 ──
│   │   ├── tracking/                 GPS, taimer, tempo       ── Liige 4 ──
│   │   │   └── geo.ts                distants, tempo
│   │   ├── activities/               trennid, nädal, rütm     ── Liige 5 ──
│   │   ├── team/                     voog, hoog, müks         ── Liige 6 ──
│   │   ├── profile/                  profiil, pilt            ── Liige 2 ──
│   │   └── notifications/            hoog, müks, meeldetuletus ── Liige 1 ──
│   │
│   ├── lib/                          ÜLDISED ABIVAHENDID
│   │   ├── supabase.ts               Supabase'i klient
│   │   └── format.ts                 32:08 · 5,4 km · 5:57
│   │
│   ├── mocks/                        NÄIDISANDMED (kuni backend valmis)
│   │   └── data.ts
│   │
│   └── types/                        ÜHISED TÜÜBID
│       └── index.ts                  Profile, Team, Activity, Reaction
│
├── assets/                           rakenduse ikoonid; images/ – logo, foto
├── docs/
│   ├── PLAAN.md                      tööjaotus, ajakava, otsused
│   └── design/                       disainipildid 01–21, logo
├── AGENTS.md, CLAUDE.md              Expo juhised AI-abilistele (mallist)
├── app.json                          nimi "Rütm", scheme "rutm", expo-router plugin
├── package.json                      "main": "expo-router/entry"
├── tsconfig.json                     "@/..." import-tee → src/
├── .env.example                      Supabase'i võtmete mall
├── .gitignore
└── README.md
```

Expo Router kasutab automaatselt kausta `src/app/`, kui see olemas on.

---

## 3. Arhitektuur: kes keda kasutab

```
   ┌───────────────────────────────────────────────────────────┐
   │  src/app/      EKRAANID                                     │
   │  (auth)  (onboarding)  (tabs)  record                       │
   │  Ainult paigutus ja komponendid. Pole andmebaasi päringuid. │
   └──────────────┬──────────────────────────────┬──────────────┘
                  │ kutsub hook'e                │ joonistab
                  ▼                              ▼
   ┌──────────────────────────────┐  ┌──────────────────────────┐
   │  src/features/   LOOGIKA      │  │  src/components/ui/      │
   │  useSession()                 │  │  Button  Card  Screen    │
   │  useTracking()                │  │  TabBar  StatCard ...    │
   │  useWeekProgress()            │  └────────────┬─────────────┘
   │  useTeamFeed()                │               │
   └──────┬───────────────┬───────┘               │
          │               │                       │
          ▼               ▼                       ▼
   ┌─────────────┐ ┌─────────────┐        ┌──────────────┐
   │ src/lib/    │ │ src/types/  │        │ src/theme/   │
   │ supabase.ts │ │ src/mocks/  │        │ värvid, fondid│
   │ format.ts   │ └─────────────┘        └──────────────┘
   └──────┬──────┘
          ▼
   ┌─────────────┐
   │  Supabase   │  Auth · Postgres · Storage
   └─────────────┘
```

**Reeglid:**

1. Nooled käivad ainult alla. `theme/` ei impordi midagi, `components/` ei tea ekraanidest midagi.
2. Ekraan ei räägi kunagi otse Supabase'iga. Päringud on `features/` hook'ides.
3. Värvid ja suurused tulevad ainult `@/theme`-st, mitte kirjutatuna otse koodi.
4. Nupud, kaardid ja menüü tulevad ainult `@/components/ui`-st. Nii näeb rakendus ühtne välja.

---

## 4. Navigatsioon

```
                    ┌──────────────┐
                    │   _layout    │  kontrollib sessiooni
                    └──────┬───────┘
         ┌─────────────────┼──────────────────┐
         ▼                 ▼                  ▼
   ┌───────────┐    ┌──────────────┐    ┌───────────┐
   │  (auth)   │───▶│ (onboarding) │───▶│  (tabs)   │
   │ 1 → 2 / 3 │    │ 4 → 5 → 6 →  │    │           │
   └───────────┘    │ 7 → 8        │    │  Täna  9  │
     ei ole sees    └──────────────┘    │  Tiim 16 ─┼─▶ 17 voog ─▶ 18 postitus
                      uus kasutaja      │  Ajalugu 15┼─▶ 14 kokkuvõte
                                        │  Profiil 19│
                                        └─────┬─────┘
                                              │ "+"
                                              ▼
                                     ┌─────────────────┐
                                     │     record/     │
                                     │ 10 → 11 ⇄ 12/13 │
                                     │        ↓        │
                                     │  14 kokkuvõte   │──▶ tagasi Täna
                                     └─────────────────┘
```

---

## 5. Andmemudel (Supabase)

```
profiles ─────────┐
  id (PK)          │
  name             │        teams
  avatar_url       │          id (PK)
  weekly_goal_days │          name
  min_minutes      │          invite_code
                   │             ▲
                   │             │
                   ├──▶ team_members (team_id, user_id)
                   │
                   ├──▶ activities
                   │      id (PK), user_id, type, started_at,
                   │      duration_s, distance_m, route, splits,
                   │      shared_to_team
                   │           ▲
                   │           │
                   ├──▶ reactions (activity_id, owner_id, user_id)  "hoog"
                   │
                   └──▶ nudges (from_user, to_user)          "müks"
```

---

## 6. Git-reeglid

```
main ────●─────────────●─────────────●──────▶   (kaitstud, ainult PR kaudu)
          \           / \           /
           ●──●──●───●   ●──●──●───●
     feature/auth-login   feature/record-map
```

1. `git config user.name "Ees Perenimi"` ja `git config user.email` (sama mis GitHubis), et commitid oleksid sinu nime all.
2. Iga ülesanne oma harus (inglise keeles): `feature/<osa>-<lühikirjeldus>`, nt `feature/record-map`.
3. Pull Request → üks teine liige vaatab üle → merge `main`-i.
4. Commit-sõnumid inglise keeles: `feat: add pace calculation`, `fix: …`, `docs: …`, `style: …`, `chore: …`.
5. `.env` ei lähe Giti.

---

## 7. Kasutatud SDK-d, API-d ja teegid

_Täiendada, kui teegid on paigaldatud (versioonid `package.json`-ist)._

| Nimi | Versioon | Milleks |
|---|---|---|
| Expo SDK | 58 (`~58.0.26`) | arendusplatvorm |
| React Native | 0.88.1 | UI raamistik |
| React | 19.3.0 | UI teek |
| TypeScript | ~6.0.3 | tüübid |
| expo-router | | navigatsioon |
| Supabase | | autentimine, andmebaas, failid |
| expo-location | | GPS |
| react-native-maps | | kaart |
| expo-notifications | | teavitused |
| expo-image-picker | | profiilipilt |
| expo-clipboard | | kutselingi kopeerimine |

---

## 8. Käivitamine ja paigaldamine (iOS)

Rakendust testitakse iPhone'is **Expo Go** rakendusega. Eraldi buildi (App Store, TestFlight) ei tehta, sest see vajab tasulist Apple'i arendajakontot. Expo Go käivitab rakenduse otse arendusarvutist.

### Eeldused

- **Arvuti:** Node.js 20 või uuem (soovitatavalt 22), Git.
- **iPhone:** [Expo Go](https://apps.apple.com/app/expo-go/id982107779) App Store'ist, uusim versioon (toetab Expo SDK 58).
- **Expo konto:** Expo CLI ja telefoni Expo Go peavad olema sisse logitud **sama** kontoga, muidu projekt ei avane.
- **Supabase'i võtmed:** projekti URL ja anon-võti (küsi tiimilt). `.env` faili Giti ei panda.

### Käivitamine

```bash
git clone https://github.com/MarcusPuust/rutm.git
cd rutm
npm install
cp .env.example .env          # täida EXPO_PUBLIC_SUPABASE_URL ja EXPO_PUBLIC_SUPABASE_ANON_KEY
npx expo login                # sama konto, mis telefoni Expo Go's
npx expo start
```

1. Terminali ilmub QR-kood.
2. Skanni see iPhone'i **kaameraga** ja ava Expo Go's.
3. Esimene laadimine võtab mõne sekundi kuni minuti. Seejärel logi Rütmis sisse või registreeru.

### Kui telefon ja arvuti pole samas võrgus

```bash
npx expo start --tunnel
```

Tunnel teeb arvutist avaliku aadressi, nii et QR-kood töötab ka teises võrgus. Esimene laadimine on aeglasem.

### Kui midagi ei tööta

- **Vale konto:** "these accounts need to match" → logi Expo Go's ja CLI-s (`npx expo login`) sisse sama kontoga.
- **Supabase'i viga** registreerimisel või sisselogimisel → kontrolli, et `.env` on täidetud, ja käivita uuesti vahemälu puhastusega: `npx expo start -c`.
- **Puuduv teek** (`Unable to resolve …`) pärast `git pull` → `npm install`, siis `npx expo start -c`.
- Rakendus on mõeldud telefonile. Brauseris (`w`) avamine ei ole toetatud.

### Piirangud Expo Go's

- Rakenduse nimi ja ikoon on Expo Go omad, ka teavitustel.
- Google'iga sisselogimine vajab arendusbuildi; Expo Go's kasuta e-posti ja parooli.
- Terviseandmete ühendust (Apple Health) Expo Go's ei saa kasutada.

---

## Disain, projekti alus, navigatsioon ja teavitused (Liige 1)

Rakenduse disain ja projekti alus: kõigi ekraanide (1–21) ja logo disain, projekti struktuur ja tööjaotus, Expo projekt, teema, ühised komponendid, alumine menüü ja teavitused (ekraanid 20–21).

<p>
  <img src="docs/design/20-teavitused-lukustuskuva.jpg" width="240" alt="Teavitused lukustuskuval" />
  <img src="docs/design/21-teavitus-avaekraan.png" width="240" alt="Teavitus avaekraanil" />
</p>

| Fail | Mida teeb |
|---|---|
| `docs/design/` | rakenduse disain: kõik 21 ekraani ja logo (värvid, fondid, komponendid, voog). Ekraanide numbrid on samad, mis tööjaotuses ja koodis |
| `README.md` (algversioon), `docs/PLAAN.md` | projekti struktuur ja arhitektuur: kaustastruktuur, kihid ja nende reeglid, navigatsiooni skeem, andmemudeli kavand, git-reeglid, tööjaotus ja ajakava |
| `package.json`, `app.json`, `tsconfig.json` | Expo SDK 58 projekt, TypeScript (`strict`), import-tee `@/…` → `src/`, `expo-router` sisendpunkt, typed routes |
| `.prettierrc.json`, `.prettierignore` | ühtne koodistiil: `npm run format` ja `npm run format:check` |
| `src/theme/colors.ts` | kõik värvid ühes kohas (taust, tekst, aktsent, äärised, tumedad kaardid, avatari värvid) |
| `src/theme/typography.ts` | fondid (Space Grotesk, Inter) ja tekstivariandid `hero`, `title`, `heading`, `stat`, `body`, `label`, `caption` |
| `src/theme/spacing.ts` | vahed, raadiused ja suurused (nupu kõrgus, puutepinna miinimum) |
| `src/components/ui/` | ühised komponendid (tabel allpool), koondeksport `index.ts` |
| `src/app/_layout.tsx` | juurpaigutus: fondid, teavituste seadistus ja hook'id, avaleht on menüü (`anchor: '(tabs)'`). Suunamisloogika: Liige 2 |
| `src/app/(tabs)/_layout.tsx` | alumine menüü `expo-router/ui` abil: Täna, Tiim, „+“, Ajalugu, Profiil |
| `src/app/dev/ui.tsx` | komponentide ja teavituste näidisekraan, ainult arendusrežiimis |
| `src/features/notifications/setup.ts` | teavituste kuvamine ka siis, kui rakendus on ees lahti |
| `src/features/notifications/reminders.ts` | hommikune (iga päev 8:00) ja nädala (laupäeviti 10:00) meeldetuletus |
| `src/features/notifications/useReminders.ts` | meeldetuletuste ajastamine Täna ekraanil ja tühistamine väljalogimisel |
| `src/features/notifications/team.ts` | hoo ja müksu teavituste tekstid |
| `src/features/notifications/useTeamNotifications.ts` | hoo ja müksu kuulamine Supabase Realtime'ist ja kontroll rakenduse avamisel |
| `src/features/notifications/useNotificationNavigation.ts` | teavitusele vajutades avaneb õige ekraan |
| `src/features/notifications/permissions.ts` | teavituste loa kontroll ja küsimine (profiili loaoleku rida `useNotificationSettings`: Liige 2) |
| `src/types/index.ts` | ühised tüübid (`Profile`, `Team`, `Activity`, `Reaction`) projekti alguses |

**Ühised komponendid** (`import { Button } from '@/components/ui'`)

| Komponent | Kasutus |
|---|---|
| `AppText` | kogu tekst; `variant` teemast, `color` värvinimega |
| `Button` | `primary` / `secondary` / `dark` / `text`, suurem kõrgus `large` |
| `Card` | valge (`light`) või tume (`dark`) kaart |
| `Screen` | ekraani ümbris: taust, turvaala, vajadusel kerimine |
| `ScreenHeader` | tagasi- või sulgemisnupp ja pealkiri |
| `TabBar`, `TabBarButton`, `PlusButton` | ovaalne alumine menüü ja „+“ nupp |
| `Icon` | SVG-ikoonid (`react-native-svg`): menüü, nooled, tegevused, hoog, kaamera, asukoht |
| `ActivityIcon` | jooksu, kõnni ja rattasõidu ikoon ning nimi (`activityLabel`) |
| `StatCard` | aja, distantsi ja tempo kast |
| `SegmentedControl` | kahe vaate vahetaja (Rütm ↔ Kaart, Ülevaade ↔ Voog) |
| `Chip` | filtrid (ajalugu) |
| `Toggle` | lüliti („Jaga tiimi voogu“) |
| `TextField` | sisestusväli koos sildi, vihje ja veateatega |
| `ListRow` | seadete rida (profiil), valikuline link või ohtlik toiming |
| `Avatar` | tähega või pildiga ring |
| `HoogButton` | hoo nupp koos arvu ja olekuga |
| `WeekDots` | nädala täpid (Täna, tiim, kokkuvõte) |
| `StepIndicator` | seadistuse sammud 1/5 |
| `PlaceholderScreen` | ajutine ekraan arenduse ajaks |

Mõnda komponenti on teised liikmed oma osa jaoks täiendanud (nt `SegmentedControl` märk, `Avatar` pilt, veebiparandused). `RouteMap` on Liige 4 komponent.

**Reeglid**

- **Ühtne välimus.** Värvid, fondid ja suurused tulevad ainult `@/theme`-st, nupud, kaardid, tekst ja menüü ainult `@/components/ui`-st. Ekraanid ei kasuta React Native'i `Text`-i ega `TouchableOpacity`-t otse.
- **Navigatsioon.** Juur on `Stack`, menüü on `(tabs)` grupp. „+“ avab `record/select` täisekraanil menüü kohal. `anchor: '(tabs)'` tagab, et avaleht `/` on Täna ekraan.
- **Teavitused on lokaalsed.** Telefon näitab neid ise, serverit (push) pole vaja ja kõik töötab ka Expo Go's.
- **Hommikune meeldetuletus** „Tee täna oma päev täis“ tuleb iga päev kell 8, **nädala meeldetuletus** laupäeviti kell 10. Mõlemad korduvad kalendri järgi, seega tulevad ka siis, kui rakendus on kinni. Need ajastatakse Täna ekraani avamisel, kui teavitused on lubatud (ka siis, kui luba anti hiljem profiilist). Väljalogimisel või kasutaja vahetusel tühistatakse.
- **Hoog ja müks.** Kui rakendus on lahti, kuulatakse Supabase Realtime'is uusi ridu: `reactions` (`owner_id` = mina) → „Martin andis sulle hoogu“, `nudges` (`to_user` = mina) → „Kadri müksas sind“. Kui rakendus avatakse või tuleb taustalt tagasi, küsitakse vahepeal tulnud read (`created_at` > viimane kontroll, aeg on seadme mälus iga kasutaja kohta eraldi). Mitu hoogu sama trenni kohta tuleb ühe teavitusena, sama rida ei näidata kaks korda ja esimesel käivitusel vanu teavitusi ei tule.
- **Teavitusele vajutades** avaneb `data.url`: hoog → voo postitus, müks ja hommikune meeldetuletus → tegevuse valik, nädala meeldetuletus → Täna.

**Teadaolevad piirangud**

- Push-teavitusi pole (vaja oleks päris buildi, Firebase'i ja serverit). Seega hoo ja müksu teavitus tuleb ainult siis, kui rakendus on lahti või kui see avatakse. Täiesti suletud rakendusele neid ei tule.
- iOS peatab taustal oleva rakenduse ja Realtime'i ühenduse mõne sekundi pärast. Taustal tulnud hood ja müksud näidatakse rakenduse avamisel.
- Expo Go's on teavitusel Expo Go ikoon ja nimi.
- Näidisekraan `/dev/ui` avaneb aadressiga `exp://<arvuti-IP>:8081/--/dev/ui`.

**Testimine.** iPhone'is Expo Go'ga: müks ja hoog kahe kasutajaga samas tiimis (rakendus lahti ja rakenduse avamisel), teavitusele vajutamine, hommikune meeldetuletus (näidisekraani nupp „5 s pärast“ ja päris kell 8). Kood: `npx tsc --noEmit` ja `npm run format:check`.

---

## Autentimine, profiil, APK build (Liige 2)

Ekraanid 1 **Alustus**, 2 **Logi sisse**, 3 **Registreeru** ja 19 **Profiil**. Sessioon, konto ja suunamine on `src/features/auth/`, profiili andmed `src/features/profile/`. Androidi jagatav APK tuleb EAS Buildi `preview` profiilist.

<p>
  <img src="docs/design/01-alustus.jpg" width="240" alt="Alustus" />
  <img src="docs/design/02-logi-sisse.png" width="240" alt="Logi sisse" />
  <img src="docs/design/03-registreeru-e-postiga.png" width="240" alt="Registreeru" />
  <img src="docs/design/19-profiil.png" width="240" alt="Profiil" />
</p>

| Fail | Mida teeb |
|---|---|
| `src/features/auth/index.tsx` | `SessionProvider` / `useSession()`, e-posti login/register, unustatud parool, Google OAuth, väljalogimine, konto kustutamine, eestikeelsed veateated |
| `src/features/auth/components/AccountForm.tsx` | ühine vorm ekraanidele 2 ja 3 (valideerimine, kinnituskirja olek, „Unustasid parooli?“) |
| `src/app/(auth)/welcome.tsx` | 1 Alustus – Google, link e-posti voogudesse |
| `src/app/(auth)/login.tsx`, `register.tsx`, `forgot-password.tsx` | 2–3 ja unustatud parool – peenikesed ekraanid / taastamiskirja saatmine |
| `src/app/reset-password.tsx` | uue parooli määramine pärast taastamislingi avamist |
| `src/features/profile/index.ts` | `useProfile()`, nime ja eesmärkide salvestus, avatar (picker + kärpimine + Storage) |
| `src/app/(tabs)/profile.tsx` | 19 Profiil – UI, tiimi rida, teavituste olek, väljalogimine, konto kustutamine |
| `src/app/_layout.tsx` | juursuunamine sessiooni ja onboarding’i oleku järgi (suunamisloogika Liige 2) |
| `supabase/migrations/20261201191301_create_profiles.sql` | `profiles`, RLS, signup-trigger `rutm_handle_new_user` |
| `supabase/migrations/20261203153102_create_avatar_storage.sql` | privaatne `avatars` bucket, üks JPEG kasutaja kohta |
| `supabase/functions/delete-account/` | Edge Function: avatar + Auth kasutaja (profiil CASCADE) |
| `eas.json`, `app.json` | EAS projekt, Android `package`, `preview` → APK |

**Reeglid**

- **Sessioon.** `useSession()` taastab salvestatud sessiooni AsyncStorage’ist, kuulab `onAuthStateChange` sündmusi ja native’is seob auto-refresh’i `AppState`’iga. Juurpaigutus ootab sessiooni enne ekraanide näitamist.
- **Suunamine.** Pole sisse logitud → `(auth)/welcome`. Sisse logitud, seadistus pooleli → `(onboarding)/goal`. Seadistus tehtud → `(tabs)`. Guard’id on `Stack.Protected` juures (`src/app/_layout.tsx`).
- **E-post + parool.** Registreerimisel salvestatakse nimi Auth metaandmetesse; profiilirida loob andmebaasi trigger. Kui e-posti kinnitus on sisse lülitatud, näidatakse „Vaata oma postkasti“ ja sisselogimine jääb kinnituse järele.
- **Unustatud parool.** Logi sisse ekraanil „Unustasid parooli?“ → `forgot-password` saadab `resetPasswordForEmail` (redirect `rutm://reset-password`). Kirja lingiga avaneb recovery-sessioon; juurpaigutus suunab `reset-password` ekraanile, kus `updateUser({ password })` salvestab uue parooli. Supabase Redirect URLs peab lubama `rutm://reset-password` (ja arendus-URL-i).
- **Google.** `signInWithOAuth` + `expo-web-browser` avatud seanss, tagasisuunamine `rutm://welcome`. Expo Go’s süvaside ei ole usaldusväärne – vaja on development/preview buildi või veebi.
- **Profiil.** Loetakse ainult enda rida (`profiles` RLS). Muuta saab nime (1–100), nädala eesmärku (2–5 päeva) ja päeva miinimumi (1–1440 min). Tiimi rida tuleb `useTeams()`-ist; teavituste rida näitab seadme loa olekut (Liige 1 hook).
- **Profiilipilt.** Galeriist valik (`expo-image-picker`), ruudukärbe ja 512×512 JPEG (`expo-image-manipulator`), üleslaadimine teele `{user_id}/avatar.jpg`. Hoidla on privaatne – kuvamiseks tehakse tunniajane allkirjastatud URL. Kui oma pilti pole, kasutatakse kuvamiseks Google’i avatari (ainult `googleusercontent.com`).
- **Väljalogimine** on `signOut({ scope: 'local' })` – ainult see seade. **Konto kustutamine** kutsub Edge Function’i `delete-account` (Bearer JWT); server kontrollib kasutajat, eemaldab avatari ja kustutab Auth konto.
- **APK.** `eas.json` profiil `preview`: `distribution: internal`, Android `buildType: apk`. Eeldused: Expo konto, `eas login`, projekt seotud (`app.json` → `extra.eas.projectId`), Android package `com.croccusteam.rutm`. Buildi ajal peavad EAS environment muutujad / saladused andma Supabase URL-i ja anon-võtme (sama mis `.env`). Google OAuth vajab Supabase’is redirect URI-sid buildi scheme’iga (`rutm://…`).

**Andmed.** Konto/parool on Supabase Authis. Rakenduse andmed on `profiles` (`id` = `auth.users.id`). Uue kasutaja peale käivitub `rutm_on_auth_user_created` → rida nimega metaandmetest või „Kasutaja“. RLS: select/update ainult oma real; INSERT kliendile puudub (ainult trigger / service role). Avatar bucket `avatars` lubab ainult teed `{uid}/avatar.jpg`, max 2 MB, `image/jpeg`.

**Testid:** `node tests/run-profiles-db.cjs` (profiilide tabel, RLS; vajab kohalikku PostgreSQL-i / Supabase’i)

---

## Seadistus ja Täna (Liige 3)

Ekraanid 4–8 **seadistus** (nädala eesmärk, õigused, tiim) ja 9 **Täna**. Loogika on kaustas `src/features/onboarding/`, Täna ekraani tiimid failis `src/features/team/useTeams.ts`.

<p>
  <img src="docs/screenshots/04-nadala-eesmark.png" width="200" alt="Nädala eesmärk" />
  <img src="docs/screenshots/07-oigus-teavitused.png" width="200" alt="Õigus – teavitused" />
  <img src="docs/screenshots/08-kutsu-tiimi.png" width="200" alt="Kutsu tiimi" />
  <img src="docs/screenshots/09-tana.png" width="200" alt="Täna" />
</p>

| Fail | Mida teeb |
|---|---|
| `profile.ts` | `saveWeeklyGoal()` ja `completeOnboarding()` – eesmärk ja seadistuse lõpp profiili |
| `permissions.ts` | `requestLocationPermission()` – asukoha luba (`expo-location`) |
| `team.ts` | `createTeam()`, `joinTeam()`, `inviteLink()` ja eestikeelsed veateated |
| `components/InviteCard.tsx` | kutselingi kaart: kopeerimine ja jagamine |
| `team/useTeams.ts` | Täna ekraani tiimid, liikmed ja tiimi nädal |
| `supabase/migrations/20261202190000_create_teams.sql` | tabelid `teams` ja `team_members`, RLS, funktsioonid `create_team` ja `join_team` |

**Voog:** 4 Eesmärk → 5 Asukoht → 6 Terviseandmed → 7 Teavitused → 8 Kutsu tiimi → 9 Täna. Ekraanidel 5–7 saab loa "Hiljem" vahele jätta.

**Reeglid**

- **Nädala eesmärk** on 2–5 päeva (vaikimisi 3). See salvestatakse profiili kohe "Edasi" vajutades.
- **Asukoht:** küsitakse ainult esiplaani luba (trenni ajal). "Alati" luba küsitakse hiljem.
- **Terviseandmed:** Health Connecti / Apple Healthi ühendus vajab development buildi, praegu on olemas ainult ekraan (lisaosa).
- **Teavitused:** kui luba antakse, ajastatakse nädala meeldetuletus (Liige 1 kood).
- **Tiim** on 2–6 liiget, nimi 1–50 märki. Kutsekood on 6 märki ilma segi minevate I, O, 0 ja 1-ta; tühikud ja väiketähed ei loe. Kutselink avab liitumise kohe täidetud koodiga. "Alustan praegu üksi" lõpetab seadistuse ilma tiimita.
- **Seadistus lõpeb** "Valmis" vajutusega: profiili salvestatakse `onboarding_completed_at` ja juurpaigutus (Liige 2 suunamine) laseb kasutaja Täna ekraanile. Kui seadistus on pooleli, suunatakse kasutaja tagasi ekraanile 4.
- **Täna:** sinu rütm ja nädal tulevad Liige 5 loogikast (`getStreak`, `getWeekProgress`), tiimi kaart näitab tiimi nädalat Liige 6 reegliga (`combineTeamWeek`). Ilma tiimita on kaart "Sul pole veel tiimi", mis avab ekraani 8.

**Andmed.** Tiimid ja liikmed on Supabase'is. Klient tabelitesse otse ei kirjuta: tiimi loomine ja liitumine käivad ainult andmebaasi funktsioonide `create_team` ja `join_team` kaudu. RLS: tiimi ja selle liikmeid näevad ainult liikmed, tiimikaaslaste profiile (nimi, eesmärk) ainult tiimikaaslased. Liitumisel lukustatakse tiimi rida, et kaks korraga liitujat ei ületaks 6 liikme piiri.

**Teadaolevad piirangud**

- Trennid on veel näidisandmed (Liige 5), seega loevad Täna rütm ja tiimi nädal ainult sinu enda trenne. Tiimikaaslaste osa on 0, kuni tabel `activities` on olemas.
- Expo Go's on kutselink kujul `exp://…`, rakenduses `rutm://invite?code=…`.
- Expo Go's küsitakse load Expo Go nimel. Kui luba on juba antud või keelatud, süsteemi akent enam ei tule.

Ekraanipildid on tehtud iPhone'is; "6 nädalat" ja nädala päevad on näidisandmed.

**Testid:** `node tests/run-profiles-db.cjs` (tiimide tabelid, RLS, `create_team` ja `join_team`; vajab kohalikku PostgreSQL-i)

---

## Trenni kokkuvõte ja ajalugu (Liige 5)

Ekraanid 14 **Trenni kokkuvõte** ja 15 **Ajalugu**. Loogika on kaustas `src/features/activities/`. Ühist treeningute andmeallikat ning aktiivsete päevade, nädala progressi ja rütmi arvutusloogikat kasutavad ka Täna ekraan (Liige 3) ja tiimivaated (Liige 6).

<p>
  <img src="docs/screenshots/14-trenni-kokkuvote.png" width="240" alt="Trenni kokkuvõte" />
  <img src="docs/screenshots/15-ajalugu.png" width="240" alt="Ajalugu" />
  <img src="docs/screenshots/14-trenni-detail.png" width="240" alt="Trenni detailvaade" />
</p>

| Fail                                 | Mida teeb                                                                                          |
| ------------------------------------ | -------------------------------------------------------------------------------------------------- |
| `src/app/record/summary.tsx`         | 14 Trenni kokkuvõte – salvestatud trenni laadimine, jagamise kinnitamine ja avalehele naasmine     |
| `src/app/(tabs)/history/index.tsx`   | 15 Ajalugu – kasutaja treeningute ja eesmärkide laadimine                                          |
| `src/app/(tabs)/history/[id].tsx`    | varasema trenni detailvaade                                                                        |
| `progress.ts`                        | aktiivsed päevad, nädala progress, rütm, kuu statistika ja kalendri arvutused                      |
| `presentation.ts`                    | kuupäevade, kestuse ja tempo kuvamisvormindus                                                      |
| `repository.ts`                      | treeningute laadimine Supabase'ist, andmete teisendamine ja jagamise väärtuse uuendamine           |
| `useActivities.ts`                   | `useActivities()` ja `useActivityHistory()` – ühine treeningute andmeallikas                       |
| `index.ts`                           | ühiste funktsioonide ja hook'ide eksport teistele rakenduse osadele                                |
| `components/ActivitySummary.tsx`     | ühine kokkuvõtte komponent uue ja varasema trenni kuvamiseks                                       |
| `components/ActivityHistory.tsx`     | kuu statistika, treeninguliikide filtrid ja trennide nimekiri                                      |
| `components/MonthCalendar.tsx`       | kuude vahetamine, aktiivsete päevade tähistamine ja rütmi kuvamine                                 |
| `components/RoutePreview.tsx`        | lihtsustatud SVG-marsruudi eelvaade, mis loodi esialgse arenduse käigus ja mida kasutas ka Liige 6 |
| `tests/activities-progress.test.cjs` | ühise arvutusloogika automaattestid                                                                |

**Voog:** 10 Vali tegevus → 11–13 Salvestus → 14 Trenni kokkuvõte → 9 Täna. Ajaloo kaudu: 15 Ajalugu → 14 varasema trenni kokkuvõte.

**Reeglid**

- **Aktiivne päev** on päev, mil kasutaja treeningute kogukestus täidab profiilis määratud päevase miinimumi. Mitu lühemat trenni samal päeval liidetakse kokku.
- **Nädala progress** = aktiivsete päevade arv / kasutaja nädala eesmärk. Nädal algab esmaspäeval ja lõpeb pühapäeval. Tulevasi päevi progressi hulka ei arvestata.
- **Rütm** = mitu nädalat järjest on kasutaja oma nädala eesmärgi täitnud. Pooleliolev nädal rütmi ei katkesta, täidetud käesolev nädal läheb kohe arvesse.
- **Kalender** kasutab kohalikku ajavööndit ja algab esmaspäevaga. Aktiivsed päevad tähistatakse aktsentvärviga ning tänane päev äärisega.
- **Kuu statistika** näitab valitud kuu aktiivsete päevade arvu, trennide kogukestust ja distantsi. Treeningud järjestatakse uuemast vanemani.
- **Filtrid** on kõik, jooks, kõnd ja rattasõit. Filter mõjutab ainult trennide nimekirja, mitte kalendrit ega kuu kogustatistikat.
- **Trenni kokkuvõte** kuvab marsruudi, aja, distantsi, keskmise tempo, päeva ja nädala progressi ning kilomeetrite vahetulemused. Marsruudi kuvamiseks kasutatakse Liige 4 ühist `RouteMap` komponenti.
- **Tempo** arvutatakse Liige 4 funktsiooniga `paceSecondsPerKm()`. Alla 50 meetri pikkuse distantsi korral tempot ei kuvata. Kehtivat tempot kuvatakse nii ajaloo nimekirjas kui ka trenni kokkuvõttes kõigi kolme treeninguliigi puhul (jooks, kõnd ja rattasõit). Tempo ühik on min/km.
- **Kilomeetrid** järjestatakse läbimise järjekorras. Graafiliste ribade võrdlusaluseks on kiireima kilomeetri tempo. Vahetulemuste puudumisel kuvatakse vastav teade.
- **Tiimile jagamine** kinnitatakse uue trenni kokkuvõttes „Valmis“ vajutamisel. Jagamata trenn läheb samuti isikliku päeva, nädala ja rütmi arvesse. Varasema trenni detailvaates kuvatakse jagamise olekut, kuid seda muuta ei saa.

**Andmed.** Treeningud tulevad Supabase'i tabelist `activities` ning kasutaja eesmärgid tabelist `profiles` Liige 2 `useProfile()` hook'i kaudu. Esialgne näidisandmete lahendus on asendatud pärisandmetega ning ajutised testnupud ja näidisrežiimid on eemaldatud.

- **`useActivities()`** tagastab sisselogitud kasutaja enda treeningud. Olemasolev kasutusviis säilib ka Täna ekraanil ja tiimivaadetes.
- **`useActivityHistory()`** tagastab lisaks treeningutele laadimisoleku, veateate ja uuesti proovimise funktsiooni. Andmeid värskendatakse ekraanile naasmisel.
- **`loadOwnActivities()`** laadib kasutaja treeningud 500 kirje kaupa, et ka pikema treeninguajaloo korral oleks rütmi arvutamiseks kogu ajalugu olemas.
- **`activityFromRow()`** teisendab Supabase'i andmebaasirea rakenduse ühiseks `Activity` tüübiks. Funktsiooni saavad kasutada ka teised rakenduse osad.
- **Salvestamine (Liige 4).** Uus treening on kokkuvõtte avamise hetkeks juba andmebaasi salvestatud. Kokkuvõttes uuendatakse vajadusel ainult olemasoleva kirje `shared_to_team` väärtust. Uut treeningukirjet ei looda ning progressi arvutamisel ei arvestata sama trenni kaks korda.
- **RLS:** isikliku ajaloo päring filtreeritakse kasutaja ID järgi, sest andmebaasi lugemisõigus võib hõlmata ka tiimikaaslaste jagatud treeninguid. Jagamise väärtust uuendatakse ainult kasutaja enda treeningul.

**Teadaolevad piirangud**

- Kõrgusandmeid praegu ei koguta, seega kuvatakse tõusumeetrite asemel „–“.
- GPS-andmete puudumisel kuvatakse kaardi asemel vastav teade.
- Rütmi arvutamisel kasutatakse kasutaja praeguseid liikumiseesmärke ka varasemate nädalate puhul.
- Uus treening salvestatakse vaikimisi jagatuna enne kokkuvõtte avamist. Jagamise valikut saab muuta kokkuvõttes.
- `useActivities()` tagastab ainult kasutaja enda treeningud. Tiimikaaslaste jagatud treeningute laadimine kuulub tiimivaate loogikasse (Liige 6).

**Testimine.** Funktsionaalsust testiti iPhone'is Expo Go rakendusega nii arendusharus kui ka pärast muudatuste ühendamist `main` harusse. Kontrolliti treeningute ajaloo laadimist, kalendrit, filtreid, kokkuvõtte ja detailvaate avamist, tempo kuvamist ning Supabase'i integratsiooni. Tiimile jagamise väärtust kontrolliti andmebaasis nii `true` kui ka `false` korral.

Ekraanipildid on tehtud iPhone'is ning kuvavad Supabase'i salvestatud tegelikke testtreeninguid.

**Testid:** `node --experimental-strip-types --test tests/activities-progress.test.cjs` (10 automaattesti: aktiivsed päevad, nädala progress, rütm, kuu statistika, tühi ajalugu, kalender ja liigaasta; Node.js 22.6+, ei vaja Supabase'i ühendust).


---

## Tiim ja voog (Liige 6)

Ekraanid 16 **Tiim – ülevaade**, 17 **Voog** ja 18 **Voo postitus**. Loogika on kaustas `src/features/team/`.

<p>
  <img src="docs/screenshots/16-tiim-ulevaade.png" width="240" alt="Tiim – ülevaade" />
  <img src="docs/screenshots/17-tiim-voog.png" width="240" alt="Tiim – voog" />
  <img src="docs/screenshots/18-voo-postitus.png" width="240" alt="Voo postitus" />
</p>

| Fail | Mida teeb |
|---|---|
| `progress.ts` | tiimi nädal, tiimi rütm, "nädal lõpeb …", müksu reeglid |
| `feed.ts` | voo reeglid ja tekstid: pealkiri, aeg, hoo andjad, hoo lisamine/eemaldamine |
| `hooks.ts` | `useTeamOverview()`, `useTeamFeed()`, `useFeedPost(id)` – ekraanid kutsuvad ainult neid |
| `useCurrentTeam.ts` | kasutaja tiim ja liikmed Supabase'ist (`teams`, `team_members`, `profiles`) |
| `useTeammateActivities.ts` | tiimikaaslaste jagatud trennid voo jaoks (`activities`) |
| `repository.ts` | hood ja müksud Supabase'ist (`reactions`, `nudges`), voo viimane vaatamine seadmes |
| `components/` | `TeamHeader`, `TeamWeekCard`, `MemberRow`, `FeedCard`, `TeamStatusView` |

**Reeglid**

- **Tiimi nädal** = liikmete aktiivsete päevade summa / liikmete eesmärkide summa. Iga liikme panus on piiratud tema eesmärgiga, et üks inimene ei saaks teiste osa ära teha.
- **Tiimi rütm** = mitu nädalat järjest on *kõik* liikmed oma eesmärgi täitnud. Pooleliolev nädal rütmi ei katkesta.
- **Müksa** on nähtav tiimikaaslasel, kelle nädal pole veel täis. Ühte inimest saab müksata kord päevas.
- **Voos** on tiimiga jagatud trennid viimase 14 päeva jooksul. Jagamata trenn läheb nädala arvesse, aga voos seda ei näe.
- **Hoog** on lüliti: teine vajutus võtab hoo tagasi. Oma trennile hoogu anda ei saa.
- "Voog 3" näitab tiimikaaslaste uusi postitusi pärast viimast voo vaatamist.

**Andmed.** Tiim, liikmed ja nende nädala eesmärgid tulevad Supabase'ist. Kui kasutaja on mitmes tiimis, näidatakse vanimat. Sinu enda trennid tulevad Liige 5 andmeallikast, tiimikaaslaste tiimiga jagatud trennid viimase 14 päeva kohta tabelist `activities` (`useTeammateActivities.ts`). Tiimikaaslase jagamata trenne RLS ei anna, seega need tema nädalas ega voos ei loe. Hood ja müksud salvestatakse Supabase'i tabelitesse `reactions` ja `nudges` (migratsioon `20261205120000_create_reactions_nudges.sql`). Nupuvajutus näidatakse kohe ja salvestatakse taustal; vea korral võetakse see tagasi.

- **RLS:** hoogu näevad trenni autor ja tema tiimikaaslased, müksu ainult saatja ja saaja. Hoogu saab anda ainult tiimikaaslase trennile ja tagasi võtta ainult oma hoogu. Iseennast müksata ei saa, sama inimest saab müksata kord päevas (Eesti aja järgi).
- **`owner_id`** hoos on trenni autor: temale läheb teavitus.
- **`activity_id` on tekst ilma võõrvõtmeta**, sest `reactions` tehti enne tabelit `activities`. Hiljem võib eraldi migratsioonis muuta veeru tüübiks `uuid` ja lisada `references public.activities (id)`.
- **Teavitused (Liige 1):** mõlemad tabelid on Realtime'is. Saaja seade kuulab INSERT-sündmusi `reactions` (`owner_id=eq.<minu id>`) → `notifyHoog` ja `nudges` (`to_user=eq.<minu id>`) → `notifyNudge`. Kui rakendus on kinni, on vaja serveri push'i (nt Database Webhook + Edge Function).

Ekraanipildid on tehtud näidisandmetega (Kadri ja Tõnis on näidisinimesed).

**Testid:** `node --test tests/team.test.cjs` (loogika) ja `node tests/run-profiles-db.cjs` (tabelid ja RLS, vajab kohalikku PostgreSQL-i)

---

## 9. Tegijad

| Liige | Nimi | Osa | Ekraanid |
|---|---|---|---|
| 1 | Marcus Puust | Disain, projekti struktuur, disainisüsteem, navigatsioon, teavitused | disain 1–21, ekraanid 20–21 |
| 2 | Rico Paum | Autentimine, profiil, APK build | 1–3, 19 |
| 3 | Karl Luberg | Seadistus, õigused, Täna | 4–9 |
| 4 | Armin Jaemaa | Trenni salvestamine, kaardikomponent | 10–13 |
| 5 | Jan Aaron Einloo | Kokkuvõte, ajalugu, nädala/rütmi loogika | 14–15 |
| 6 | Rene Pruul | Tiim, voog, hoog ja müks | 16–18 |
