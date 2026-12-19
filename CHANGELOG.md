# Changelog

## 0.7.0-beta.75

- Naprawiono ostatnią blokadę zapisu ecoSTER 2 po RS485 w układzie 15-polowym ecoMAX860P3-O. Beta.74 prawidłowo wyliczała adres T2 (np. 25 dla temperatury dziennej), ale starsza lista bezpieczeństwa przepuszczała tylko adresy do 24 i zatrzymywała komendę przed wysłaniem. Teraz dopuszczane są wyłącznie zweryfikowane pola T2 w obu układach, nadal z ACK i odczytem zwrotnym.

## 0.7.0-beta.74

- Naprawiono rzeczywisty zapis ecoSTER 2 po RS485 dla ecoMAX860P3-O. Komenda 93 otrzymuje teraz adres z pełnego bloku termostatów (dla ramki 15-polowej: T2 dzienna to 25, nie 10 należące do T1). Zapis nadal wymaga ACK i świeżego odczytu zwrotnego.

## 0.7.0-beta.73

- ecoMAX860P3-O z ecoSTER: poprawiono przygotowanie zapisu temperatury pokojowej. Kafelek i Parametry użytkownika używają teraz tej samej, zweryfikowanej ścieżki RS485 93/ACK/220 dla temperatur dziennej, nocnej, Party i Wakacje.
- Gdy sterownik rzeczywiście raportuje drugi panel, Dane bieżące automatycznie pokazują osobny kafelek ecoSTER 2. Okno nastaw pozwala wybrać profile obu paneli; brak drugiego odczytu nie tworzy pustego kafelka.

## 0.7.0-beta.72

- ecoMAX860P3-O z ecoSTER 1.21.27: dodano odczyt rozszerzonej ramki 220 z 15 pozycjami na regulator zamiast wcześniejszego wariantu 12. Odczyt i konfiguracja obu ecoSTER-ów wracają do stanu zgodnego.
- Zapis nastawy T2 używa teraz zweryfikowanego kroku 15 pozycji z odebranej ramki (nie stałego kroku 12), wymaga ACK oraz świeżego odczytu zwrotnego. Nieznany albo niepełny wariant nadal nie odblokowuje zapisu.

## 0.7.0-beta.71

- Pasek postępu katalogu RS485 jest widoczny na każdym ekranie. Podczas pobierania zwykły raport JSON jest blokowany, a osobny eksport awaryjny oznacza plik jako niepełny.

## 0.7.0-beta.70

- ecoMAX860P3-O z modułem A 16.33.91.P1: dodano zweryfikowany zapis temperatury zadanej mieszacza 1 i 2 przez ich faktyczne pozycje menu RS485 (76 i 77). Każdy zapis wymaga ACK oraz nowego odczytu zwrotnego.

## 0.7.0-beta.69

- Przyspieszono jednorazowe pobieranie katalogu RS485 dla nowo rozpoznanego sterownika. Parametry użytkownika i serwisowe pojawiają się po pełnym, zweryfikowanym odczycie bez długiej przerwy po aktualizacji.
- Panel wyraźnie komunikuje pobieranie katalogu zamiast mylącego „Brak parametrów”.

## 0.7.0-beta.68

- ecoMAX860P3-O i inne sterowniki z własnym katalogiem RS485: nastawy temperatury pokojowej są odczytywane oraz zapisywane osobno dla ecoSTER T1 i T2. Drugi regulator używa zweryfikowanego przesunięcia 12 parametrów protokołu, a wynik wymaga ACK i świeżego odczytu zwrotnego właściwego panelu.
- Przy braku pełnej tabeli danego ecoSTER-a zapis nadal pozostaje zablokowany. Kafelek pokazuje stan odczytu; nie wysyła polecenia do innego regulatora ani do mieszacza.
- Sprawdzanie bet na GitHubie akceptuje najnowsze poprawne wydanie z ograniczonego okna stron. Długa historia wydań nie jest już błędnie zgłaszana jako awaria pobierania.
- Cyrkulacja Tapo: osobna historia ostatnich 96 zdarzeń od uruchomienia ESP, z temperaturą, progami, decyzją, poleceniem i niezależnym odczytem stanu gniazdka. Restart usuwa historię; odczyt na żądanie nie obciąża zwykłego odświeżania.
- Widoczne ostrzeżenie o utracie łączności, braku temperatury lub niepotwierdzonym wyłączeniu. Diagnostyka liczy nieudane odczyty i niepotwierdzone polecenia. Panel pokazuje również wykryte włączanie Tapo po powrocie zasilania.
- Progi, harmonogram i logika cyrkulacji pozostają bez zmian. Aktualizacja dodaje informacje potrzebne do wyjaśnienia zgłaszanych przerw sterowania; nie przesądza ich przyczyny.

## 0.7.0-beta.66

- Pellet: instrukcja kalibracji na podstawie dokumentacji HKS Lazar, z linkami do źródeł. Punkt 0% oznacza przyjęte minimum paliwa; poprawiono opis i potwierdzenie.
- Potwierdzone operacje mają zielony komunikat znikający po 6 sekundach. Błędy i ostrzeżenia nie są automatycznie ukrywane; przyjęcie punktu kalibracji nadal jest odróżniane od zakończenia procesu.
- Zapis aktywnej temperatury ecoSTER czeka do 45 sekund na opóźnione przekazanie celu z panelu pokojowego. Nadal wymaga dwóch nowych zgodnych odczytów i nie ponawia polecenia.

## 0.7.0-beta.65

- Mały pomarańczowy wykrzyknik na kafelku ecoSTER wskazuje brak aktualnego odczytu lub niepełne nastawy. Dotknięcie otwiera wyjaśnienie; ostrzeżenie znika po odzyskaniu danych.
- Ostrzeżenie wynika z dostępności danych, nie z niezmieniającej się temperatury. Nie zgaduje stanu baterii ani przyczyny przerwy.

## 0.7.0-beta.64

- Niepelna tabela ecoSTER, takze z pozostawionym echem poprzedniego zapisu, jest rozpoznawana jako brak nastaw. Odczyty temperatur pozostaja widoczne; komunikat wskazuje ponowne uruchomienie panelu pokojowego.
- Zapis aktywnej temperatury pokojowej wymaga poprawnych nastaw i zakresow, ACK, nowego odczytu tabeli oraz dwoch roznych nowych odczytow aktywnego celu. Samo echo zapisu nie jest sukcesem.
- Po ponownym przeslaniu poprawnej tabeli edycja nastaw wraca przy zwyklym odswiezeniu panelu. Brak automatycznego ponawiania niepotwierdzonych zapisow.

## 0.7.0-beta.63

- Test HTTP przy starcie konczy sie przed dopuszczeniem przegladarek do serwera; nie koliduje z ponownym laczeniem otwartych paneli.
- Kasuj liczniki: osobne potwierdzenie, znana wersja kotla i pojedyncze polecenie przechwycone z fizycznego panelu. ACK oznacza przyjecie polecenia, nie niezalezna weryfikacje licznikow.
- Kasuj alarmy pozostaje jawnie niedostepne z ESP: przechwycenie wykazalo wyczyszczenie historii w panelu, bez ustalonego polecenia RS485.

- Pusta tabela ecoSTER nie wyswietla juz fikcyjnych zer ani zakresow 0-0 w parametrach uzytkownika.

## 0.7.0-beta.62

