import React, { useState } from 'react';
import { ASTNode } from '../../types';
import { ChevronRight, ChevronDown, Layers, FileCode, CheckCircle2 } from 'lucide-react';

interface AstVisualizerProps {
  ast: ASTNode;
}

const AstTreeNode: React.FC<{ node: ASTNode; level?: number; onSelect: (node: ASTNode) => void; selectedId?: string }> = ({
  node,
  level = 0,
  onSelect,
  selectedId
}) => {
  const [expanded, setExpanded] = useState(true);
  const hasChildren = node.children && node.children.length > 0;
  const isSelected = selectedId === node.id;

  const getNodeColor = (type: string) => {
    switch (type) {
      case 'SELECT_QUERY':
        return 'text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/70 border-blue-200 dark:border-blue-800';
      case 'PROJECTION':
        return 'text-purple-600 dark:text-purple-400 bg-purple-50 dark:bg-purple-950/70 border-purple-200 dark:border-purple-800';
      case 'FROM':
      case 'TABLE_REFERENCE':
        return 'text-teal-600 dark:text-teal-400 bg-teal-50 dark:bg-teal-950/70 border-teal-200 dark:border-teal-800';
      case 'WHERE':
      case 'BINARY_EXPRESSION':
        return 'text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/70 border-amber-200 dark:border-amber-800';
      case 'ORDER_BY':
      case 'LIMIT':
        return 'text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/70 border-emerald-200 dark:border-emerald-800';
      default:
        return 'text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700';
    }
  };

  return (
    <div className="text-xs">
      <div
        className={`flex items-center gap-1.5 py-1 px-2 rounded-md my-0.5 cursor-pointer transition-colors ${isSelected ? 'ring-2 ring-blue-500 bg-blue-50 dark:bg-blue-950/50' : 'hover:bg-slate-100 dark:hover:bg-slate-800/60'}`}
        style={{ paddingLeft: `${Math.max(8, level * 20)}px` }}
        onClick={() => onSelect(node)}
      >
        {hasChildren ? (
          <button
            onClick={(e) => {
              e.stopPropagation();
              setExpanded(!expanded);
            }}
            className="p-0.5 hover:bg-slate-200 dark:hover:bg-slate-700 rounded text-slate-500"
          >
            {expanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
          </button>
        ) : (
          <span className="w-3.5 inline-block text-slate-300 dark:text-slate-600">·</span>
        )}

        <span className={`px-2 py-0.5 rounded font-mono font-medium border text-[11px] ${getNodeColor(node.type)}`}>
          {node.type}
        </span>

        <span className="font-semibold text-slate-800 dark:text-slate-200">
          {node.name}
        </span>

        {node.value !== undefined && (
          <span className="text-slate-500 dark:text-slate-400 font-mono">
            = {JSON.stringify(node.value)}
          </span>
        )}
      </div>

      {hasChildren && expanded && (
        <div className="border-l border-slate-200 dark:border-slate-800 ml-3 pl-1">
          {node.children!.map((child) => (
            <AstTreeNode
              key={child.id}
              node={child}
              level={level + 1}
              onSelect={onSelect}
              selectedId={selectedId}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export const AstVisualizer: React.FC<AstVisualizerProps> = ({ ast }) => {
  const [selectedNode, setSelectedNode] = useState<ASTNode | null>(ast);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      {/* Tree Hierarchy Canvas */}
      <div className="lg:col-span-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
        <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            <h4 className="text-sm font-semibold text-slate-900 dark:text-white">
              Abstract Syntax Tree (AST) Hierarchy
            </h4>
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Click any node to inspect grammar properties
          </span>
        </div>

        <div className="overflow-x-auto py-2">
          <AstTreeNode
            node={ast}
            onSelect={setSelectedNode}
            selectedId={selectedNode?.id}
          />
        </div>
      </div>

      {/* Node Inspector Details Panel */}
      <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-4 text-xs">
        <div className="flex items-center gap-2 pb-2 mb-3 border-b border-slate-200 dark:border-slate-800">
          <FileCode className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
          <h4 className="font-semibold text-slate-900 dark:text-white">
            Grammar Node Inspector
          </h4>
        </div>

        {selectedNode ? (
          <div className="space-y-3">
            <div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">Node Identifier</div>
              <div className="font-mono font-medium text-slate-900 dark:text-slate-100">{selectedNode.id}</div>
            </div>

            <div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">Grammar Production Type</div>
              <span className="inline-block mt-0.5 px-2 py-0.5 rounded bg-blue-100 dark:bg-blue-900/60 text-blue-800 dark:text-blue-200 font-mono font-semibold">
                {selectedNode.type}
              </span>
            </div>

            <div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">Node Name / Label</div>
              <div className="font-medium text-slate-800 dark:text-slate-200 mt-0.5">{selectedNode.name}</div>
            </div>

            {selectedNode.details && (
              <div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 mb-1">Syntactic Attributes</div>
                <pre className="p-2.5 rounded bg-slate-900 text-slate-200 font-mono text-[11px] overflow-x-auto leading-relaxed">
                  {JSON.stringify(selectedNode.details, null, 2)}
                </pre>
              </div>
            )}

            <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span className="font-medium">Validated against SQL grammar rules</span>
            </div>
          </div>
        ) : (
          <p className="text-slate-500">Select a tree node to inspect its attributes.</p>
        )}
      </div>
    </div>
  );
};
