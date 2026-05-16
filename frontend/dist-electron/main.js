import { app, BrowserWindow, ipcMain, dialog } from "electron";
import path from "node:path";
import fs from "node:fs/promises";
import { fileURLToPath } from "node:url";
const __dirname$1 = path.dirname(fileURLToPath(import.meta.url));
process.env.DIST = path.join(__dirname$1, "../dist");
process.env.VITE_PUBLIC = app.isPackaged ? process.env.DIST : path.join(process.env.DIST, "../public");
let win;
const VITE_DEV_SERVER_URL = process.env["VITE_DEV_SERVER_URL"];
function createWindow() {
  win = new BrowserWindow({
    width: 1200,
    height: 800,
    icon: path.join(process.env.VITE_PUBLIC, "electron-vite.svg"),
    webPreferences: {
      preload: path.join(__dirname$1, "preload.mjs")
    }
  });
  win.webContents.on("did-finish-load", () => {
    win == null ? void 0 : win.webContents.send("main-process-message", (/* @__PURE__ */ new Date()).toLocaleString());
  });
  if (VITE_DEV_SERVER_URL) {
    win.loadURL(VITE_DEV_SERVER_URL);
  } else {
    win.loadFile(path.join(process.env.DIST, "index.html"));
  }
}
app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
    win = null;
  }
});
app.on("activate", () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});
app.whenReady().then(() => {
  createWindow();
  ipcMain.handle("dialog:openFile", async () => {
    const { canceled, filePaths } = await dialog.showOpenDialog({
      properties: ["openFile"]
    });
    if (canceled) {
      return null;
    } else {
      return filePaths[0];
    }
  });
  ipcMain.handle("dialog:openDirectory", async () => {
    const { canceled, filePaths } = await dialog.showOpenDialog({
      properties: ["openDirectory"]
    });
    if (canceled) {
      return null;
    } else {
      return filePaths[0];
    }
  });
  ipcMain.handle("fs:readFile", async (_, filePath) => {
    try {
      const content = await fs.readFile(filePath, "utf-8");
      return { content };
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      return { error: msg };
    }
  });
  ipcMain.handle("fs:readDir", async (_, dirPath) => {
    try {
      const entries = await fs.readdir(dirPath, { withFileTypes: true });
      entries.sort((a, b) => {
        if (a.isDirectory() === b.isDirectory()) return a.name.localeCompare(b.name);
        return a.isDirectory() ? -1 : 1;
      });
      return {
        entries: entries.map((e) => ({
          name: e.name,
          isDirectory: e.isDirectory(),
          path: path.join(dirPath, e.name)
        }))
      };
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      return { error: msg };
    }
  });
  ipcMain.handle("fs:readDirRecursive", async (_, dirPath) => {
    try {
      async function getFiles(dir) {
        const dirents = await fs.readdir(dir, { withFileTypes: true });
        const files2 = await Promise.all(dirents.map(async (dirent) => {
          const res = path.resolve(dir, dirent.name);
          if (dirent.isDirectory()) {
            return getFiles(res);
          } else {
            return {
              path: res,
              relativePath: path.relative(dirPath, res),
              name: dirent.name
            };
          }
        }));
        return Array.prototype.concat(...files2);
      }
      const files = await getFiles(dirPath);
      return { files };
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      return { error: msg };
    }
  });
  ipcMain.handle("app:getArgs", () => {
    return process.argv;
  });
});
