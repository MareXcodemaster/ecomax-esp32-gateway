# Czynnosci zaawansowane: obserwacje protokolu

Profil: ecoMAX860P-LZ TOUCH, modul A 8.41.38.L0, panel 8.30.28.

Podczas kontrolowanej proby 2026-11-30 uzytkownik wykonal na fizycznym
panelu `Kasuj liczniki`, a nastepnie `Kasuj alarmy`. ESP zapisywalo ruch
pasywnie; nie wysylalo tych czynnosci.

## Kasuj liczniki

Polecenie panelu (80) do modulu kotla (69):

```text
68 0B 00 45 50 FC B1 71 06 4C 16
```

Odpowiedz po 70 ms:

```text
68 0A 00 00 45 FC 2C F1 06 16
```

Typ 113 / payload `06`; odpowiedz 241 bez payloadu. W odpowiedzi `06`
jest suma XOR, a nie kod wyniku. Potwierdzenie oznacza odbior polecenia;
nie ustalono niezaleznego odczytu wszystkich wyzerowanych licznikow.

ESP dopuszcza tylko ten opcode, dokladna wersje sterownika, swiezy odczyt
i osobne potwierdzenie wyzerowania. Wysyla raz, zapisuje wynik w dzienniku,
nie ponawia po timeout ani po restarcie. Testy automatyczne nie zeruja
licznikow fizycznego kotla.

## Kasuj alarmy

Historia odczytana z panelu zmienila sie z czterech wpisow na zero.
Odpowiedz pustej historii (typ 189, zrodlo 80):

```text
68 0D 00 00 50 FC B1 BD 00 00 00 C5 16
```

W przechwyceniu nie znaleziono osobnego polecenia kasowania alarmow.
Moze to byc lokalna operacja panelu. Obserwacja nie wyklucza istnienia
innego sposobu sterowania; nie daje jednak podstaw do zgadywania opcode.
Przycisk w ESP pozostaje niedostepny z wyjasnieniem i wskazaniem ekranu kotla.

`Wylaczanie serwisowe` rowniez nie ma ustalonego kontraktu zdalnego.
