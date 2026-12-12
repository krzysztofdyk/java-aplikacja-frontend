# Java Aplikacja – frontend

Panel w React do backendu Spring Boot: konto, przelewy, domy, rezerwacje, raporty i administracja.

## Uruchomienie

W PowerShell, w tym katalogu:

```powershell
.\start-app.ps1
```

Skrypt uruchamia po kolei bazę testową, backend i frontend, a na końcu otwiera Chrome. Można go wywołać
ponownie w każdej chwili: to, co już działa, zostaje bez zmian. Konsolę można potem zamknąć.

```powershell
.\stop-app.ps1                 # zatrzymuje wszystko, dane zostają
.\stop-app.ps1 -KeepDatabase   # baza działa dalej
```

Jeśli Windows blokuje skrypty: `powershell -ExecutionPolicy Bypass -File .\start-app.ps1`.

| | Adres |
|---|---|
| Aplikacja | http://localhost:5173 |
| Backend | http://localhost:8080 |
| Dokumentacja API | http://localhost:8080/swagger-ui.html |

**Loginy i hasła** do lokalnych kont są w `.local\accounts.txt`. Przy pustej bazie skrypt zakłada konto
`administrator` z losowym hasłem. Kolejne konta zakłada się na stronie rejestracji.

**Logi:** `.local\logs\backend.log`, `.local\logs\frontend.log`, `.local\logs\build.log`.

## Wymagania

- Docker Desktop z kontenerem `postgresTest` (127.0.0.1:5433, baza `facebook_test`),
- Java 11 w `%USERPROFILE%\.jdks` albo w `JAVA_HOME`,
- Node.js 22: rozpakowany do `.tools\node` albo zainstalowany,
- projekt backendu w `..\facebook\facebook` (inny adres: `-BackendPath`) z plikiem `.env.postgres-test`.

## Baza danych

Adres bazy jest wpisany na stałe w `scripts\common.ps1` i wskazuje wyłącznie bazę testową. Aplikacja używa
w niej osobnego schematu `app_local`, bo testy backendu kasują i tworzą własne schematy. Kontener
`postgresDB` (port 5432) nie jest używany.

## Praca nad kodem

```powershell
$env:Path = "$PWD\.tools\node;$env:Path"
npm ci
npm run dev        # serwer z podglądem zmian
npm test           # testy kwot, dat i komunikatów
npm run build      # sprawdzenie typów i wersja produkcyjna w dist
```

Adres API zmienia się w `.env.local` (wzór w `.env.example`). Backend musi mieć adres frontendu
w `CORS_ALLOWED_ORIGINS`.

| Katalog | Zawartość |
|---|---|
| `src/api` | klient Axios, adresy, typy, tłumaczenia komunikatów backendu |
| `src/auth` | sesja, token JWT, zalogowane konto |
| `src/components` | wspólne elementy: tabela, formularze, zdjęcia z tokenem, okna |
| `src/layout` | menu boczne i górny pasek |
| `src/lib` | kwoty, daty, schematy formularzy |
| `src/pages` | ekrany; `src/pages/admin` tylko dla administratora |

## Warto wiedzieć

- Token jest w `sessionStorage`: przetrwa odświeżenie, znika po zamknięciu karty.
- Przelew dostaje klucz `Idempotency-Key` przed potwierdzeniem. Ponowienie po zerwanym połączeniu używa tego
  samego klucza, więc pieniądze nie wyjdą dwa razy.
- Backend nie przechowuje zdjęć domów, dlatego widać symbol. Ceny domów nie mają w nim waluty.
- Lista kont w wyborze odbiorcy nie jest dostępna dla zwykłego użytkownika: backend szuka tylko dokładnego loginu.
