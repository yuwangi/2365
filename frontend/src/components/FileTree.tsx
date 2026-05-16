import React, { useState, useEffect } from 'react';
import { useElectron } from '../hooks/useElectron';
import { ChevronRight, ChevronDown, File, Folder } from 'lucide-react';

interface FileEntry {
  name: string;
  isDirectory: boolean;
  path: string;
}

interface FileTreeProps {
  rootPath: string;
  onSelectFile: (path: string) => void;
  className?: string;
}

const FileTreeNode: React.FC<{ entry: FileEntry; level: number; onSelect: (path: string) => void }> = ({ entry, level, onSelect }) => {
  const [expanded, setExpanded] = useState(false);
  const [children, setChildren] = useState<FileEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const electron = useElectron();

  const handleToggle = async () => {
    if (entry.isDirectory) {
      if (!expanded && children.length === 0) {
        setLoading(true);
        try {
          const res = await electron.invoke('fs:readDir', entry.path);
          if (!res.error) {
             // Sort directories first
             const sorted = res.entries.sort((a: FileEntry, b: FileEntry) => {
               if (a.isDirectory === b.isDirectory) return a.name.localeCompare(b.name);
               return a.isDirectory ? -1 : 1;
             });
             setChildren(sorted);
          }
        } catch (e) {
          console.error(e);
        } finally {
          setLoading(false);
        }
      }
      setExpanded(!expanded);
    } else {
      onSelect(entry.path);
    }
  };

  return (
    <div className="select-none">
      <div 
        className={`flex items-center py-1 px-2 hover:bg-gray-700 cursor-pointer ${loading ? 'opacity-50' : ''}`}
        style={{ paddingLeft: `${level * 16 + 8}px` }}
        onClick={handleToggle}
      >
        <span className="mr-1 text-gray-400">
          {entry.isDirectory ? (
            expanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />
          ) : <span className="w-[14px]" />}
        </span>
        <span className="mr-2 text-blue-400">
          {entry.isDirectory ? <Folder size={16} /> : <File size={16} className="text-gray-400" />}
        </span>
        <span className="text-gray-200 text-sm truncate">{entry.name}</span>
      </div>
      {expanded && (
        <div>
          {children.map((child) => (
            <FileTreeNode key={child.path} entry={child} level={level + 1} onSelect={onSelect} />
          ))}
        </div>
      )}
    </div>
  );
};

export const FileTree: React.FC<FileTreeProps> = ({ rootPath, onSelectFile, className = '' }) => {
  const [rootEntries, setRootEntries] = useState<FileEntry[]>([]);
  const electron = useElectron();

  useEffect(() => {
    const loadRoot = async () => {
      if (!rootPath) return;
      try {
        const res = await electron.invoke('fs:readDir', rootPath);
         if (!res.error) {
             const sorted = res.entries.sort((a: FileEntry, b: FileEntry) => {
               if (a.isDirectory === b.isDirectory) return a.name.localeCompare(b.name);
               return a.isDirectory ? -1 : 1;
             });
             setRootEntries(sorted);
          }
      } catch (e) {
        console.error(e);
      }
    };
    loadRoot();
  }, [rootPath, electron]);

  return (
    <div className={`overflow-auto ${className}`}>
        <div className="px-4 py-2 bg-gray-800 border-b border-gray-700 font-medium text-gray-300 truncate" title={rootPath}>
            {rootPath}
        </div>
        <div className="py-2">
            {rootEntries.map((entry) => (
                <FileTreeNode key={entry.path} entry={entry} level={0} onSelect={onSelectFile} />
            ))}
        </div>
    </div>
  );
};