- Poprawiony widok telefonu przy aktywnym wcześniejszym włączeniu kotła: pełny komunikat zawija się w szerokości panelu, zamiast rozszerzać stronę i pozostawiać pusty pas po prawej.
- Test regresji dla ekranów 320–844 px, obrotu telefonu i powiększonego tekstu; sprawdzenie, że komunikat nie jest ucinany.
- Zmiana dotyczy wyglądu komunikatu. Nastawy, harmonogramy i sposób sterowania pozostają bez zmian.

## 0.7.0-beta.61

- Tapo: ponowne połączenie i wymiana gniazdka mogą korzystać z konta zapisanego w ESP. Puste pola nie kasują danych; panel nie odczytuje hasła z urządzenia.
- Poprawienie hasła tego samego sparowanego gniazdka zachowuje tryb, progi i harmonogram oraz nie wymaga wcześniejszego potwierdzenia wyłączenia.
- Przy wymianie gniazdka panel odświeża stan starego urządzenia. Jeśli jest niedostępne, w trybie Wyłączona można potwierdzić jego fizyczne wyłączenie lub odłączenie od pompy. Potwierdzony stan ON nadal blokuje wymianę.
- Zmiana połączenia nie koliduje z trwającym poleceniem przekaźnika. Nowe gniazdko wymaga wybrania trybu sterowania; pomiary energii poprzedniego urządzenia są czyszczone.
- Błąd TPAP -2203 wyjaśnia odrzucenie danych logowania. Próby z odrzuconymi danymi pozostają wstrzymane do poprawienia hasła.

## 0.7.0-beta.60

- Dotychczasowy przycisk „Włącz kocioł” pozwala rozpocząć pracę przed najbliższym okresem harmonogramu. Okno potwierdzenia pokazuje jego datę i godzinę zakończenia według zegara kotła; etykieta przycisku pozostaje bez zmian.
- Zapis rozszerza tylko bieżącą przerwę do początku następnego okresu pracy. Harmonogram pozostaje włączony, a jego granica zakończenia pozostaje w sterowniku. Termostat, nastawy i zabezpieczenia nadal obowiązują.
- ESP przywraca pierwotny tydzień już na początku zaplanowanego okresu. Stan operacji jest utrwalany przed zapisem; po restarcie nie ponawia START. Ręczne STOP, utrata wiarygodnego czasu lub cofnięcie zegara powodują przywrócenie planu. Zewnętrzna zmiana tygodnia jest zachowywana.
- Zakres: potwierdzony harmonogram RS485 ecoMAX860P-LZ TOUCH, moduł A 8.41.38.L0 / panel 8.30.28. Pozostałe modele i lokalny ecoNET zachowują zwykłe START/STOP. Bez zakończenia okresu pracy funkcja nie rozszerza całego tygodnia.
- Testy planowania, rzeczywistego kodu obsługi na symulatorze kotła/NVS i potwierdzenia w przeglądarce. Nie wykonywano fizycznego rozpalania w ramach automatycznego testu.

## 0.7.0-beta.59

- Poprawka katalogu ecoMAX860P3-O (moduł A 16.33.91.P1, panel 16.11.10): drzewo z 274 elementami nie jest już odrzucane przez limit 256. Nadal obowiązują granice indeksów nastaw, kategorii, ramek i uprawnień.
- Pobieranie własnych nazw i opcji sterownika w krótkich partiach. Brak odpowiedzi ponawia bieżącą stronę z zachowaniem postępu; katalog nie musi zmieścić się w jednym 55-sekundowym odczycie. Panel pokazuje postęp, a raport zgodności zawiera etap pobierania.
- Sprawdzenie wersji, metadanych, języka i tożsamości przed udostępnieniem edycji. Niepełny lub zmieniony katalog pozostaje zablokowany. Tymczasowe dane są zwalniane po zakończeniu, przerwaniu lub zmianie połączenia.
- Regresja oparta na metadanych i strukturze nowego modelu: 198 pozycji, 106 odwołań do nastaw; bez danych osobowych i rzeczywistych temperatur klienta w plikach testowych. Fizyczny zapis na jego kotle wymaga potwierdzenia u właściciela; osobny protokół ecoSTER 1.21.27 nie jest objęty tą poprawką.

## 0.7.0-beta.58

- Spójne grafiki techniczne cyrkulacji CWU i podajnika pelletu. Czytelne rury z kierunkiem przepływu, zbiornik, pompa i kran oraz przekrój ślimaka z napędem i zasobnikiem.
- Spokojna animacja przepływu wody i powolny przesuw pelletu. Ruch zależy od potwierdzonego stanu urządzenia; wyłączenie lub brak aktualnego odczytu zatrzymuje animacje.
- Grafiki wektorowe renderowane w przeglądarce, bez filmów na ESP. Układ dopasowuje się do telefonu i respektuje ograniczenie animacji w ustawieniach systemu.
- Aktualne zrzuty ekranu w galerii i instrukcji. Zmiana wyglądu nie zmienia progów, harmonogramów, nastaw kotła ani odstępów odczytu.

## 0.7.0-beta.57

- Trzy niezależne odstępy w ustawieniach urządzenia: cykl odczytu ESP (domyślnie 3000 ms), odświeżanie strony (2000 ms) i zapis archiwum (60 s). Wybór jednostek s/ms, trwały zapis w ESP i przywracanie wartości domyślnych.
- Odbiór nadawanych ramek RS485 i kontrola zapisu nastaw działają niezależnie od tych odstępów. Bufor szczegółowy RAM nadal zapisuje co 10 s.
- Historia pokazuje wybrany odstęp; przy braku miejsca usuwa najstarsze godziny, zachowując rezerwę pamięci. Format wcześniejszego archiwum pozostaje zgodny.
- Ręczne OTA kasuje nieaktywny slot stopniowo i oddaje czas zadaniom sieci/UART po każdym bloku, zamiast długiej nieprzerwanej pętli zapisu.
- Aktualizacja z pliku firmware-ota.bin dostępna bezpośrednio w ustawieniach urządzenia: sprawdzenie obrazu, postęp wysyłania i potwierdzenie wersji po restarcie. Działa w LAN bez internetu.

## 0.7.0-beta.56

- Zegar kotła jest wyświetlany wyłącznie w ustawieniach urządzenia. Usunięto go z górnej zielonej belki; ręczna i automatyczna synchronizacja pozostają dostępne.

## 0.7.0-beta.55

- Zegar kotła na górnej belce i w ustawieniach urządzenia, z datą i wykrywaniem nieaktualnego odczytu RS485.
- Opcjonalna automatyczna synchronizacja godziny z NTP oraz przycisk „Synchronizuj teraz”. Czas polski uwzględnia zmianę lato/zima; automat działa bez przeglądarki i wymaga świeżej synchronizacji internetowej ESP.
- Zapis ramką TIME z własnego adresu ESP 0x56 potwierdzono na ecoMAX860P-LZ TOUCH (moduł A 8.41.38.L0, panel 8.30.28): próbna korekta o 20 sekund i przywrócenie aktualnego czasu zmieniły odczyty panelu kotła oraz ecoSTER. To nie jest potwierdzenie zgodności pozostałych modeli.
- Synchronizacja zachowuje datę, dzień tygodnia i pozostałe pola ramki. Koryguje różnicę ponad 10 sekund, maksymalnie 2 godziny w obrębie tej samej daty. Niepotwierdzony zapis wstrzymuje automat do jego ponownego włączenia. Ustawienie jest zapisywane w ESP; domyślnie automat jest wyłączony.
- Zegar z przeglądarki nie zastępuje świeżego czasu NTP. Dodatek używa istniejącego zadania panelu, bez nowego stosu zadania w RAM.

