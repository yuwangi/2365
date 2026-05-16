import { webFileSystem } from '../utils/webFileSystem';

// Mock for Web/Docker environment
const mockIpcRenderer = {
    invoke: async (channel: string, ...args: any[]) => {
        // console.log(`[Web Mode] Invoke: ${channel}`, args);
        if (channel === 'app:getArgs') return [];
        
        // These dialogs are now handled by UI input elements in LandingPage
        // But if invoked programmatically, we can return null or error
        if (channel === 'dialog:openFile') {
            return null; 
        }
        if (channel === 'dialog:openDirectory') {
            return null;
        }
        
        if (channel === 'fs:readFile') {
            try {
                const content = await webFileSystem.readFile(args[0]);
                return { content };
            } catch (error: unknown) {
                const msg = error instanceof Error ? error.message : String(error);
                return { error: msg };
            }
        }
        
        if (channel === 'fs:readDir') {
             try {
                 const entries = webFileSystem.readDir(args[0]);
                 return { entries };
             } catch (error: unknown) {
                 const msg = error instanceof Error ? error.message : String(error);
                 return { error: msg };
             }
        }

        if (channel === 'fs:readDirRecursive') {
             try {
                 const files = webFileSystem.readDirRecursive(args[0]);
                 return { files };
             } catch (error: unknown) {
                 const msg = error instanceof Error ? error.message : String(error);
                 return { error: msg };
             }
        }

        return null;
    },
    send: (channel: string, ...args: any[]) => {
        console.log(`[Web Mode] Send: ${channel}`, args);
    },
    on: (channel: string, _func: (...args: any[]) => void) => {
        console.log(`[Web Mode] On: ${channel}`);
    },
    off: (channel: string, _func: (...args: any[]) => void) => {
        console.log(`[Web Mode] Off: ${channel}`);
    }
};

export const useElectron = () => {
  return window.ipcRenderer || mockIpcRenderer;
};
