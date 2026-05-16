import React, { useEffect, useState } from 'react';
import { DiffEditor } from '../components/DiffEditor';
import { useElectron } from '../hooks/useElectron';
import { Loader2, ArrowLeft } from 'lucide-react';

interface DiffPageProps {
  file1: string;
  file2: string;
  onBack: () => void;
}

export const DiffPage: React.FC<DiffPageProps> = ({ file1, file2, onBack }) => {
  const electron = useElectron();
  const [content1, setContent1] = useState<string>('');
  const [content2, setContent2] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadFiles = async () => {
      setLoading(true);
      setError(null);
      try {
        const res1 = await electron.invoke('fs:readFile', file1);
        const res2 = await electron.invoke('fs:readFile', file2);

        if (res1.error) throw new Error(`Could not read ${file1}: ${res1.error}`);
        if (res2.error) throw new Error(`Could not read ${file2}: ${res2.error}`);

        setContent1(res1.content);
        setContent2(res2.content);
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : String(err));
      } finally {
        setLoading(false);
      }
    };

    loadFiles();
  }, [file1, file2, electron]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full bg-gray-900 text-white">
        <Loader2 className="w-8 h-8 animate-spin text-blue-500" />
        <span className="ml-3">正在加载文件...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-full bg-gray-900 text-white p-8">
        <div className="bg-red-500/10 border border-red-500 text-red-200 px-6 py-4 rounded-lg mb-6 max-w-2xl">
            <h3 className="font-bold mb-2">加载文件出错</h3>
            <p>{error}</p>
        </div>
        <button 
            onClick={onBack}
            className="px-4 py-2 bg-gray-800 hover:bg-gray-700 rounded-md transition-colors flex items-center"
        >
            <ArrowLeft className="w-4 h-4 mr-2" />
            返回首页
        </button>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col bg-gray-900">
      <div className="h-12 bg-gray-800 border-b border-gray-700 flex items-center px-4 justify-between">
          <div className="flex items-center">
            <button 
                onClick={onBack}
                className="mr-4 p-2 hover:bg-gray-700 rounded-full transition-colors"
                title="返回"
            >
                <ArrowLeft className="w-5 h-5 text-gray-400" />
            </button>
            <span className="text-gray-300 font-medium truncate max-w-xs" title={file1}>{file1}</span>
            <span className="mx-2 text-gray-500">对比</span>
            <span className="text-gray-300 font-medium truncate max-w-xs" title={file2}>{file2}</span>
          </div>
      </div>
      <div className="flex-1 overflow-hidden">
        <DiffEditor 
            original={content1} 
            modified={content2} 
            originalName={file1}
            modifiedName={file2}
        />
      </div>
    </div>
  );
};