## 0.7.0-beta.54

- Bufory Wi-Fi i lwIP preferują PSRAM zgodnie z mechanizmem ESP-IDF. Stosy zadań, DMA i rezerwa ochronna pozostają w RAM-ie wewnętrznym. Zapas RAM-u po połączeniu VPN na testowanym urządzeniu wzrósł do około 82 kB. Próba 135 pobrań zasobów przez LAN przy aktywnym VPN przeszła bez restartu lub zatrzymania VPN; użytkownik potwierdził też pełne załadowanie panelu i temperatur przez Tailscale w telefonie na transmisji komórkowej. Długotrwała stabilność pozostaje do sprawdzenia.

## 0.7.0-beta.53

- Filtr panelu uwzględnia dopełnienie pakietów WireGuard i usuwa je przed przekazaniem do lwIP. Nadal przepuszcza tylko autoryzowany ruch TCP na port 80 ESP.
- Dodano liczniki przyjętych i odrzuconych pakietów panelu. Próba z telefonu rozpoczęła ładowanie strony, ale zabezpieczenie zatrzymało VPN po spadku zapasu RAM-u. Sam status połączenia nie oznacza jeszcze stabilnego dostępu.

## 0.7.0-beta.52

- Ujednolicono limit sesji, metadanych i uprawnień Tailnet do 16 peerów. Limit czterech blokował przyjęcie większej listy urządzeń; tablice pozostają w PSRAM.
- Dodano identyfikację odrzucenia mapy i synchronizacji peerów bez danych konta.

## 0.7.0-beta.51

- Dodano diagnostykę etapów zestawiania połączenia Tailscale i błędów TLS bez ujawniania klucza. Próba na sprzęcie nadal trwa; rejestracja i dostęp zdalny nie są jeszcze potwierdzone.

## 0.7.0-beta.50

- Pula sesji WireGuard korzysta z PSRAM i tego samego limitu czterech aktywnych peerów co MicroLink. Nie zajmuje dodatkowych 14,8 kB wewnętrznego RAM-u.
- Uruchomienie VPN czeka na zakończenie pracującego aktualizatora, aby nie nakładać dwóch początkowych szczytów użycia pamięci. Dodano pomiar minimalnej pamięci podczas próby VPN; progi ochronne pozostają bez zmian.

## 0.7.0-beta.49

- Poprawka lokalnego zapisu konfiguracji Tailnet: serwer ESP-IDF zwraca połączenie IPv4 jako adres mapowany IPv6. Rozpoznawane są oba formaty, przy zachowaniu blokady zmiany konfiguracji przez sam VPN.
- Dodatkowy test HTTP na rzeczywistym gnieździe sprawdza dojście autoryzowanego żądania do walidacji konfiguracji, bez zapisywania kluczy lub włączania VPN.

## 0.7.0-beta.48

- Eksperymentalny, opcjonalny klient Tailscale na tym samym ESP co panel. Konfiguracja w ustawieniach urządzenia; domyślnie wyłączony. Biblioteka MicroLink z projektu ESP32 Tailnet Gateway, połączenia bezpośrednie i DERP. Wymaga własnego konta Tailscale i klucza autoryzacyjnego.
- Dostęp do panelu po przypisanym IPv4 Tailscale, z zachowaniem logowania i reguł dostępu. Brak routowania sieci domowej i dostępu do portu mostu RS485. Konfigurację VPN można zmieniać lokalnie.
- Progi pamięci przed uruchomieniem i podczas pracy, przerwanie nieudanej próby po trzech minutach oraz wstrzymanie VPN po awarii ESP. Wyłączona funkcja nie uruchamia zadań MicroLink.
- Wspólna synchronizacja czasu dla aktualizatora i VPN, HTTPS z weryfikacją certyfikatów, trwałe klucze urządzenia oraz kontrola błędów zapisu tożsamości.
- Testy hosta i panelu nie zastępują testu fizycznego tunelu. Połączenie z telefonu spoza LAN i długotrwała stabilność wymagają sprawdzenia na urządzeniu.

## 0.7.0-beta.47

- Lżejsze odświeżanie: przeglądarka zapamiętuje nazwy, opisy i definicje menu. Bieżące wartości, stan połączenia i uprawnienia nadal są odczytywane także w tle. Zmiana katalogu, tożsamości sterownika lub restart ESP wymusza ponowne pobranie definicji. Eksport JSON pozostaje pełny.
- Zwykła historia surowych ramek zajmuje 256 KiB PSRAM. W diagnostyce można włączyć rozszerzony bufor 2 MiB na 10 minut. Przełączenie zachowuje najnowsze ramki; trzydniowe archiwum pomiarów i nastaw pozostaje bez zmian.
- Aktualizator GitHub i konsola USB uruchamiają swoje zadania na żądanie. Zadanie startowe oddaje stos po testach; nieużywana obsługa Tapo zwalnia zadanie i sesję. DNS konfiguracji korzysta z zadania Wi-Fi, a diagnostyka WebSocket z kolejki HTTP.
- Statystyki protokołu i tymczasowe kopie diagnostyczne korzystają z PSRAM. Raport zgodności jest zwalniany po 15 minutach. Ograniczono powtarzanie porównań niezmienionych nastaw w archiwum.
- Większy zapas stosu Tapo i Wi-Fi, pomiary wolnego stosu zadań w ustawieniach ESP oraz osobne liczniki przepełnienia FIFO i bufora UART. Odczyt RS485 i archiwizacja działają również podczas braku Wi-Fi, po zakończeniu testów startowych.
- Testy obejmują rzeczywisty kod C++ wraz z dwiema przeglądarkami: zmiany nastaw z zewnątrz, zakresy i uprawnienia, restart, utratę połączenia, zachowanie wpisywanego tekstu, odświeżanie w tle i usunięcie nieaktualnych nastaw z katalogu.

## 0.7.0-beta.46

- Bufor awaryjny diagnostyki RS485 jest przydzielany tylko wtedy, gdy nie uda się uruchomić głównego bufora w PSRAM. Nie rezerwuje stale 48 KiB wewnętrznego RAM-u.
- Dziennik i liczniki ramek korzystają z PSRAM. Bez dostępnej pamięci zewnętrznej mogą użyć RAM-u wewnętrznego; gdy przydzielenie tych buforów się nie powiedzie, pozostaje minimalny bufor diagnostyczny, a ramki nadal trafiają do dekoderów kotła.
- Zachowana pojemność historii ramek, dziennika i statystyk przy działającym PSRAM. Obsługa modeli kotłów pozostaje we wspólnym firmware.
- Testy obejmują 64 kombinacje odmowy przydzielenia pamięci, granice buforów i ponowną inicjalizację.

## 0.7.0-beta.45

- Aktualny stan kotła jest widoczny na zielonym pasku za nazwą sterownika, we wszystkich zakładkach. Na telefonie mieści się pod tytułem. Przy utracie aktualnego odczytu pokazuje „Brak odczytu”.

- Podpisy i wartości pod wykresami historii mają kolory odpowiadających im serii: m.in. kocioł i jego nastawa czerwone, CWU i jego nastawa niebieskie.
- Nazwa stanu kotła, np. Nadzór, ma kolor tego stanu na wykresie. Data i godzina pozostają neutralne.
- Kolory są zachowane przy wskazywaniu próbki myszą lub dotykiem, zmianie wykresu i ukrywaniu serii.

