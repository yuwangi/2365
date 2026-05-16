
interface WebFileEntry {
  path: string;
  name: string;
  isDirectory: boolean;
  file?: File;
  children?: WebFileEntry[];
}

class WebFileSystem {
  private files: Map<string, File> = new Map();
  private tree: Map<string, WebFileEntry[]> = new Map(); // dirPath -> entries

  // Mount files under a virtual prefix, e.g. "/left"
  mount(prefix: string, fileList: FileList) {
    // Clear previous mounts with this prefix? 
    // For simplicity, let's just clear everything if we are resetting, 
    // but here we might want to support independent left/right mounts.
    // Let's indiscriminately add to the map, assuming prefix handles collisions.
    
    // Actually, we should clean up old files under this prefix if we re-mount.
    this.cleanupPrefix(prefix);

    Array.from(fileList).forEach(file => {
      // file.webkitRelativePath: "Folder/sub/file.js"
      // we want: "/prefix/Folder/sub/file.js"
      
      const relPath = file.webkitRelativePath || file.name;
      const fullPath = `${prefix}/${relPath}`; // e.g. /left/Folder/file.js
      
      this.files.set(fullPath, file);
      this.buildTree(fullPath);
    });
  }
  
  private cleanupPrefix(prefix: string) {
      for (const key of this.files.keys()) {
          if (key.startsWith(prefix + '/')) {
              this.files.delete(key);
          }
      }
      // Tree cleanup is harder, let's just rebuild tree lazily or clear all if it's too complex
      // For this MVP, let's just clear everything if we mount? No, we need two folders.
      // Let's mostly rely on `files` map for reading. 
      // `readDir` needs the tree.
      // Let's just rebuild the tree from scratch from `files` map every time? It's cheap for reasonable file counts.
      this.rebuildTree();
  }

  // Register single files (non-directory selection)
  registerSingleFiles(fileList: FileList) {
      this.files.clear();
      this.tree.clear();
      Array.from(fileList).forEach(file => {
          const fullPath = '/' + file.name;
          this.files.set(fullPath, file);
      });
  }

  private rebuildTree() {
      this.tree.clear();
      for (const path of this.files.keys()) {
          this.buildTree(path);
      }
  }

  private buildTree(filePath: string) {
    // filePath: /left/Folder/sub/file.js
    // parts: [left, Folder, sub, file.js]
    const parts = filePath.split('/').filter(Boolean); 
    
    let currentPath = '';
    
    for (let i = 0; i < parts.length; i++) {
        const part = parts[i];
        const isLast = i === parts.length - 1;
        const parentPath = currentPath || '/'; // Root is '/'
        
        // currentPath for next iteration
        currentPath = parentPath === '/' ? '/' + part : parentPath + '/' + part;
        
        let entries = this.tree.get(parentPath);
        if (!entries) {
            entries = [];
            this.tree.set(parentPath, entries);
        }
        
        // Find if we already have this entry
        if (!entries.find(e => e.name === part)) {
            entries.push({
                name: part,
                path: currentPath,
                isDirectory: !isLast
            });
        }
    }
  }

  async readFile(path: string): Promise<string> {
    const file = this.files.get(path);
    // If not found, check if it's a directory?
    if (!file) throw new Error(`File not found: ${path}`);

    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = () => reject(reader.error);
      reader.readAsText(file);
    });
  }

  readDir(path: string): WebFileEntry[] {
      return this.tree.get(path) || [];
  }

  // Flattened list of all files under path
  readDirRecursive(rootPath: string): { path: string, relativePath: string, name: string }[] {
      const results: { path: string, relativePath: string, name: string }[] = [];
      
      // We iterate over all files in the map and check if they start with rootPath
      for (const [fullPath, file] of this.files.entries()) {
          if (fullPath.startsWith(rootPath)) {
              // Ensure it's not just a prefix match (e.g. /rootA matches /rootAB)
              // We normalized paths to start with / and end with nothing?
              // fullPath is /left/folder/file.js
              // rootPath is /left
              // relative: folder/file.js
              
              if (fullPath === rootPath) continue; // should not happen for file
              
              // Verify it's a child
              if (fullPath.startsWith(rootPath + '/')) {
                  const relativePath = fullPath.substring(rootPath.length + 1);
                  results.push({
                      path: fullPath,
                      relativePath: relativePath,
                      name: file.name // or basename? file.name is usually basename
                  });
              }
          }
      }
      return results;
  }
}

export const webFileSystem = new WebFileSystem();
