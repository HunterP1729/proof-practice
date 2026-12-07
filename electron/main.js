// Desktop shell: serves the static app from inside the package over an app:// scheme
// (ES modules and fetch() don't work from file://) and opens it in its own window.

import { BrowserWindow, app, net, protocol, session, shell } from "electron";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const ORIGIN = "app://proof-practice";

// Must run before the app is ready. "standard" + "secure" give the page a real origin,
// so localStorage persists between launches.
protocol.registerSchemesAsPrivileged([
  { scheme: "app", privileges: { standard: true, secure: true, supportFetchAPI: true } },
]);

function serveApp(request) {
  const { pathname } = new URL(request.url);
  const file = path.normalize(path.join(ROOT, decodeURIComponent(pathname === "/" ? "/index.html" : pathname)));
  if (!file.startsWith(ROOT + path.sep)) return new Response("Not found", { status: 404 });
  return net.fetch(pathToFileURL(file).toString());
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1200,
    height: 900,
    minWidth: 380,
    minHeight: 500,
    title: "Proof Practice",
    icon: path.join(ROOT, "build", "icon.png"),
    autoHideMenuBar: true,
    backgroundColor: "#1b1430",
    webPreferences: { contextIsolation: true, sandbox: true },
  });
  // Links that leave the app open in the system browser.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith("https:")) shell.openExternal(url);
    return { action: "deny" };
  });
  win.webContents.on("will-navigate", (event, url) => {
    if (!url.startsWith(ORIGIN)) event.preventDefault();
  });
  win.loadURL(`${ORIGIN}/index.html`);
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on("second-instance", () => {
    const [win] = BrowserWindow.getAllWindows();
    if (win) {
      if (win.isMinimized()) win.restore();
      win.focus();
    }
  });
  app.whenReady().then(() => {
    protocol.handle("app", serveApp);
    createWindow();
    app.on("activate", () => {
      if (!BrowserWindow.getAllWindows().length) createWindow();
    });
  });
  // Chromium writes localStorage lazily; make sure progress is on disk before exiting.
  app.on("before-quit", () => session.defaultSession.flushStorageData());
  app.on("window-all-closed", () => {
    if (process.platform !== "darwin") app.quit();
  });
}