## 0.7.0-beta.44

- Dane bieżące automatycznie dodają kafelki kolejnych odczytanych mieszaczy, z temperaturą zmierzoną i zadaną.
- Skrót edycji mieszacza korzysta z jednoznacznej nazwy i grupy we własnym katalogu sterownika, jednostki °C oraz istniejącego, zweryfikowanego celu zapisu. Nie kopiuje indeksu nastawy innego modelu.
- Brak albo niejednoznaczność katalogu pozostawia odczyt celu obiegu. Pojawienie się katalogu odświeża przycisk edycji bez przeładowania strony.
- Zawiera graficzny schemat obiegów beta.43 i poprawki zgodności beta.42.

## 0.7.0-beta.43

- Graficzny schemat dla innych konfiguracji: kocioł, CWU, mieszacze z pompami, grzejniki i podłogówka w stylu dotychczasowego widoku. Grafiki SVG działają lokalnie.
- Temperatury kotła, CWU, obiegów, spalin, podajnika, powrotu, otoczenia, pokojów i pozostałych dostępnych czujników. Brak aktualnego odczytu pozostaje nieznany.
- Rodzaj obiegu na rysunku można zmienić lokalnie w przeglądarce; nie wysyła to nastaw do kotła. Połączenia na schemacie są poglądowe.
- Zachowano oryginalny schemat 23 i poprawki rozpoznawania katalogu oraz START/STOP z beta.42.

## 0.7.0-beta.42

- Standardowe START/STOP ecoMAX-P nie wymaga numeru firmware kotła autora. Osobne komunikaty wskazują brak identyfikacji, bieżącego stanu lub wersji modułu.
- Automatyczne pobieranie własnego katalogu menu 1.0 dla innych wersji ecoMAX-P, do 255 pozycji. Brak kopiowania indeksów profilu referencyjnego; kontrola wersji, metadanych, nazw, zakresów, uprawnień i odpowiedzi na zapis pozostaje.
- Schemat dla innych konfiguracji pokazuje obiegi odczytane ze sterownika, w tym dwa mieszacze. Schemat 23 pozostaje bez zmian.
- Raport zgodności zawiera stan i liczbę pozycji odkrytego katalogu. Nie wykonano automatycznych testów START/STOP ani zmian nastaw na kotle.


## 0.7.0-beta.41

- Poprawka wykryta podczas testu beta.40 na RS485: nazwy i kategorie pobierane po 8 pozycji, tabele opcji pojedynczo. Usunięto żądanie całej tabeli tekstowej naraz.
- Zachowano limit 1000 bajtów ramki oraz kontrolę języka, indeksu i liczby elementów odpowiedzi.
- Profil ecoMAX810P-L nadal wymaga potwierdzenia na instalacji właściciela; beta.41 zastępuje beta.40 w testach nowego menu.

## 0.7.0-beta.40

- Profil ecoMAX810P-L TOUCH: moduł A 10.40.186.R5, panel 10.14.50, 169 nastaw na podstawie raportu RS485.
- Pobieranie własnych nazw, jednostek, opcji i kategorii przez RS485, bez ecoNET. Kontrola wersji i uprawnień przed udostępnieniem edycji użytkownika i serwisu.
- Niepełne katalogi nie otrzymują nazw i indeksów z ecoMAX860P-LZ. Raport zgodności zawiera status i rzeczywiste odczytane tabele tekstowe.
- Ograniczenia: zapis na nowym wariancie czeka na test u właściciela; specjalne funkcje, termostat i harmonogramy nie uzyskują zgodności przez samą nazwę modelu.


## 0.7.0-beta.39 - 2026-11-03

- Raport zgodności kotła JSON w Narzędziach, Ustawieniach urządzenia i przy blokadzie modelu/tożsamości.
- Odczyt identyfikacji, modułów i katalogu także bez profilu zapisu; ograniczona lista odczytów RS485, limity czasu i raport częściowy z nasłuchu.
- Rozdzielone komunikaty nieobsługiwanego modelu i ESP przypisanego do innego kotła. Rzeczywiście wykryty model w nagłówku.
- Raport pomija hasła, sieć, UID i identyfikatory sprzętowe. Nie wysyła danych automatycznie, nie zmienia nastaw i nie odblokowuje niezweryfikowanego zapisu.
- Instrukcja zgłaszania nowego wariantu oraz testy anonimizacji, ramkowania i pobierania na telefonie.

## 0.7.0-beta.38 - 2026-11-02

- Przycisk Wlacz / Wylacz priorytet dostepny rowniez na gorze Cyrkulacji CWU.
- Stan jest wspolny z kafelkiem Temperatury CWU i potwierdzany odczytem kotla.
- Zmiana priorytetu nie zmienia trybu, progow ani harmonogramu gniazdka Tapo.
- Zapis i przywrocenie priorytetu sprawdzone na rzeczywistym kotle przez RS485.

## 0.7.0-beta.37 - 2026-11-02

- Przycisk Wylacz priorytet / Wlacz priorytet na kafelku temperatury CWU.
  Przelacza tryb pompy CWU miedzy Priorytet i Bez priorytetu, nie wybiera
  trybu Wylaczony i nie zmienia zadanej temperatury.
- Identyfikator i wartosci opcji sa rozpoznawane z katalogu sterownika,
  zamiast przyjmowac jeden indeks menu dla wszystkich modeli.
- Stan przycisku wynika z odczytu, takze po zmianie na ekranie kotla.
  Nieaktualne dane, niejednoznaczne tryby, blokada zapisu lub wylaczone
  grzanie CWU blokuja przycisk. Brak optymistycznego potwierdzania zapisu.
- Zapis korzysta z wybranej drogi RS485 / lokalny ecoNET oraz istniejacego
  potwierdzenia odczytem. Bledna lub nieznana odpowiedz nie ponawia zmiany.
- Zaktualizowane zdjecia panelu i instrukcja; dopasowanie kafelkow do przycisku.

## 0.7.0-beta.36 - 2026-11-02

- Cyrkulacja CWU: czytelny schemat zbiornika, zasilania i powrotu wody,
  poprawiona grafika pompy oraz realistyczny kran bez tla.
- Animowany obieg i rotor ruszaja tylko przy aktualnym, potwierdzonym
  stanie ON gniazdka. OFF lub utrata odczytu zatrzymuja ruch.
  Schemat nie sugeruje, ze kran w domu zostal otwarty.
- Pellet: prostszy podajnik slimakowy i spokojniejszy ruch granulek:
  przejazd 9,6 s, cykl slimaka 2,4 s, opadanie 1,6 s.
- Oba widoki dopasowuja geometrie do telefonu i respektuja ograniczenie
  ruchu. Bez filmow, nowych zapytan sieciowych lub zmian automatyki.
- Zaktualizowana galeria i instrukcja z obrazami interfejsu beta.36.

## 0.7.0-beta.35 - 2026-11-02

- W zakladce Pellet schemat zasobnika, podajnika slimakowego i kotla.
  Podczas aktywnego wyjscia podajnika obraca sie slimak i rotor,
  przesuwa pellet oraz dosypuje go do palnika.
