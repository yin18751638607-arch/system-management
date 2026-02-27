import React, { useState, useEffect } from 'react';
import { 
  Search, 
  Plus, 
  ChevronRight, 
  ChevronDown, 
  Edit2, 
  Trash2, 
  FolderTree,
  MoreVertical,
  CheckCircle2,
  XCircle
} from 'lucide-react';

interface Org {
  id: number;
  name: string;
  parent_id: number;
  sort_order: number;
  status: number;
  remark: string;
  children?: Org[];
}

export default function OrganizationMgmt() {
  const [orgs, setOrgs] = useState<Org[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedKeys, setExpandedKeys] = useState<Set<number>>(new Set([1]));
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingOrg, setEditingOrg] = useState<Partial<Org> | null>(null);

  useEffect(() => {
    fetchOrgs();
  }, []);

  const fetchOrgs = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/organizations');
      const data = await res.json();
      setOrgs(buildTree(data));
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const buildTree = (list: Org[], parentId = 0) => {
    return list
      .filter(item => item.parent_id === parentId)
      .map(item => ({
        ...item,
        children: buildTree(list, item.id)
      }));
  };

  const toggleExpand = (id: number) => {
    const newKeys = new Set(expandedKeys);
    if (newKeys.has(id)) newKeys.delete(id);
    else newKeys.add(id);
    setExpandedKeys(newKeys);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const method = editingOrg?.id ? 'PUT' : 'POST';
    const url = editingOrg?.id ? `/api/organizations/${editingOrg.id}` : '/api/organizations';
    
    try {
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editingOrg)
      });
      if (res.ok) {
        setIsModalOpen(false);
        fetchOrgs();
      } else {
        const err = await res.json();
        alert(err.error);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('确认删除该组织？删除后不可恢复')) return;
    try {
      const res = await fetch(`/api/organizations/${id}`, { method: 'DELETE' });
      if (res.ok) fetchOrgs();
      else {
        const err = await res.json();
        alert(err.error);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const renderOrgNode = (node: Org, level = 0) => {
    const isExpanded = expandedKeys.has(node.id);
    const hasChildren = node.children && node.children.length > 0;
    const isMatched = searchQuery && node.name.includes(searchQuery);

    return (
      <div key={node.id}>
        <div 
          className={`group flex items-center py-3 px-4 hover:bg-slate-50 border-b border-slate-100 transition-all ${isMatched ? 'bg-blue-50/50' : ''}`}
          style={{ paddingLeft: `${level * 24 + 16}px` }}
        >
          <div className="flex items-center flex-1">
            <button 
              onClick={() => toggleExpand(node.id)}
              className={`p-1 mr-2 rounded hover:bg-slate-200 text-slate-400 transition-all ${!hasChildren ? 'invisible' : ''}`}
            >
              {isExpanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
            </button>
            <FolderTree size={18} className={`mr-3 ${node.status ? 'text-blue-500' : 'text-slate-300'}`} />
            <span className={`text-sm font-medium ${node.status ? 'text-slate-700' : 'text-slate-400'}`}>
              {node.name}
            </span>
            {node.status === 0 && (
              <span className="ml-2 px-1.5 py-0.5 bg-slate-100 text-slate-500 text-[10px] rounded uppercase font-bold">已禁用</span>
            )}
          </div>

          <div className="flex items-center space-x-2 opacity-0 group-hover:opacity-100 transition-opacity">
            <button 
              onClick={() => {
                setEditingOrg({ parent_id: node.id, status: 1, sort_order: 1 });
                setIsModalOpen(true);
              }}
              className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all"
              title="新增下级"
            >
              <Plus size={16} />
            </button>
            <button 
              onClick={() => {
                setEditingOrg(node);
                setIsModalOpen(true);
              }}
              className="p-1.5 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-all"
              title="编辑"
            >
              <Edit2 size={16} />
            </button>
            <button 
              onClick={() => handleDelete(node.id)}
              className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
              title="删除"
            >
              <Trash2 size={16} />
            </button>
          </div>
        </div>
        {isExpanded && hasChildren && (
          <div className="bg-white">
            {node.children!.map(child => renderOrgNode(child, level + 1))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">组织管理</h1>
          <p className="text-sm text-slate-500 mt-1">维护系统多级组织机构，支撑用户多组织归属管理。</p>
        </div>
        <button 
          onClick={() => {
            setEditingOrg({ parent_id: 0, status: 1, sort_order: 1 });
            setIsModalOpen(true);
          }}
          className="btn-primary flex items-center"
        >
          <Plus size={18} className="mr-2" />
          新增组织
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-100 bg-slate-50/50">
          <div className="relative max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input 
              type="text" 
              placeholder="搜索组织名称..." 
              className="input-field pl-10"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>

        <div className="min-h-[400px]">
          {loading ? (
            <div className="flex items-center justify-center h-64 text-slate-400">加载中...</div>
          ) : orgs.length > 0 ? (
            orgs.map(org => renderOrgNode(org))
          ) : (
            <div className="flex flex-col items-center justify-center h-64 text-slate-400">
              <FolderTree size={48} className="mb-4 opacity-20" />
              <p>暂无组织数据</p>
            </div>
          )}
        </div>
      </div>

      {/* Modal */}
      {isModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">
                {editingOrg?.id ? '编辑组织' : '新增组织'}
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <XCircle size={24} />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-4">
              <div>
                <label className="label">上级组织</label>
                <select 
                  className="input-field bg-slate-50"
                  value={editingOrg?.parent_id || 0}
                  onChange={e => setEditingOrg({ ...editingOrg, parent_id: Number(e.target.value) })}
                  disabled={!!editingOrg?.id}
                >
                  <option value={0}>顶级组织</option>
                  {/* Flattened org list for selection */}
                  {orgs.map(o => (
                    <option key={o.id} value={o.id}>{o.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label">组织名称 <span className="text-red-500">*</span></label>
                <input 
                  type="text" 
                  required
                  className="input-field"
                  value={editingOrg?.name || ''}
                  onChange={e => setEditingOrg({ ...editingOrg, name: e.target.value })}
                  placeholder="请输入组织名称"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">排序号</label>
                  <input 
                    type="number" 
                    className="input-field"
                    value={editingOrg?.sort_order || 0}
                    onChange={e => setEditingOrg({ ...editingOrg, sort_order: Number(e.target.value) })}
                  />
                </div>
                <div>
                  <label className="label">状态</label>
                  <div className="flex items-center space-x-4 h-10">
                    <label className="flex items-center cursor-pointer">
                      <input 
                        type="radio" 
                        className="mr-2"
                        checked={editingOrg?.status === 1}
                        onChange={() => setEditingOrg({ ...editingOrg, status: 1 })}
                      />
                      <span className="text-sm">启用</span>
                    </label>
                    <label className="flex items-center cursor-pointer">
                      <input 
                        type="radio" 
                        className="mr-2"
                        checked={editingOrg?.status === 0}
                        onChange={() => setEditingOrg({ ...editingOrg, status: 0 })}
                      />
                      <span className="text-sm">禁用</span>
                    </label>
                  </div>
                </div>
              </div>
              <div>
                <label className="label">备注</label>
                <textarea 
                  className="input-field h-24 resize-none"
                  value={editingOrg?.remark || ''}
                  onChange={e => setEditingOrg({ ...editingOrg, remark: e.target.value })}
                  placeholder="请输入备注信息"
                />
              </div>
              <div className="pt-4 flex justify-end space-x-3">
                <button type="button" onClick={() => setIsModalOpen(false)} className="btn-secondary">取消</button>
                <button type="submit" className="btn-primary">保存</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
