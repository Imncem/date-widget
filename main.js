const { app, BrowserWindow, screen } = require('electron');
const path = require('path');

const WIDGET_WIDTH = 900;
const WIDGET_HEIGHT = 260;
const TOP_OFFSET = 120;
const DISPLAY_REPOSITION_DELAY_MS = 500;
const INITIAL_SHOW_FALLBACK_MS = 1200;

let widgetWindow;
let repositionTimer;
let initialShowTimer;

const hasSingleInstanceLock = app.requestSingleInstanceLock();

if (!hasSingleInstanceLock) {
  app.quit();
}

function getPrimaryArea() {
  const display = screen.getPrimaryDisplay();
  return display.workArea || display.bounds;
}

function clamp(value, min, max) {
  if (max < min) {
    return min;
  }

  return Math.min(Math.max(value, min), max);
}

function getTopCenterPosition() {
  const area = getPrimaryArea();
  const centeredX = Math.round(area.x + (area.width - WIDGET_WIDTH) / 2);
  const topY = Math.round(area.y + TOP_OFFSET);

  return {
    x: clamp(centeredX, area.x, area.x + area.width - WIDGET_WIDTH),
    y: clamp(topY, area.y, area.y + area.height - WIDGET_HEIGHT)
  };
}

function isWindowVisibleOnAnyDisplay(x, y, width, height) {
  return screen.getAllDisplays().some((display) => {
    const area = display.workArea || display.bounds;

    return (
      x < area.x + area.width &&
      x + width > area.x &&
      y < area.y + area.height &&
      y + height > area.y
    );
  });
}

function isPointInsideAnyDisplay(x, y) {
  return screen.getAllDisplays().some((display) => {
    const area = display.workArea || display.bounds;

    return (
      x >= area.x &&
      x < area.x + area.width &&
      y >= area.y &&
      y < area.y + area.height
    );
  });
}

function repositionWidget() {
  if (!widgetWindow || widgetWindow.isDestroyed()) {
    return;
  }

  const [currentX, currentY] = widgetWindow.getPosition();
  const [currentWidth, currentHeight] = widgetWindow.getSize();
  const currentPositionIsVisible = isWindowVisibleOnAnyDisplay(
    currentX,
    currentY,
    currentWidth,
    currentHeight
  );
  const nextPosition = getTopCenterPosition();

  if (!isPointInsideAnyDisplay(nextPosition.x, nextPosition.y)) {
    const fallback = getTopCenterPosition();
    widgetWindow.setPosition(fallback.x, fallback.y, false);
    return;
  }

  if (!currentPositionIsVisible) {
    widgetWindow.setPosition(nextPosition.x, nextPosition.y, false);
    return;
  }

  widgetWindow.setPosition(nextPosition.x, nextPosition.y, false);
}

function scheduleRepositionWidget() {
  clearTimeout(repositionTimer);
  repositionTimer = setTimeout(repositionWidget, DISPLAY_REPOSITION_DELAY_MS);
}

function showWidgetWindow() {
  if (!widgetWindow || widgetWindow.isDestroyed() || widgetWindow.isVisible()) {
    return;
  }

  clearTimeout(initialShowTimer);
  repositionWidget();
  widgetWindow.showInactive();
}

function createWidgetWindow() {
  const { x, y } = getTopCenterPosition();

  widgetWindow = new BrowserWindow({
    width: WIDGET_WIDTH,
    height: WIDGET_HEIGHT,
    x,
    y,
    show: false,
    frame: false,
    transparent: true,
    resizable: false,
    movable: true,
    alwaysOnTop: false,
    focusable: false,
    skipTaskbar: true,
    hasShadow: false,
    backgroundColor: '#00000000',
    title: 'Desktop Date Time Widget',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
      backgroundThrottling: false
    }
  });

  widgetWindow.setMenuBarVisibility(false);

  widgetWindow.once('ready-to-show', showWidgetWindow);
  widgetWindow.webContents.once('dom-ready', showWidgetWindow);
  initialShowTimer = setTimeout(showWidgetWindow, INITIAL_SHOW_FALLBACK_MS);

  widgetWindow.loadFile(path.join(__dirname, 'renderer', 'index.html')).then(showWidgetWindow).catch((error) => {
    console.error('Failed to load widget renderer:', error);
    showWidgetWindow();
  });
}

if (hasSingleInstanceLock) {
  app.on('second-instance', () => {
    showWidgetWindow();
  });

  app.whenReady().then(() => {
    createWidgetWindow();

    screen.on('display-added', scheduleRepositionWidget);
    screen.on('display-removed', scheduleRepositionWidget);
    screen.on('display-metrics-changed', scheduleRepositionWidget);

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) {
        createWidgetWindow();
      }
    });
  });
}

app.on('window-all-closed', (event) => {
  event.preventDefault();
});
