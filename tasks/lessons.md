# Lessons

- **Mai killare un processo per porta senza identificarlo prima** (`ps -p <PID> -o command`). Su questo Mac le porte dei container (es. Grafana su :3000) sono tenute dal backend di Docker Desktop: killarlo butta giù TUTTI i container. Successo il 2026-07-10; recuperato con `open -a Docker`.
- Il dev server di tvtracker può finire su :3001 se :3000 è occupata (Grafana): leggere sempre il log di avvio per la porta effettiva prima dello smoke test.
