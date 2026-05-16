import React, { useRef, useState } from 'react';
import { useElectron } from '../hooks/useElectron';
import { webFileSystem } from '../utils/webFileSystem';
import { FolderUp, FileUp, ArrowRight } from 'lucide-react';

interface LandingPageProps {
  onFileSelect: (file1: string, file2: string) => void;
  onDirSelect: (dir1: string, dir2: string) => void;
}

declare module 'react' {
  interface InputHTMLAttributes<T> extends React.HTMLAttributes<T> {
    webkitdirectory?: string;
    directory?: string;
  }
}

export const LandingPage: React.FC<LandingPageProps> = ({ onFileSelect, onDirSelect }) => {
  const electron = useElectron();
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // Refs for two separate folder inputs in Web Mode
  const dirInputLeftRef = useRef<HTMLInputElement>(null);
  const dirInputRightRef = useRef<HTMLInputElement>(null);
  
  const isWebMode = !window.ipcRenderer;
  const [mode, setMode] = useState<'initial' | 'dir-setup'>('initial');
  
  // State for Directory Comparison Setup
  const [leftDirName, setLeftDirName] = useState<string | null>(null);
  const [rightDirName, setRightDirName] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // --- File Comparison Handlers ---
  const handleFileClick = async () => {
    setErrorMsg(null);
    if (isWebMode) {
        if (fileInputRef.current) fileInputRef.current.click();
        return;
    }
    // Electron Mode
    const file1 = await electron.invoke('dialog:openFile');
    if (!file1) return;
    const file2 = await electron.invoke('dialog:openFile');
    if (!file2) return;
    onFileSelect(file1, file2);
  };

  const handleWebFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      if (e.target.files) {
          if (e.target.files.length !== 2) {
              setErrorMsg("请同时选择且仅选择 2 个文件进行对比");
              if (e.target.value) e.target.value = '';
              return;
          }
          setErrorMsg(null);
          webFileSystem.registerSingleFiles(e.target.files);
          const f1 = e.target.files[0];
          const f2 = e.target.files[1];
          onFileSelect('/' + f1.name, '/' + f2.name);
      }
      if (e.target.value) e.target.value = '';
  };



  const handleWebDirLeft = (e: React.ChangeEvent<HTMLInputElement>) => {
      if (e.target.files && e.target.files.length > 0) {
          // Mount to /left
          webFileSystem.mount('/left', e.target.files);
          // Get root name for display
          const rootName = e.target.files[0].webkitRelativePath.split('/')[0];
          setLeftDirName(rootName);
      }
      if (e.target.value) e.target.value = '';
  }

  const handleWebDirRight = (e: React.ChangeEvent<HTMLInputElement>) => {
      if (e.target.files && e.target.files.length > 0) {
          // Mount to /right
          webFileSystem.mount('/right', e.target.files);
           const rootName = e.target.files[0].webkitRelativePath.split('/')[0];
          setRightDirName(rootName);
      }
      if (e.target.value) e.target.value = '';
  }
  
  const handleStartDirCompare = async () => {
      if (isWebMode) {
          if (leftDirName && rightDirName) {
              // We pass the virtual paths
              onDirSelect('/left/' + leftDirName, '/right/' + rightDirName);
          }
      } else {
          // Electron Mode - Sequential Dialogs
          const dir1 = await electron.invoke('dialog:openDirectory');
          if (!dir1) return;
          const dir2 = await electron.invoke('dialog:openDirectory');
          if (!dir2) return;
          onDirSelect(dir1, dir2);
      }
  };

  // Electron specific render for folder setup? 
  // Probably simpler to just trigger dialogs sequentially as before for Electron,
  // keeping the 'dir-setup' UI primarily for Web (or unified if valid).
  // Let's keep Electron simple: click card -> open dialogs.
  // Exception: Use 'dir-setup' for Electron too? It allows user to see what they picked before starting.
  // But Electron dialogs are blocking. 
  // Let's bifurcate:
  // Web: Card -> Setup UI -> Go
  // Electron: Card -> Dialog 1 -> Dialog 2 -> Go (direct)
  
  const handleDirClick = async () => {
      if (isWebMode) {
          setMode('dir-setup');
      } else {
          // Electron direct flow
          const dir1 = await electron.invoke('dialog:openDirectory');
          if (!dir1) return;
          const dir2 = await electron.invoke('dialog:openDirectory');
          if (!dir2) return;
          onDirSelect(dir1, dir2);
      }
  };

  return (
    <div className="flex flex-col items-center justify-center h-full bg-gray-900 text-white p-8 animate-in fade-in duration-500">
        <h1 className="text-4xl font-bold mb-4 bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-purple-500 select-none">
            代码比对工具
        </h1>

        <div className="h-8 mb-8">
            {errorMsg && (
                <div className="text-red-400 bg-red-400/10 px-4 py-1 rounded-full border border-red-500/20 text-sm animate-in slide-in-from-top-2 duration-300">
                    {errorMsg}
                </div>
            )}
        </div>
        
        {/* Hidden inputs */}
        <input type="file" ref={fileInputRef} className="hidden" multiple onChange={handleWebFileChange}/>
        <input type="file" ref={dirInputLeftRef} className="hidden" webkitdirectory="" directory="" onChange={handleWebDirLeft}/>
        <input type="file" ref={dirInputRightRef} className="hidden" webkitdirectory="" directory="" onChange={handleWebDirRight}/>
        
        {mode === 'initial' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 w-full max-w-4xl">
                {/* File Diff Card */}
                <div 
                    onClick={handleFileClick}
                    className="group relative bg-gray-800 rounded-xl p-8 cursor-pointer hover:bg-gray-750 transition-all duration-300 border border-gray-700 hover:border-blue-500 hover:shadow-2xl hover:shadow-blue-500/20"
                >
                    <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-500 to-cyan-400 rounded-t-xl opacity-0 group-hover:opacity-100 transition-opacity" />
                    <div className="flex flex-col items-center text-center space-y-4">
                        <div className="p-4 rounded-full bg-blue-500/10 group-hover:bg-blue-500/20 transition-colors">
                            <FileUp className="w-12 h-12 text-blue-400" />
                        </div>
                        <h2 className="text-2xl font-semibold text-gray-100">文件比对</h2>
                        <p className="text-gray-400 group-hover:text-gray-300">
                           {isWebMode ? "同时选择两个本地文件进行对比 (Web)" : "同时选择两个文件进行差异对比"}
                        </p>
                    </div>
                </div>

                {/* Folder Diff Card */}
                <div 
                    onClick={handleDirClick}
                    className="group relative bg-gray-800 rounded-xl p-8 cursor-pointer hover:bg-gray-750 transition-all duration-300 border border-gray-700 hover:border-purple-500 hover:shadow-2xl hover:shadow-purple-500/20"
                >
                    <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-purple-500 to-pink-400 rounded-t-xl opacity-0 group-hover:opacity-100 transition-opacity" />
                    <div className="flex flex-col items-center text-center space-y-4">
                        <div className="p-4 rounded-full bg-purple-500/10 group-hover:bg-purple-500/20 transition-colors">
                            <FolderUp className="w-12 h-12 text-purple-400" />
                        </div>
                        <h2 className="text-2xl font-semibold text-gray-100">文件夹比对</h2>
                        <p className="text-gray-400 group-hover:text-gray-300">
                            {isWebMode ? "选择两个文件夹进行结构对比" : "选择两个文件夹进行递归对比"}
                        </p>
                    </div>
                </div>
            </div>
        )}

        {mode === 'dir-setup' && (
            <div className="w-full max-w-2xl bg-gray-800 rounded-xl border border-gray-700 p-8 shadow-2xl">
                 <h2 className="text-2xl font-semibold mb-6 flex items-center">
                    <FolderUp className="w-6 h-6 mr-3 text-purple-400" />
                    文件夹比对设置
                 </h2>
                 
                 <div className="space-y-6">
                     {/* Left Setup */}
                     <div className="bg-gray-900 rounded-lg p-4 border border-gray-700 flex justify-between items-center group hover:border-purple-500/50 transition-colors">
                         <div>
                             <div className="text-sm text-gray-400 mb-1">左侧文件夹 (Left)</div>
                             <div className={`font-mono text-lg truncate max-w-sm ${leftDirName ? 'text-green-400' : 'text-gray-500'}`}>
                                 {leftDirName || "未选择"}
                             </div>
                         </div>
                         <button 
                            onClick={() => dirInputLeftRef.current?.click()}
                            className="px-4 py-2 bg-gray-800 hover:bg-gray-700 border border-gray-600 rounded-lg text-sm transition-colors"
                         >
                             选择文件夹
                         </button>
                     </div>

                     {/* Right Setup */}
                     <div className="bg-gray-900 rounded-lg p-4 border border-gray-700 flex justify-between items-center group hover:border-purple-500/50 transition-colors">
                         <div>
                             <div className="text-sm text-gray-400 mb-1">右侧文件夹 (Right)</div>
                             <div className={`font-mono text-lg truncate max-w-sm ${rightDirName ? 'text-green-400' : 'text-gray-500'}`}>
                                 {rightDirName || "未选择"}
                             </div>
                         </div>
                         <button 
                            onClick={() => dirInputRightRef.current?.click()}
                            className="px-4 py-2 bg-gray-800 hover:bg-gray-700 border border-gray-600 rounded-lg text-sm transition-colors"
                         >
                             选择文件夹
                         </button>
                     </div>
                 </div>

                 <div className="mt-8 flex justify-end space-x-4">
                     <button 
                        onClick={() => setMode('initial')}
                        className="px-6 py-2 text-gray-400 hover:text-white transition-colors"
                     >
                         取消
                     </button>
                     <button 
                        onClick={handleStartDirCompare}
                        disabled={!leftDirName || !rightDirName}
                        className={`px-6 py-2 rounded-lg flex items-center font-medium transition-all ${
                            leftDirName && rightDirName 
                            ? 'bg-purple-600 hover:bg-purple-500 text-white shadow-lg shadow-purple-900/20' 
                            : 'bg-gray-700 text-gray-500 cursor-not-allowed'
                        }`}
                     >
                         开始比对
                         <ArrowRight className="w-4 h-4 ml-2" />
                     </button>
                 </div>
            </div>
        )}
    </div>
  );
};
