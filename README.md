# Rodinný kalendář (Skylight-style PWA)

Responzivní webová aplikace (PWA) optimalizovaná pro tablet na šířku v teplém, vzdušném rodinném stylu.

## Spuštění

```bash
npm install
npm run dev
```

Pro produkční build (včetně registrace Service Workeru):

```bash
npm run build
npm run preview
```

## Architektura & budoucí napojení Google Calendar API

Datová vrstva je přísně oddělena od UI komponent:

- `src/types/domain.ts` – doménové modely (`RawCalendarEvent`, `CalendarEvent`, `FamilyMember`, `TaskItem`, `MealPlanEntry`, `ShoppingItem`).
- `src/services/repositories.ts` – rozhraní repozitářů (`CalendarRepository`, `TaskRepository`, `MealRepository`, `ShoppingRepository`).
- `src/services/deduplication.ts` – čistý engine `mergeDuplicateEvents()`, který slučuje duplicitní události napříč kalendáři podle `iCalUID` nebo podle normalizovaného názvu (bez diakritiky) a shodného času.
- `src/services/mockRepositories.ts` – aktuální in-memory implementace nad čistými mock daty (`src/services/mockData.ts`), která už používá stejný deduplication pipeline.
- `src/services/googleAuth.ts` & `src/services/googleCalendarAdapter.ts` – klientské OAuth2 přihlášení přes **Google Identity Services** (žádná osobní data ani tokeny se neukládají v repozitáři). Po přihlášení v aplikaci (*Připojit Google*) se živě načtou události ze zvolených kalendářů a automaticky se sloučí duplicity přes `mergeDuplicateEvents()`.
- `src/services/bakalariAdapter.ts` – připravený adaptér `BakalariApiRepository` pro školní systém **Bakaláři API v3** (rozvrh, suplování, známky, domácí úkoly a zprávy Komens pro děti).
