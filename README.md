# Desktop Date Time Widget

A lightweight Electron desktop widget for Windows. It shows only the day, date, month, year, and time.

The startup path is intentionally small: Electron creates the transparent frameless window first, the renderer paints the clock without IPC or config reads, and optional position-save listeners are attached after the window is visible.

## Setup

```bash
npm install
```

## Run

```bash
npm start
```

The app opens a transparent, frameless, taskbar-hidden window near the upper-middle of the primary display. It uses `show: false`, waits for `ready-to-show`, then calls `showInactive()`.

## Package

```bash
npm run dist
```

The packaged Windows app can be installed and launched directly from Windows startup.