- Ruch zalezy wylacznie od aktualnego boolowskiego stanu podajnika.
  OFF zatrzymuje slimak i dosypywanie. Brak lub utrata odczytu pokazuje
  stan nieznany i zatrzymuje animacje, zamiast sugerowac prace.
- Lekka grafika SVG/CSS, bez filmu, dodatkowego odpytywania i polecen
  do kotla. Respektuje ograniczenie ruchu w przegladarce.
- Widok dopasowany do telefonu i tabletu. Nowe zdjecie Pellet w galerii.
- Tapo: zmiana trybu, progow i harmonogramu zachowuje sesje. Nowe
  logowanie jest wymagane po zmianie urzadzenia, adresu lub danych konta.
- Szybsze ponowne laczenie po przejsciowym bledzie (1/3/7/15/30 s),
  wyszukiwanie po MAC dopiero po kolejnych niepowodzeniach. Limit czasu
  odpowiedzi HTTP 4 s; brak slepego ponawiania polecen przelaczania.
- Diagnostyka polaczenia ma etap, kod HTTP, czas i licznik logowania,
  takze przy przejsciowym bledzie, bez zapisywania go do flash co probe.

## 0.7.0-beta.34 - 2026-11-02

- Inny realistyczny, chromowany kran w przezroczystym PNG. Pelny ksztalt
  z zaokraglona wylewka, bez tla i bez plikow filmowych.
- Wyraznie niebieski strumien z ciagla animacja i ruchomymi refleksami,
  czytelny na jasnym tle. Woda nadal pokazuje potwierdzony stan gniazdka.
- Anuluj zmiany widoczne tylko po zmianie progow lub harmonogramu.
  Przycisk znika po anulowaniu, zapisie i recznym przywroceniu zapisanych
  wartosci. Odswiezanie zachowuje niedokonczone zmiany formularza.
- Mniejsze pola temperatury i osobny odstep przed przyciskami formularza,
  takze na telefonie. Przyciski nie stykaja sie z polami.
- Nowe zrzuty panelu i instrukcje, zachowana konfiguracja cyrkulacji,
  polaczenie Tapo, domowe Wi-Fi oraz nastawy kotla.

## 0.7.0-beta.33 - 2026-11-02

- Fotograficzny kran w przezroczystym PNG zamiast rysunku lub filmu.
  Grafika okolo 20 KiB; ruch wody realizuje lekka animacja SVG/CSS.
- PNG bez tla powstalo z materialu Pexels / Monsieur Sylvain z usunieciem
  tla narzedziem edycji obrazow. Zrodlo i opis adaptacji w paczce.
- Brak plikow filmowych i playera. Woda znika po wylaczeniu lub utracie
  odczytu. Obsluga ograniczenia ruchu w przegladarce.
- Funkcje beta.32 zachowane: reczne ON/OFF, widoczny harmonogram,
  opcjonalna cyrkulacja i odczyt energii z gniazdka.

## 0.7.0-beta.32 - 2026-11-02

- Ciagly, polprzezroczysty strumien wody z ruchomymi odbiciami i falami
  pod kranem zamiast kropel. Po wylaczeniu brak wody; nieznany stan
  zatrzymuje animacje. Lekka grafika SVG/CSS, bez filmu i plikow GIF.
- Tryb Recznie ma osobne Wlacz pompe / Wylacz pompe. Reczne wylaczenie
  zachowuje tryb Recznie. Wybor trybu nie uruchamia wylaczonej pompy.
- W trybie Automatycznie progi i opcjonalny harmonogram sa od razu
  widoczne. Zaznaczenie Uzywaj harmonogramu rozwija siatke tygodnia.
- Neutralne potwierdzenie zapisu nie sugeruje oczekiwania po odczytanym
  przelaczeniu. Aktualny stan nadal pochodzi z potwierdzenia gniazdka.
- Duzy przelacznik harmonogramu nad progami; usuniete zbedne opisy.
- Pobor mocy, energia dzienna/miesieczna i suma 7 dni z wykresem.
  Historia pochodzi z gniazdka; brakujace godziny nie staja sie zerami.
  P100/P105 ukrywaja sekcje energii, zachowujac sterowanie.
- Opcjonalna funkcja i dane logowania z beta.31 pozostaja zachowane.

## 0.7.0-beta.31 - 2026-11-01

- Cyrkulacja CWU: Automatycznie / Recznie / Wylaczona bez dodatkowego zapisu;
  przyciski nie zapisuja niedokonczonych zmian formularza.
- Animowany kran pokazuje potwierdzony stan P110. Po utracie odczytu
  woda znika, a panel pokazuje Stan nieznany; nie jest to pomiar przeplywu.
- Opcjonalne wlaczenie obslugi cyrkulacji, domyslnie wylaczone dla nowej
  instalacji. Migracja zachowuje aktywna konfiguracje dotychczasowego P110.
- Tryb Recznie pomija 30-sekundowa przerwe automatyki. Formularz progow
  i harmonogram sa zwijane; zapis formularza uruchamia tryb Auto.

- Wykrywanie i identyfikacja Tapo P100/P105/P110/P110M/P115 z KLAP v2
  lub TPAP. P110 testowany fizycznie; pozostale modele wymagaja sprawdzenia.
- Jeden klient i utrzymane polaczenie HTTP podczas uzgadniania TPAP,
  zamiast zamykania gniazda po kazdej odpowiedzi.
- Niepelna odpowiedz, blad sieci i zmiana IP wymuszaja zwolnienie klienta.
- Dokladny etap i kod bledu logowania pozostaja widoczne po wstrzymaniu
  prob; API podaje tez czas obliczen i wolny stos zadania pompki.
- Migracja beta.30 zachowuje zapisane dane i wstrzymanie odrzuconego
  logowania; aktualizacja sama nie ponawia blednych danych.

## 0.7.0-beta.30 - 2026-11-01

- Lokalna obsluga Tapo P110 przez TPAP: SPAKE2+ / P-256, wzajemne
  potwierdzenie hasla, AES-128-CCM i kontrola numeru kazdej odpowiedzi.
- Automatyczne wykrycie TPAP; KLAP pozostaje dla urzadzen, ktore go
  udostepniaja. Dzialajacy TPAP nie wymaga wlaczania zgodnosci innych firm.
- E-mail opcjonalny dla TPAP. Migracja beta.29 zachowuje progi, tydzien
  i MAC, ale wymaga jednokrotnego ponownego wpisania hasla dla TPAP.
- Odrzucone haslo wstrzymuje logowanie takze po restarcie, do zapisania
  poprawnych danych. Bledy sieci i brak odpowiedzi pozostaja osobne.
- Zachowanie histerezy przy odzyskiwaniu tego samego P110 po zmianie IP.
- Poprawiony komunikat zakonczenia wyszukiwania i widoczny protokol.
- Natywne testy rzeczywistego kodu: wektor RFC 9383, PBKDF2, AES-CCM,
  nieprawidlowy punkt, podpis, sekwencja, wariant TLS i blokada logowania.

## 0.7.0-beta.29 - 2026-11-01

- Zewnetrzna pompka cyrkulacyjna CWU przez lokalny Tapo P110 / KLAP v2.
  Wyszukiwanie w LAN, powiazanie MAC i identyfikatora, odzyskiwanie IP.
- Osobne menu: progi wlaczenia/wylaczenia, tryb automatyczny i reczny,
  opcjonalny tygodniowy harmonogram po 30 minut; dzialanie samodzielne ESP.
