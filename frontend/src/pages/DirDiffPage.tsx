import React, { useEffect, useState } from 'react';
import { useElectron } from '../hooks/useElectron';
import { ArrowLeft, Loader2, File, Plus, Trash2, ArrowRightLeft } from 'lucide-react';
import { DiffEditor } from '../components/DiffEditor';

interface DirDiffPageProps {
  dir1: string;
  dir2: string;
  onBack: () => void;
}

interface FileInfo {
    path: string;
    relativePath: string;
    name: string;
}

interface DiffResult {
    path: string; // relative path
    name: string;
    status: 'added' | 'deleted' | 'common'; 
    fullPathLeft?: string;
    fullPathRight?: string;
}

export const DirDiffPage: React.FC<DirDiffPageProps> = ({ dir1, dir2, onBack }) => {
  const electron = useElectron();
  const [loading, setLoading] = useState(true);
  const [diffs, setDiffs] = useState<DiffResult[]>([]);
  
  // Selected file for content diff
  const [selectedDiff, setSelectedDiff] = useState<DiffResult | null>(null);
  const [contentLeft, setContentLeft] = useState('');
  const [contentRight, setContentRight] = useState('');
  const [fileLoading, setFileLoading] = useState(false);

  useEffect(() => {
    const compareDirs = async () => {
        setLoading(true);
        try {
            // Fetch recursive file lists
            const [res1, res2] = await Promise.all([
                electron.invoke('fs:readDirRecursive', dir1),
                electron.invoke('fs:readDirRecursive', dir2)
            ]);

            const files1 = (res1.files || []) as FileInfo[];
            const files2 = (res2.files || []) as FileInfo[];

            const map1 = new Map(files1.map(f => [f.relativePath, f]));
            const map2 = new Map(files2.map(f => [f.relativePath, f]));

            const allPaths = new Set([...map1.keys(), ...map2.keys()]);
            const results: DiffResult[] = [];

            allPaths.forEach(p => {
                const in1 = map1.has(p);
                const in2 = map2.has(p);
                
                let status: DiffResult['status'] = 'common';
                if (in1 && !in2) status = 'deleted'; // Only in Left
                if (!in1 && in2) status = 'added';   // Only in Right
                
                const name = p.split('/').pop() || p;
                
                results.push({
                    path: p,
                    name,
                    status,
                    fullPathLeft: in1 ? map1.get(p)!.path : undefined,
                    fullPathRight: in2 ? map2.get(p)!.path : undefined
                });
            });

            // Sort by path
            results.sort((a, b) => a.path.localeCompare(b.path));
            setDiffs(results);
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    };
    compareDirs();
  }, [dir1, dir2, electron]);

  const handleSelectDiff = async (item: DiffResult) => {
      setSelectedDiff(item);
      setFileLoading(true);
      setContentLeft('');
      setContentRight('');
      
      try {
          if (item.fullPathLeft) {
              const res = await electron.invoke('fs:readFile', item.fullPathLeft);
              setContentLeft(res.content || '');
          }
          if (item.fullPathRight) {
              const res = await electron.invoke('fs:readFile', item.fullPathRight);
              setContentRight(res.content || '');
          }
      } catch (e) {
          console.error(e);
      } finally {
          setFileLoading(false);
      }
  };

  return (
    <div className="h-full flex flex-col bg-gray-900 text-gray-300">
      {/* Header */}
      <div className="h-14 bg-gray-800 border-b border-gray-700 flex items-center px-4 justify-between shrink-0 shadow-sm">
          <div className="flex items-center">
            <button 
                onClick={onBack}
                className="mr-4 p-2 hover:bg-gray-700 rounded-full transition-colors group"
                title="返回"
            >
                <ArrowLeft className="w-5 h-5 text-gray-400 group-hover:text-white" />
            </button>
            <div>
                <div className="text-white font-medium flex items-center">
                    <span className="text-gray-400 mr-2">文件夹比对:</span>
                    <span className="text-blue-400 truncate max-w-[200px]" title={dir1}>{dir1.split(/[/\\]/).pop()}</span>
                    <span className="mx-2 text-gray-500">对比</span>
                    <span className="text-purple-400 truncate max-w-[200px]" title={dir2}>{dir2.split(/[/\\]/).pop()}</span>
                </div>
            </div>
          </div>
          <div className="flex text-xs space-x-4">
              <div className="flex items-center"><span className="w-2 h-2 rounded-full bg-red-500 mr-2"/> 仅在左侧</div>
              <div className="flex items-center"><span className="w-2 h-2 rounded-full bg-green-500 mr-2"/> 仅在右侧</div>
              <div className="flex items-center"><span className="w-2 h-2 rounded-full bg-gray-500 mr-2"/> 相同文件</div>
          </div>
      </div>

      <div className="flex-1 flex overflow-hidden">
        {/* Dual List View */}
        <div className="w-[600px] bg-gray-900 border-r border-gray-700 flex shrink-0 overflow-hidden">
            {loading ? (
                <div className="flex items-center justify-center w-full h-full text-gray-500">
                    <Loader2 className="w-6 h-6 animate-spin mr-2" /> 正在扫描...
                </div>
            ) : (
                <div className="flex w-full h-full overflow-hidden">
                    {/* Left Column */}
                    <div className="flex-1 flex flex-col border-r border-gray-800 overflow-y-auto">
                        <div className="p-2 text-xs font-semibold text-gray-500 uppercase tracking-wider bg-gray-850 sticky top-0">左侧目录内容</div>
                        {diffs.map((item) => (
                            <div 
                                key={`left-${item.path}`}
                                onClick={() => handleSelectDiff(item)}
                                className={`px-3 py-2 flex items-center cursor-pointer transition-colors border-l-2 text-sm
                                    ${selectedDiff?.path === item.path ? 'bg-gray-800' : 'hover:bg-gray-850'}
                                    ${item.status === 'deleted' ? 'border-red-500 opacity-100' : 
                                      item.status === 'added' ? 'border-transparent opacity-30 pointer-events-none' : 
                                      'border-transparent'}
                                `}
                            >
                                <File className={`w-4 h-4 mr-2 ${item.status === 'deleted' ? 'text-red-500' : 'text-gray-500'}`} />
                                <span className={`truncate ${item.status === 'deleted' ? 'text-red-400' : ''}`}>
                                    {item.path}
                                </span>
                            </div>
                        ))}
                    </div>
                    {/* Right Column */}
                    <div className="flex-1 flex flex-col overflow-y-auto">
                        <div className="p-2 text-xs font-semibold text-gray-500 uppercase tracking-wider bg-gray-850 sticky top-0">右侧目录内容</div>
                        {diffs.map((item) => (
                            <div 
                                key={`right-${item.path}`}
                                onClick={() => handleSelectDiff(item)}
                                className={`px-3 py-2 flex items-center cursor-pointer transition-colors border-l-2 text-sm
                                    ${selectedDiff?.path === item.path ? 'bg-gray-800' : 'hover:bg-gray-850'}
                                    ${item.status === 'added' ? 'border-green-500 opacity-100' : 
                                      item.status === 'deleted' ? 'border-transparent opacity-30 pointer-events-none' : 
                                      'border-transparent'}
                                `}
                            >
                                <File className={`w-4 h-4 mr-2 ${item.status === 'added' ? 'text-green-500' : 'text-gray-500'}`} />
                                <span className={`truncate ${item.status === 'added' ? 'text-green-400' : ''}`}>
                                    {item.path}
                                </span>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>

        {/* Content Diff View */}
        <div className="flex-1 bg-gray-950 flex flex-col min-w-0">
             {selectedDiff ? (
                 fileLoading ? (
                    <div className="flex items-center justify-center h-full">
                        <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
                    </div>
                 ) : (
                    selectedDiff.status === 'common' ? (
                        <DiffEditor 
                            original={contentLeft} 
                            modified={contentRight} 
                            originalName={`${selectedDiff.name} (左侧)`}
                            modifiedName={`${selectedDiff.name} (右侧)`}
                            className="h-full"
                        />
                    ) : (
                        <div className="flex flex-col items-center justify-center h-full text-gray-500">
                             <div className={`p-6 rounded-full bg-opacity-10 mb-4 ${selectedDiff.status === 'added' ? 'bg-green-500' : 'bg-red-500'}`}>
                                 {selectedDiff.status === 'added' ? <Plus className="w-12 h-12 text-green-500"/> : <Trash2 className="w-12 h-12 text-red-500"/>}
                             </div>
                             <div className="text-xl font-medium mb-2">
                                 {selectedDiff.status === 'added' ? '文件仅在右侧存在' : '文件仅在左侧存在'}
                             </div>
                             <div className="font-mono bg-gray-900 px-4 py-2 rounded text-sm text-gray-400">
                                 {selectedDiff.path}
                             </div>
                        </div>
                    )
                 )
             ) : (
                 <div className="flex flex-col items-center justify-center h-full text-gray-500">
                     <ArrowRightLeft className="w-16 h-16 opacity-20 mb-4" />
                     <p>从列表中选择文件以查看差异</p>
                 </div>
             )}
        </div>
      </div>
    </div>
  );
};

