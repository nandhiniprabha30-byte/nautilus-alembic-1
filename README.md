# Nautilus Alembic

A 2D underwater abyssal laboratory platformer and condensation simulation built with **HTML, CSS, and JavaScript** using the HTML5 Canvas API and procedural Web Audio API.

This is a college team project developed step by step with guidance from our senior mentor.

---

## About the Game

You pilot a deep-sea diver inside an abyssal trench laboratory. Your goal is to activate the two-node alembic, keep **chamber temperature** inside the safe green range, vent **central pressure** before it hits redline, prevent the **elixir flask** from overheating, and isolate pure elixir across two depths:

- **Level 1 — Introduction to Alembic (`1,850m Abyssal Vent`):** Learn movement, updrafts, condensation, temperature regulation, and elixir isolation with on-screen beginner tips and no hazards.
- **Level 2 — High-Pressure Finale (`4,200m Hadal Trench`):** Faster heat and pressure buildup, periodic abyssal pressure surges, and moving depth-gradient hazards to dodge.

---

## Controls

| Key | Action |
| :--- | :--- |
| `A` / `D` or `←` / `→` | Move diver left / right |
| `W` | Jump / climb hydro-bubble updrafts |
| `↑` / `↓` | Increase / decrease chamber temperature |
| `Space` | Activate condensation / inject vapor pulse |
| `E` | Interact (vent Ballast Valve, prime chamber, isolate pure elixir) |
| `R` | Restart current level |
| `Esc` | Pause / resume |

On-screen mouse and touch buttons are also provided below the game canvas.

---

## How to Run Locally

No installation or build step is required.

1. **Quickest way:** Open `index.html` directly in any modern web browser (Chrome, Edge, Firefox).
2. **Recommended (VS Code):**
   - Open this folder in Visual Studio Code.
   - Install the **Live Server** extension if you don't have it.
   - Right-click `index.html` and select **Open with Live Server**.

---

## Project Structure

```text
nautilus-alembic-1/
├── index.html   # Page structure, HUD gauges, overlays, and canvas element
├── style.css    # Theme, layout, HUD gauge states, overlays, and responsive styles
├── script.js    # Game loop, physics, survival systems, levels, rendering, and audio
├── README.md    # Project overview, controls, and setup guide
└── .gitignore   # Tells Git which temporary/local files to ignore
```

---

## Team Workflow (GitHub)

To keep the game working for everyone on the team:

- Keep the `main` branch playable at all times.
- Create a short branch for each feature or fix (for example: `feature/level-2-map` or `fix/temp-band`).
- Open a **Pull Request (PR)** on GitHub so our senior mentor can review changes before merging into `main`.

---

## Planned Improvements

- Match the green optimal-temperature bar on the HUD to Level 2's range (`40–64°C`).
- Add elapsed time and purity details to the Game Over screen.
- Expand level layouts toward deeper side-scrolling exploration and collectible elixir items.
- Split `script.js` into smaller modules (e.g., player, levels, hazards, HUD, rendering) so teammates can work in parallel more easily.
- Optional custom artwork/audio assets and live hosting via GitHub Pages.