- Domyslnie nieaktywne. Pierwsze parowanie tylko odczytuje stan.
  Nie emuluje modulu C PLUM ani nie zmienia nastaw kotla.
- Odczyt zwrotny stanu, deduplikacja zapisow, ograniczone czasy sieci,
  ochrona przed brakiem temperatury oraz nieznanym czasem harmonogramu.
- Przy niedostepnym P110 stan jest nieznany; nie ma gwarancji fizycznego
  wylaczenia bez lacznosci. Szczegoly i konfiguracja: docs/POMPKA_CWU.md.
- Testy syntetycznej kryptografii, regul, harmonogramu i telefonu/komputera.
  Rzeczywiste parowanie i automatyke trzeba zweryfikowac na swoim P110.

## 0.7.0-beta.28 - 2026-10-21

- Ikona mocy pokazuje kolorowy, nieregularnie zmieniajacy ksztalt plomien
  zamiast pulsowania konturu. Symulacja 48 x 64 px dziala w przegladarce.
- Predkosc animacji wentylatora jest proporcjonalna do odczytanej mocy:
  25% = obrot co 3,2 s, 50% = 1,6 s, 100% = 0,8 s. To nie pomiar RPM.
- Postoj, zerowa moc i stare dane zatrzymuja ruch. Ograniczenie ruchu
  w systemie pozostawia statyczny plomien. Poza danymi biezacymi petla
  plomienia jest wstrzymywana. Bez nowych zapytan do kotla.
- Bez zmian nastaw, konfiguracji Wi-Fi ani protokolu RS485.

## 0.7.0-beta.27 - 2026-10-21

- Czytelniejsze male podpisy: lokalna czcionka Inter Medium, rozmiar
  12-13 px zamiast 9-10 px, ciemniejszy kolor i odstepy 17-18 px.
- Podpisy nastaw i pomiarow pod calym odczytem, z miejscem na opis celu
  biezacego. Duze liczby i kolejnosc kafelkow bez zmian.
- Wentylator obraca sie przy aktywnym wyjsciu lub dodatniej mocy, gdy
  stan wyjscia nie jest udostepniony. Plomien pulsuje przy dodatniej mocy.
- Animacje zatrzymuja sie przy nieaktualnym odczycie i postoju; respektuja
  ograniczenie ruchu w systemie telefonu. Tylko CSS, bez nowych zapytan.
- Kontrola czytelnosci i geometrii przy dziewieciu szerokosciach ekranu.
- Bez zmian komend RS485, nastaw kotla, Wi-Fi i historii pomiarow.

## 0.7.0-beta.26 - 2026-10-21

- Wybrana zakladka jest zapisana w adresie strony i wraca po odswiezeniu,
  logowaniu oraz ponownym wczytaniu panelu. Dzialaja przyciski Wstecz/Dalej.
  Przywrocenie widoku nie ponawia polecen do kotla; kazda karta ma wlasny adres.
- Zielona ikona z bialym plomieniem obok napisu ESP32 w menu bocznym,
  taka sama jak favicona. Zastepuje dotychczasowy maly symbol procesora.
- Staly rozmiar 32 px i wyrownanie z napisem na komputerze i telefonie.
  Oznaczenie ecoNET w jego trybie pozostaje bez zmian.
- Bez zmian nastaw kotla, komunikacji RS485 i konfiguracji urzadzenia.

## 0.7.0-beta.25 - 2026-10-21

- Lokalna favicona: bialy plomien na zielonym tle panelu, bez logo producenta.
- Ta sama ikona w panelu i diagnostyce, format SVG oraz ICO dla zgodnosci
  przegladarek i PNG 180 px dla skrotu na ekranie telefonu.
- Zasoby zapisane w firmware, bez pobierania ikon z internetu. Testy
  formatow, wymiarow i czytelnosci przy 16, 32 oraz 180 px.
- Bez zmian regulacji spalania, nastaw kotla i komunikacji RS485.

## 0.7.0-beta.24 - 2026-10-21

- Usuniety dodatkowy przycisk ustawien zaawansowanych z gory
  Parametrow serwisowych. Pozostaje jeden przycisk na dolnej belce.
- Dolny przycisk Ustawienia zaawansowane / 8888 ma zielony styl
  glownych przyciskow panelu. Bez zmian nastaw, uprawnien i komend.
- Test pojedynczego przycisku, jego koloru i nawigacji na telefonie
  oraz komputerze; zaktualizowane zrzuty ekranu i instrukcje.

## 0.7.0-beta.23 - 2026-10-21

- Dolna belka Parametrow serwisowych z przyciskiem Ustawienia zaawansowane
  i oznaczeniem menu 8888. U gory pozostaje kompaktowy skrot z tarcza.
- Opis odroznia kod fizycznego menu kotla od hasla logowania do ESP.
  Nie dodano nowego hasla ani zadnej zmiany nastaw czy komend RS485.
- Test obu drog nawigacji, dopasowania belki na telefonie i braku zapisu
  przy samym otwieraniu menu; nowy zrzut ekranu i aktualne instrukcje.

## 0.7.0-beta.22 - 2026-10-21

- Poprawka interpretacji poziomu paliwa na ecoMAX860P-LZ TOUCH,
  modul A 8.41.38.L0 / panel 8.30.28: kod powyzej 100 oznacza
  Kalibracja (CAL), a nie procenty pomniejszone o 101.
- Kalibracja jest widoczna na kafelku, w zakladce Pellet i na schemacie.
  Nie jest prezentowana jako pusty zasobnik ani zapisywana jako 0%
  w nowych probkach historii. Nie zmieniono juz zapisanych probek.
- Surowy kod i osobny stan kalibracji sa dostepne w odczytach JSON.
  Brak danych i nieaktualny odczyt nie sa uznawane za aktywna kalibracje.
- Zachowanie dotychczasowego kodowania przesunietego o 101 dla innych,
  nierozpoznanych wersji. Bez zmian polecen kalibracji i nastaw kotla.
- Testy dekodera, widokow 320/390/1280 px, zwyklego 0%, 100%, CAL
  i utraty odczytu; zaktualizowane instrukcje i galeria.

## 0.7.0-beta.21 - 2026-10-21

- Parametry serwisowe: osobna sekcja Ustawienia zaawansowane z dziewiecioma
  nastawami rozpoznanymi dla ecoMAX860P-LZ TOUCH / 8.41.38.L0.
  Dodatkowe potwierdzenie jest sprawdzane zarowno przy przygotowaniu,
  jak i wykonaniu zapisu. Inne menu producenta pozostaja zablokowane.
- Pellet: punkty kalibracji 100% i 0%, rozpoznane w pasywnym zapisie
  polecen fizycznego panelu 8.30.28 i odpowiedzi regulatora.
  Osobne potwierdzenie rzeczywistego poziomu, identyfikacja kotla,
  kontrola konfiguracji, pojedyncza wysylka i wynik ACK bez ponawiania.
  ACK nie oznacza ukonczenia ani poprawnosci calej kalibracji.
- Kasowanie alarmow i licznikow nadal nie jest udostepnione: obserwacja
  nacisniecia przy pustej liscie nie pozwolila ustalic polecenia.
  Harmonogram Cisza nocna nie ma jeszcze potwierdzonego mapowania.
- Testy protokolu i potwierdzen, widoki telefonu/komputera,
  zaktualizowana instrukcja i galeria. Bez automatycznych zmian nastaw.

## 0.7.0-beta.20 - 2026-10-21

