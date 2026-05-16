import { useEffect, useState } from 'react';
import { LandingPage } from './pages/LandingPage';
import { DiffPage } from './pages/DiffPage';
import { DirDiffPage } from './pages/DirDiffPage';
import { useElectron } from './hooks/useElectron';

type ViewState = 'landing' | 'diff' | 'dir-diff';

function App() {
  const [view, setView] = useState<ViewState>('landing');
  const [diffFiles, setDiffFiles] = useState<{file1: string, file2: string} | null>(null);
  const [diffDirs, setDiffDirs] = useState<{dir1: string, dir2: string} | null>(null);
  const electron = useElectron();

  useEffect(() => {
    const checkArgs = async () => {
      try {
        const args = await electron.invoke('app:getArgs');
        
        if (args) {
             const cleanArgs = args.filter((a: string) => 
               !a.startsWith('--') && 
               !a.toLowerCase().endsWith('electron') && 
               !a.endsWith('dist-electron/main.js') &&
               a !== '.'
             );
             
             if (cleanArgs.length >= 2) {
                 const p1 = cleanArgs[cleanArgs.length - 2];
                 const p2 = cleanArgs[cleanArgs.length - 1];
                 
                 const isDir = (p: string) => !p.split('/').pop()?.includes('.');
                 
                 if (isDir(p1) && isDir(p2)) {
                     setDiffDirs({ dir1: p1, dir2: p2 });
                     setView('dir-diff');
                 } else {
                     setDiffFiles({ file1: p1, file2: p2 });
                     setView('diff');
                 }
             }
        }
      } catch (e) {
        console.error('Failed to get args', e);
      }
    };
    
    checkArgs();
  }, [electron]);

  const handleFileSelect = (file1: string, file2: string) => {
    setDiffFiles({ file1, file2 });
    setView('diff');
  };

  const handleDirSelect = (dir1: string, dir2: string) => {
    setDiffDirs({ dir1, dir2 });
    setView('dir-diff');
  };

  const handleBack = () => {
    setView('landing');
    setDiffFiles(null);
    setDiffDirs(null);
  };

  return (
    <div className="h-screen w-screen bg-gray-900 text-white overflow-hidden font-sans">
      {view === 'landing' && (
        <LandingPage 
            onFileSelect={handleFileSelect} 
            onDirSelect={handleDirSelect} 
        />
      )}
      
      {view === 'diff' && diffFiles && (
        <DiffPage 
            file1={diffFiles.file1} 
            file2={diffFiles.file2} 
            onBack={handleBack}
        />
      )}
      
      {view === 'dir-diff' && diffDirs && (
        <DirDiffPage 
            dir1={diffDirs.dir1}
            dir2={diffDirs.dir2}
            onBack={handleBack}
        />
      )}
    </div>
  );
}

export default App;
