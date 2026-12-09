# Trans Park — Masterplan Stock Dashboard

Interactive commercial unit stock management dashboard for **Trans Park Lampung** (67 units), **Trans Park Jember** (18 units), and **Trans Park Kupang** (65 units), with a hideable project navigation pane, CSV import/export, Google Sheets live sync, and high-resolution PNG slide exports.

## Project Structure

```text
transpark-lampung-masterplan/
├── index.html                 # Multi-project dashboard entry point
├── assets/
│   ├── masterplan-base.png    # Lampung base map (transparent PNG)
│   ├── masterplan-top.png     # Lampung architectural linework top layer
│   ├── transpark-logo.png     # Lampung logo
│   ├── jember-base.png        # Jember base map
│   ├── jember-top.png         # Jember architectural linework top layer
│   ├── jember-logo.png        # Jember logo
│   ├── kupang-base.png        # Kupang base map
│   └── kupang-logo.png        # Kupang logo
├── styles/
│   └── main.css               # Custom SVG overlay, KPI, and scrollbar styles
├── js/
│   ├── units-data.js          # Status config, project registry, and calibrated unit layouts
│   └── app.js                 # Multi-project state, SVG rendering, pan/zoom, exports, Sheets sync
├── .gitignore
└── README.md
```

## Running Locally

Serve the project over HTTP (required for PNG slide exports):

```bash
python3 -m http.server 8000
```

Then open <http://localhost:8000> in your browser.