- Odczyt ecoSTER przed zapisem rozroznia nieprawidlowe dane od opoznionej
  zgodnej ramki czujnikow. Przy samym opoznieniu czeka do 2 sekund,
  a przed dalszym krokiem ponownie odczytuje parametry termostatu.
  Normalny, zgodny odczyt nie ma dodatkowego oczekiwania.
- Znikanie starego bledu przygotowania nastawy dopiero po nowym, pelnym
  odczycie. Panel nie odtwarza go przy ponownym otwarciu strony, jezeli
  polaczenie i nastawa sa juz aktualne. Nieudany zapis nie jest ponawiany.
- Osobne oznaczenie rozpoczecia wysylki. Ostrzezenia po probie wyslania,
  przy nieznanym wyniku, niezgodnym modelu i braku lacznosci pozostaja widoczne.
- Zachowanie pierwotnej przyczyny bledu RS485 zamiast ogolnego komunikatu.
  Testy opoznionych danych, brakow, zmiany trybu i odzyskania odczytu.

## 0.7.0-beta.19 - 2026-10-20

- Ustawienia urzadzenia: rzeczywiste zajecie programu w aktywnym slocie OTA,
  wewnetrznej sterty RAM, sterty PSRAM oraz pamieci historii we flash.
  Wartosci zajete/wolne, procenty i osobne wskazniki dla kazdej puli.
- Parametry ESP: model i rewizja, rdzenie i taktowanie CPU, fizyczna pojemnosc
  flash, wersja ESP-IDF, czas od uruchomienia i przyczyna ostatniego restartu.
  Minimalna wolna pamiec i najwieksze wolne bloki pomagaja ocenic zapas RAM.
- Odczyt korzysta z dotychczasowego odswiezania panelu, bez nowych zapytan
  RS485. Dziala takze bez polaczenia z kotlem; utrata ESP usuwa stare wskazania.
- Nowe testy danych i widoku telefonu/komputera oraz aktualna galeria DEMO.
  Bez zmian nastaw kotla, konfiguracji Wi-Fi i formatu archiwum pomiarow.

## 0.7.0-beta.18 - 2026-10-19

- Pobieranie JSON do analizy pracy kotla z Narzedzi oraz Historii danych.
  Zakres 1/6/24/72 godziny, wszystkie dostepne zapisane probki bez redukcji do wykresu.
- Eksport uwzglednia temperatury, nastawy temperatur, moc, nadmuch, prace podajnika
  i pomp, stany kotla oraz dostepne dane pelletu i sondy lambda.
- Osobny trwaly rejestr odczytanych nastaw: poczatkowy stan, zmiany i potwierdzenie
  odczytu co 10 minut, autonomicznie bez otwartego panelu. Retencja do 3 dni.
  Obejmuje dostepne nastawy temperatur i odczytany katalog menu RS485, takze nastawy spalania.
  Zbieranie zaczyna sie po aktualizacji; nie odtwarza starszych ustawien.
- Jednostki, czas UTC, jawne braki danych/przerwy i stan archiwum. Czas zmiany nastawy
  oznacza jej zaobserwowanie przez ESP, nie dokladna chwile wydania komendy.
- Dane pobierane sa godzinami i skladane w przegladarce. Mozliwe anulowanie;
  bledna lub przerwana odpowiedz nie powoduje zapisania niepelnego pliku jako poprawnego.
- Eksport analityczny nie zawiera hasel, sieci, tokenow ani UID i nie wysyla polecen do kotla.
- Format istniejacego archiwum flash i zapisane w nim pomiary pozostaja bez zmian.

## 0.7.0-beta.17 - 2026-10-18

- Panel odpytuje ESP co 2 sekundy takze w karcie przegladarki dzialajacej w tle.
  Usunieto programowe zatrzymywanie odczytow zalezne od widocznosci strony.
- Powrot do karty lub okna wywoluje dodatkowy odczyt; nie resetuje ESP.
  Nie nakladaja sie rownolegle zapytania i pozostaje automatyczne wznowienie po bledzie odczytu.
- System telefonu lub przegladarka nadal moze usypiac aplikacje i ograniczac zegary w tle.
  ESP niezaleznie komunikuje sie z kotlem, takze bez otwartego panelu.
- Bez zmian nastaw kotla, schematu, tla, konfiguracji Wi-Fi i regul zapisu.

## 0.7.0-beta.16 - 2026-10-18

- Zwykle nastawy sa zapisywane jedna operacja po aktualnym odczycie kotla.
  Stara wartosc w formularzu nie blokuje zapisu po zmianie z innego urzadzenia.
  Limity, uprawnienia, identyfikacja i potwierdzenie odczytem pozostaja aktywne.
- Wynik zakonczonej operacji pozostaje dostepny, gdy drugi klient zaczyna kolejna.
  Panel czeka na jawnie zajete ESP, ale nie ponawia zapisu po utracie odpowiedzi.
- Piec kresek i szacowany procent sygnalu ESP na gornej belce; dBm w podpowiedzi.
- Wi-Fi zeruje licznik kolejnych prob po uzyskaniu IP, szybciej wznawia polaczenie
  i obsluguje utrate adresu IP bez restartu ESP. Ukryte karty nie odpytuja panelu.
- Brak zmian schematu, tla, nastaw kotla i danych zapisanych w NVS.

## 0.7.0-beta.15 - 2026-10-17

- Zwijana sekcja Diagnostyka lokalna w lewym menu; domyslnie zamknieta.
- Strzalka rozwija wszystkie pozycje ponizej: Pola danych, Katalog nastaw, API, Testy zapisu oraz adres urzadzenia.
- Obsluga myszka, dotykiem i klawiatura przez natywny element details; bez nowych zapytan do ESP i kotla.
- Pozostale menu, schemat, tlo i dzialanie diagnostyki z beta.14 bez zmian.

## 0.7.0-beta.14 - 2026-10-17

- Diagnostyka RS485: nazwy i opisy typow 10, 106, 107, 137, 185, 192, 234 i 235.
- Czytelny podglad czasu, modelu i temperatur z ramki ecoSTER, identyfikacji kotla oraz wersji i dat kompilacji modulow.
- Osobne oznaczenie Czesciowo rozpoznane: brakujace znaczenie pol pozostaje jawne, surowe dane sa zachowane w szczegolach.
- Otwarty podglad odswieza sie wraz z tabela, bez nowych zapytan RS485; zamkniecie zatrzymuje pobieranie podgladu.
- Testy granic, dat, wersji struktur i blednych ramek oraz widoku telefonu i komputera. Bez zmian schematu, tla i polecen zapisu.

## 0.7.0-beta.13 - 2026-10-17

- Widoczny przycisk Wroc do panelu w naglowku diagnostyki, dostepny rowniez po przewinieciu strony.
- Powrot jest tez dostepny w oknie logowania do diagnostyki; nie wymaga logowania ani historii przegladarki.
- Przycisk wraca do strony glownej tego samego ESP, takze po IP, wlasnej nazwie .local i przez siec Piec-Setup.

## 0.7.0-beta.12 - 2026-10-17

- Przywrocono dokladne poprzednie pliki schematu i jasnego tla, zamiast nowych grafik z beta.10.
- Schemat zachowuje pionowa kolumne wskaznikow po lewej, poprzedni kociol, grzejnik, mieszacz i CWU.
- Bez zmian geometrii i kolorow grafiki. Aktualne pomiary i stany pomp nadal sa odswiezane, stare odczyty czyszczone.
- Zachowano poprawki wyszukiwania aktualizacji z beta.11, Narzedzia i zmiane Wi-Fi.
- Testy kontroluja sumy SHA-256 obu przywroconych plikow, aby nie zastapic ich ponownie innymi grafikami.

