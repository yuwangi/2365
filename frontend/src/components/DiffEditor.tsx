import React, { useState, useEffect } from 'react';
import * as parserBabel from 'prettier/plugins/babel';
import * as prettier from 'prettier/standalone';
import { DiffEditor as MonacoDiffEditor } from '@monaco-editor/react';

interface DiffEditorProps {
  original: string;
  modified: string;
  language?: string;
  className?: string;
  originalName?: string;
  modifiedName?: string;
}

export const DiffEditor: React.FC<DiffEditorProps> = ({ 
  original, 
  modified, 
  language = 'javascript',
  className = '',
  originalName = '原始内容',
  modifiedName = '修改内容'
}) => {
  const [formattedOriginal, setFormattedOriginal] = useState(original);
  const [formattedModified, setFormattedModified] = useState(modified);

  // Auto-format content (simple implementation)
  useEffect(() => {
    const format = async (code: string) => {
      try {
        if (language === 'javascript' || language === 'typescript') {
          return await prettier.format(code, {
            parser: 'babel',
            plugins: [parserBabel],
          });
        }
        return code;
      } catch (_) {
        return code;
      }
    };

    Promise.all([format(original), format(modified)]).then(([o, m]) => {
      setFormattedOriginal(o);
      setFormattedModified(m);
    });
  }, [original, modified, language]);

  return (
    <div className={`h-full w-full flex flex-col ${className}`}>
      <div className="flex justify-between px-4 py-2 bg-gray-800 text-gray-300 text-sm border-b border-gray-700">
        <span className="font-medium text-red-400">{originalName}</span>
        <span className="font-medium text-green-400">{modifiedName}</span>
      </div>
      <div className="flex-1 overflow-hidden">
        <MonacoDiffEditor
          height="100%"
          language={language}
          original={formattedOriginal}
          modified={formattedModified}
          theme="vs-dark"
          options={{
            renderSideBySide: true,
            readOnly: true,
            originalEditable: false,
            automaticLayout: true,
            minimap: { enabled: true },
            scrollBeyondLastLine: false
          }}
        />
      </div>
    </div>
  );
};
