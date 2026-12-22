# Compact Heating Card

Kompaktowa karta termostatu dla Home Assistant (Lovelace).

**Status:** wersja rozwojowa 1.0.0 — kod opublikowany, nieprzetestowany jeszcze na docelowym Home Assistant.

## Możliwości

- bieżąca i zadana temperatura oraz zmiana nastawy strzałkami (usługa `climate.set_temperature`);
- niebieskie/neutralne/czerwone akcenty zależne od różnicy: **aktualna − referencyjna** (domyślnie aktualna nastawa; opcjonalnie stała temperatura HOME);
- wskaźnik rzeczywistego grzania z encji `heating_entity` albo atrybutu `hvac_action`;
- Boost uruchamiany przez istniejącą encję (np. `input_button`), bez zmiany logiki Node-RED;
- opcjonalne odliczanie z encji `timer`;
- trend z ostatnich 15 min wyłącznie jako mała strzałka przy temperaturze aktualnej;
- kompaktowy układ na telefon, jasny/ciemny motyw HA.

## Instalacja ręczna

1. Skopiuj `compact-heating-card.js` do `/config/www/compact-heating-card.js`.
2. W HA dodaj zasób dashboardu typu **JavaScript module**: `/local/compact-heating-card.js?v=1.0.0`.
3. Wklej konfigurację karty, podmieniając przykładowe identyfikatory encji na własne.

## HACS

W HACS dodaj `newborek/compact-heating-card` jako **Custom repository**, kategoria **Dashboard**. Zainstaluj kartę z HACS, a następnie dodaj ją do dashboardu. W razie potrzeby sprawdź, czy zasób JS jest poprawnie dodany. Pierwsza wersja nie ma jeszcze wydania GitHub Release.

## Przykład

```yaml
type: custom:compact-heating-card
name: Salon
icon: mdi:sofa
entity: climate.salon
boost_entity: input_button.boost_salon
timer_entity: timer.boost_salon
heating_entity: switch.relay16
step: 0.5
reference_temperature: 20
show_trend: true
trend_minutes: 15
trend_threshold: 0.1
grid_options:
  columns: 12
  rows: 2
```

**Uwaga:** encje powyżej są przykładowe. `heating_entity` powinno wskazywać rzeczywisty przekaźnik zasilania danej strefy; stan `on` jest interpretowany jako „Grzanie”.

## Opcje

| Opcja | Wymagana | Opis |
|---|---|---|
| `entity` | tak | Encja `climate` z nastawą `temperature` |
| `name` | nie | Tytuł karty |
| `icon` | nie | Ikona MDI |
| `temperature_entity` | nie | Osobny czujnik aktualnej temperatury |
| `heating_entity` | nie | Encja stanu grzania, `on` = grzanie |
| `boost_entity` | nie | `input_button`, `button`, `script` lub `automation` |
| `boost_service` | nie | Nadpisanie nazwy usługi Boost |
| `boost_service_data` | nie | Dodatkowe dane usługi Boost |
| `timer_entity` | nie | Timer do wyświetlania czasu |
| `reference_temperature` | nie | Stała temperatura odniesienia dla koloru (np. nastawa HOME); nie zmienia nastawy termostatu |
| `reference_temperature_entity` | nie | Encja z liczbową temperaturą odniesienia, np. `input_number.home_salon`; ma pierwszeństwo przed wartością stałą |
| `step` | nie | Skok nastawy, domyślnie 0.5 °C |
| `show_trend` | nie | Wskaźnik trendu, domyślnie włączony |
| `trend_minutes` | nie | Okno trendu, domyślnie 15 min |
| `trend_threshold` | nie | Próg zmiany, domyślnie 0.1 °C |

## Kolory niezależne od trybu ogrzewania

Ustaw `reference_temperature` osobno dla każdego pomieszczenia, np. 20 dla salonu i 19 dla sypialni. Zmiana presetu HOME/ECO/SLEEP lub nastawy termostatu nie zmieni wtedy koloru, jeśli temperatura aktualna się nie zmieniła. Temperatura poniżej odniesienia jest niebieska, blisko odniesienia neutralna, a powyżej przechodzi od żółtej do czerwonej. Progi i wygaszenie karty w stanie OFF pozostają bez zmian.

Opcjonalnie `reference_temperature_entity` może wskazywać helper lub czujnik liczbowy. Jeżeli jest niedostępny, karta użyje skonfigurowanej wartości stałej, a bez niej koloru neutralnego. Gdy nie skonfigurowano żadnej opcji, zachowane jest dotychczasowe odniesienie do bieżącej nastawy termostatu.

## Trend

Strzałka ↗/→/↘ wykorzystuje historię encji temperatury przez API `history/period`. Potrzebuje dostępnej historii ze źródła Recorder, obejmującej początek okna 15 minut. Gdy nie ma odpowiedniego punktu odniesienia, strzałka jest ukryta. Wskaźnik pokazuje kierunek, bez wartości liczbowej.

## Boost a Node-RED

Przycisk wywołuje usługę wskazanej encji. **Nie dodaje samodzielnie 30 min**: dodawanie czasu i priorytety trybów OFF/AUTO/MANUAL pozostają po stronie istniejącego sterownika Node-RED. Timer musi być powiązany z tym sterownikiem, aby odliczanie było zgodne.

## Status testów

Składnia JS została sprawdzona lokalnie. Brak testów integracyjnych z rzeczywistymi encjami w HA i na telefonie. Zgłoszenia oraz poprawki można prowadzić w zakładce Issues.