## 0.7.0-beta.11 - 2026-10-17

- Aktualizator przeglada kolejne strony wydan GitHuba, zamiast tylko pierwszych pieciu pozycji.
- Wybiera najwyzsza zgodna wersje niezaleznie od kolejnosci listy; niepelny odczyt nie pokazuje Aktualne.
- Limity stron, pamieci i czasu; zachowane TLS, SHA-256, kontrola projektu oraz brak samoczynnej instalacji.
- Zmiana kanalu Stabilne i beta / Tylko stabilne zapisuje sie od razu, bez przelaczania automatycznych sprawdzen.

## 0.7.0-beta.10 - 2026-10-17

- Graficzny schemat kotla, mieszacza i CWU z aktualnymi temperaturami i stanem pomp.
- Wlasne fotograficzne tlo panelu, bez logo producenta kotla.
- Narzedzia: bezposrednia zmiana Wi-Fi z wyszukiwaniem sieci oraz ustawienia ESP Wi-Fi.
- Zmiana sieci i skanowanie zablokowane podczas operacji panelu lub aktualizacji.
- Instrukcja BOOT przy pustej pamieci, montazu DIN i doboru zewnetrznej anteny SMA.
- Bez zmian polecen RS485 i nastaw kotla. Testy poprawki nie zmieniaja ustawien urzadzenia.

## 0.7.0-beta.9 - 2026-10-17

- Domyslny panel admin / admin; siec Piec-Setup z haslem piecwifi.
- Bez losowego generowania hasel. Migracja poprzednich hasel automatycznych.
- Wlasne hasla panelu i Piec-Setup w Ustawieniach urzadzenia, trwale w NVS.
- Wymagane obecne haslo, token panelu i potwierdzenie restartu przy zmianie.
- Polaczenie ecoNET przeniesione do Narzedzi; Wyloguj pozostaje ostatnie.
- Ikona walca zamiast klosa przy Pellet.
- Czerwony okragly licznik aktywnych alarmow w menu, z kontrola aktualnosci.

## 0.7.0-beta.8 - 2026-10-17

- Aktualizacja przeniesiona do wspolnego gornego paska, bez osobnego wiersza.
- Aktualne dopiero po udanym sprawdzeniu; brak polaczenia nie udaje aktualnosci.
- Porownanie numeru wydania, oddzielnie od technicznego numeru kompilacji.
- Widoczne oznaczenie BETA i numer dostepnej wersji w podpowiedzi.
- Na telefonie czytelny uklad przyciskow w dwoch kolumnach.
- Przycisk nadal tylko otwiera ustawienia; instalacja wymaga potwierdzenia.

## 0.7.0-beta.7 - 2026-10-17

- Podpisane szybkie akcje Kafelki i Odswiez oraz rozwijane Narzedzia.
- Nazwy funkcji zamiast szeregu anonimowych ikon; Wyloguj na koncu listy.
- Obsluga Escape, klawiatury, zamykania poza menu i ekranow od 320 px.
- Dziewiaty zrzut w galerii i instrukcja uporzadkowanego paska.
- Bez zmian komunikacji, nastaw kotla, logowania i zachowania wylogowania.

## 0.7.0-beta.6 - 2026-10-17

- Przywrocona zielona kolorystyka panelu zgodnie z wyborem uzytkownika.
- Zasobnik pelletu wysrodkowany dokladnie nad procentem w kafelku.
- Test geometrii kafelka na komputerze i telefonie.
- Przycisk edycji ukladu w glownym pasku, mniej pustych wierszy nad kafelkami.
- Pozostale funkcje wersji beta.5 bez zmian.

## 0.7.0-beta.5 - 2026-10-17

- Zmienna kolejnosc kafelkow: mysz, dotyk i klawiatura, lokalny zapis ukladu.
- Graficzny poziom pelletu i procent; usuniete liczniki ESP i formularz wazony.
- Aktualizator pokazuje takze BETA, z wyborem kanalu i recznym potwierdzeniem.
- Porownywanie numerow beta, walidacja metadanych, digest i TLS zachowane.
- Fioletowy naglowek i lokalna czcionka Lato; osiem aktualnych zdjec panelu.
- Brak zmian w protokole i nastawach kotla.

## 0.7.0-beta.4 - 2026-10-17

- Wyszukaj sieci: lista Wi-Fi 2,4 GHz w instalatorze USB i konfiguracji
  przez telefon; reczne wpisanie nazwy zostaje dla sieci ukrytych.
- Siec konfiguracyjna Piec-Setup-XXXX, neutralne nazwy panelu i diagnostyki.
- Prosta instrukcja w 7 krokach, tabela regulatorow i termostatow ze statusem testow.

- Doprecyzowane dwa warianty sprzetu: ESP32-S3-RS485-CAN i -CAN-U.
- Ten sam firmware; wyjasnienie anteny SMA w -U i sprzetowej zmiany toru
  RF w wersji bez -U. Instalator wymienia oba modele.
- Galeria rzeczywistego panelu z szescioma zrzutami na sztucznych danych.
- Zdjecia obu modeli producenta, schemat G4 dla profilu referencyjnego.
- Poprawiony opis "Cel teraz" w kafelkach: tekst pod wartoscia, nie w ikonie.

## 0.7.0-beta.3 - 2026-10-17

- Optional stable-only GitHub checks, daily or manually, with a saved opt-out.
- Explicit owner confirmation before OTA; no mandatory or unattended installation.
- TLS, GitHub SHA-256, bounded transfers and image/project/version validation.
- Shared OTA flash lock and rejected new panel commands during installation.
- Private-to-public automatic migration remains blocked.
- Polish guide revision 3, update instructions and corrected transport selector.
- Stable-image GitHub installation remains unverified: no stable release exists yet.

## 0.7.0-beta.2 - 2026-10-16

- Clear Polish project title; repository address unchanged.
- Illustrated Polish installation and Wi-Fi guide, wiring diagram and offline guide bundle.
- Removed the two requested empty pellet tiles: flow and ESP-counted consumption.
- Default piec.local address with a persistent, editable hostname in ESP Wi-Fi.
- No changes to bus protocol, boiler settings or write validation.
- Removed public financial-support placeholders from the README and release description.

## 0.7.0-beta.1 - 2026-10-16

First public beta, based on the private 0.6.31 feature set.

- Wi-Fi, ecoNET credentials, controller UID, settings values and recordings
  removed from the published sources and firmware.
- Unique 128-bit device password generated on first boot, saved in NVS and
  retrieved over physical USB; no shared administrator password in firmware.
- First supported controller identity is enrolled from an actual response;
  later identity changes still block writes. Firmware/catalogue guards remain.
- Independent, locally stored UI assets: Lucide icons and an installation
  readings view replace manufacturer logos, images, font and hydraulic SVG.
- User/service settings, room thermostat profiles, weekly half-hour schedules,
  alarm history and three-day measurement archive retained.
- USB installation bundle, OTA image, privacy checks and connection guide.

The new first-boot provisioning and identity enrolment have NOT yet been
verified by flashing a second, factory-erased physical board. Do not interpret
this beta as certified or universally compatible boiler-control firmware.
