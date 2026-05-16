import { app, BrowserWindow, ipcMain, dialog } from 'electron'
import path from 'node:path'
import fs from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

// The built directory structure
//
// ├─┬─┬ dist
// │ │ └── index.html
// │ │
// │ ├─┬ dist-electron
// │ │ ├── main.js
// │ │ └── preload.js
// │
process.env.DIST = path.join(__dirname, '../dist')
process.env.VITE_PUBLIC = app.isPackaged ? process.env.DIST : path.join(process.env.DIST, '../public')

let win: BrowserWindow | null
// 🚧 Use ['ENV_NAME'] avoid vite:define plugin - Vite@2.x
const VITE_DEV_SERVER_URL = process.env['VITE_DEV_SERVER_URL']

function createWindow() {
  win = new BrowserWindow({
    width: 1200,
    height: 800,
    icon: path.join(process.env.VITE_PUBLIC as string, 'electron-vite.svg'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.mjs'),
    },
  })

  // Test active push message to Renderer-process.
  win.webContents.on('did-finish-load', () => {
    win?.webContents.send('main-process-message', (new Date).toLocaleString())
  })

  if (VITE_DEV_SERVER_URL) {
    win.loadURL(VITE_DEV_SERVER_URL)
  } else {
    // win.loadFile('dist/index.html')
    win.loadFile(path.join(process.env.DIST as string, 'index.html'))
  }
}

// Quit when all windows are closed, except on macOS. There, it's common
// for applications and their menu bar to stay active until the user quits
// explicitly with Cmd + Q.
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
    win = null
  }
})

app.on('activate', () => {
  // On OS X it's common to re-create a window in the app when the
  // dock icon is clicked and there are no other windows open.
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow()
  }
})

app.whenReady().then(() => {
  createWindow()

  ipcMain.handle('dialog:openFile', async () => {
    const { canceled, filePaths } = await dialog.showOpenDialog({
      properties: ['openFile'],
    })
    if (canceled) {
      return null
    } else {
      return filePaths[0]
    }
  })

  ipcMain.handle('dialog:openDirectory', async () => {
    const { canceled, filePaths } = await dialog.showOpenDialog({
      properties: ['openDirectory'],
    })
    if (canceled) {
      return null
    } else {
      return filePaths[0]
    }
  })

  ipcMain.handle('fs:readFile', async (_, filePath) => {
    try {
      const content = await fs.readFile(filePath, 'utf-8')
      return { content }
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : String(error)
      return { error: msg }
    }
  })

  ipcMain.handle('fs:readDir', async (_, dirPath) => {
    try {
       const entries = await fs.readdir(dirPath, { withFileTypes: true });
       // Sort: directories first
       entries.sort((a, b) => {
          if (a.isDirectory() === b.isDirectory()) return a.name.localeCompare(b.name);
          return a.isDirectory() ? -1 : 1;
       });
       
       return { 
         entries: entries.map(e => ({
           name: e.name,
           isDirectory: e.isDirectory(),
           path: path.join(dirPath, e.name)
         }))
       };
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : String(error)
      return { error: msg }
    }
  })

  // Recursive read for Folder Diff
  ipcMain.handle('fs:readDirRecursive', async (_, dirPath) => {
      try {
          // Helper to recursively read
          async function getFiles(dir: string): Promise<any[]> {
            const dirents = await fs.readdir(dir, { withFileTypes: true });
            const files = await Promise.all(dirents.map(async (dirent) => {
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
            return Array.prototype.concat(...files);
          }
          
          const files = await getFiles(dirPath);
          return { files };
      } catch (error: unknown) {
          const msg = error instanceof Error ? error.message : String(error);
          return { error: msg };
      }
  })

  ipcMain.handle('app:getArgs', () => {
    return process.argv
  })
})
