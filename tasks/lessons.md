# Lessons

- **Mai killare un processo per porta senza identificarlo prima** (`ps -p <PID> -o command`). Su questo Mac le porte dei container (es. Grafana su :3000) sono tenute dal backend di Docker Desktop: killarlo butta giù TUTTI i container. Successo il 2026-07-10; recuperato con `open -a Docker`.
- Il dev server di tvtracker può finire su :3001 se :3000 è occupata (Grafana): leggere sempre il log di avvio per la porta effettiva prima dello smoke test.
- **Quando un segno grafico viene cerchiato e "non serve", toglierlo ovunque**, non solo nella schermata dello screenshot. La barretta rosa era rimasta in Guarda e nella pagina serie e Giuseppe ha dovuto chiederlo di nuovo (2027-01-02). Se resta un dubbio su dove vale, chiederlo prima.
- A native popover closes on an outside tap but does not swallow it: the button underneath is pressed too. Over a page with one-tap actions, put the menu in a full-screen clear layer, and count the API calls when testing "tap outside".
- A mark that needs a legend is not clear: solid, outlined and faint season boxes looked like stray vertical bars. Use only filled and faint, equal widths, and say the rest in words.
