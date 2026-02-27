import React, { useState, useEffect } from 'react';
import { 
  Search, 
  Plus, 
  Edit2, 
  Trash2, 
  Shield,
  XCircle,
  Settings2,
  CheckSquare,
  Square
} from 'lucide-react';

interface Role {
  id: number;
  name: string;
  code: string;
  status: number;
  remark: string;
  permission_ids: string;
  created_at: string;
}

interface Menu {
  id: number;
  name: string;
  parent_id: number;
  type: string;
  children?: Menu[];
}

export default function RoleMgmt() {
  const [roles, setRoles] = useState<Role[]>([]);
  const [menus, setMenus] = useState<Menu[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isPermModalOpen, setIsPermModalOpen] = useState(false);
  const [editingRole, setEditingRole] = useState<any>(null);
  const [selectedPerms, setSelectedPerms] = useState<Set<number>>(new Set());

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [rRes, mRes] = await Promise.all([
        fetch('/api/roles'),
        fetch('/api/menus')
      ]);
      setRoles(await rRes.json());
      setMenus(buildTree(await mRes.json()));
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const buildTree = (list: Menu[], parentId = 0) => {
    return list
      .filter(item => item.parent_id === parentId)
      .map(item => ({
        ...item,
        children: buildTree(list, item.id)
      }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const method = editingRole.id ? 'PUT' : 'POST';
    const url = editingRole.id ? `/api/roles/${editingRole.id}` : '/api/roles';
    
    try {
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editingRole)
      });
      if (res.ok) {
        setIsModalOpen(false);
        fetchData();
      } else {
        const err = await res.json();
        alert(err.error);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('确认删除该角色？无关联用户时方可删除。')) return;
    try {
      const res = await fetch(`/api/roles/${id}`, { method: 'DELETE' });
      if (res.ok) fetchData();
      else {
        const err = await res.json();
        alert(err.error);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleSavePermissions = async () => {
    if (selectedPerms.size === 0) {
      alert('请至少配置一项权限');
      return;
    }
    try {
      const res = await fetch(`/api/roles/${editingRole.id}/permissions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ menu_ids: Array.from(selectedPerms) })
      });
      if (res.ok) {
        setIsPermModalOpen(false);
        fetchData();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const togglePermission = (id: number, children: Menu[] = []) => {
    const newPerms = new Set(selectedPerms);
    const isSelected = newPerms.has(id);
    
    const updateRecursive = (nodeId: number, nodes: Menu[], select: boolean) => {
      if (select) newPerms.add(nodeId);
      else newPerms.delete(nodeId);
      
      const node = nodes.find(n => n.id === nodeId) || findNode(menus, nodeId);
      if (node?.children) {
        node.children.forEach(c => updateRecursive(c.id, node.children!, select));
      }
    };

    const findNode = (tree: Menu[], targetId: number): Menu | undefined => {
      for (const node of tree) {
        if (node.id === targetId) return node;
        if (node.children) {
          const found = findNode(node.children, targetId);
          if (found) return found;
        }
      }
    };

    updateRecursive(id, menus, !isSelected);
    setSelectedPerms(newPerms);
  };

  const renderMenuNode = (node: Menu, level = 0) => {
    const isSelected = selectedPerms.has(node.id);
    return (
      <div key={node.id} className="select-none">
        <div 
          className="flex items-center py-2 px-3 hover:bg-slate-50 rounded-lg cursor-pointer"
          style={{ paddingLeft: `${level * 24 + 12}px` }}
          onClick={() => togglePermission(node.id, node.children)}
        >
          {isSelected ? (
            <CheckSquare size={18} className="text-blue-600 mr-3" />
          ) : (
            <Square size={18} className="text-slate-300 mr-3" />
          )}
          <span className={`text-sm ${isSelected ? 'text-slate-900 font-medium' : 'text-slate-600'}`}>
            {node.name}
            <span className="ml-2 text-[10px] text-slate-400 border border-slate-200 px-1 rounded">
              {node.type === 'DIR' ? '目录' : node.type === 'MENU' ? '菜单' : '按钮'}
            </span>
          </span>
        </div>
        {node.children && node.children.length > 0 && (
          <div className="mt-1">
            {node.children.map(child => renderMenuNode(child, level + 1))}
          </div>
        )}
      </div>
    );
  };

  const filteredRoles = roles.filter(r => 
    r.name.includes(searchQuery) || r.code.includes(searchQuery)
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">角色管理</h1>
          <p className="text-sm text-slate-500 mt-1">定义权限载体，实现菜单 + 按钮的细粒度权限绑定。</p>
        </div>
        <button 
          onClick={() => {
            setEditingRole({ status: 1 });
            setIsModalOpen(true);
          }}
          className="btn-primary flex items-center"
        >
          <Plus size={18} className="mr-2" />
          新增角色
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-100 bg-slate-50/50">
          <div className="relative max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input 
              type="text" 
              placeholder="搜索角色名称/编码..." 
              className="input-field pl-10"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wider font-semibold">
                <th className="px-6 py-4">角色名称</th>
                <th className="px-6 py-4">角色编码</th>
                <th className="px-6 py-4">状态</th>
                <th className="px-6 py-4">备注</th>
                <th className="px-6 py-4">创建时间</th>
                <th className="px-6 py-4 text-right">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr><td colSpan={6} className="px-6 py-12 text-center text-slate-400">加载中...</td></tr>
              ) : filteredRoles.length > 0 ? (
                filteredRoles.map(role => (
                  <tr key={role.id} className="hover:bg-slate-50 transition-colors group">
                    <td className="px-6 py-4">
                      <div className="flex items-center">
                        <Shield size={18} className="text-blue-500 mr-3" />
                        <span className="font-medium text-slate-700">{role.name}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm font-mono text-slate-500">{role.code}</td>
                    <td className="px-6 py-4">
                      <span className={`status-tag ${role.status ? 'status-enabled' : 'status-disabled'}`}>
                        {role.status ? '启用' : '禁用'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-500 max-w-xs truncate">{role.remark || '-'}</td>
                    <td className="px-6 py-4 text-sm text-slate-400">{new Date(role.created_at).toLocaleDateString()}</td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end space-x-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button 
                          onClick={() => {
                            setEditingRole(role);
                            setSelectedPerms(new Set(role.permission_ids?.split(',').map(Number) || []));
                            setIsPermModalOpen(true);
                          }}
                          className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg"
                          title="配置权限"
                        >
                          <Settings2 size={16} />
                        </button>
                        <button 
                          onClick={() => {
                            setEditingRole(role);
                            setIsModalOpen(true);
                          }}
                          className="p-1.5 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg"
                          title="编辑"
                        >
                          <Edit2 size={16} />
                        </button>
                        <button 
                          onClick={() => handleDelete(role.id)}
                          className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg"
                          title="删除"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr><td colSpan={6} className="px-6 py-12 text-center text-slate-400">暂无角色数据</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Basic Info Modal */}
      {isModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">
                {editingRole?.id ? '编辑角色' : '新增角色'}
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <XCircle size={24} />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-4">
              <div>
                <label className="label">角色名称 <span className="text-red-500">*</span></label>
                <input 
                  type="text" 
                  required
                  className="input-field"
                  value={editingRole?.name || ''}
                  onChange={e => setEditingRole({ ...editingRole, name: e.target.value })}
                />
              </div>
              <div>
                <label className="label">角色编码 <span className="text-red-500">*</span></label>
                <input 
                  type="text" 
                  required
                  disabled={!!editingRole?.id}
                  className="input-field disabled:bg-slate-50"
                  value={editingRole?.code || ''}
                  onChange={e => setEditingRole({ ...editingRole, code: e.target.value })}
                />
              </div>
              <div>
                <label className="label">状态</label>
                <div className="flex items-center space-x-4 h-10">
                  <label className="flex items-center cursor-pointer">
                    <input 
                      type="radio" 
                      className="mr-2"
                      checked={editingRole?.status === 1}
                      onChange={() => setEditingRole({ ...editingRole, status: 1 })}
                    />
                    <span className="text-sm">启用</span>
                  </label>
                  <label className="flex items-center cursor-pointer">
                    <input 
                      type="radio" 
                      className="mr-2"
                      checked={editingRole?.status === 0}
                      onChange={() => setEditingRole({ ...editingRole, status: 0 })}
                    />
                    <span className="text-sm">禁用</span>
                  </label>
                </div>
              </div>
              <div>
                <label className="label">备注</label>
                <textarea 
                  className="input-field h-24 resize-none"
                  value={editingRole?.remark || ''}
                  onChange={e => setEditingRole({ ...editingRole, remark: e.target.value })}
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

      {/* Permissions Modal */}
      {isPermModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content max-h-[80vh]">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-slate-900">配置权限</h3>
                <p className="text-xs text-slate-500">正在为角色「{editingRole?.name}」配置菜单权限</p>
              </div>
              <button onClick={() => setIsPermModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <XCircle size={24} />
              </button>
            </div>
            <div className="p-6 overflow-y-auto flex-1">
              <div className="flex items-center justify-between mb-4 px-2">
                <span className="text-sm text-slate-500">已选择 {selectedPerms.size} 项权限</span>
                <div className="space-x-2">
                  <button 
                    onClick={() => setSelectedPerms(new Set(menus.flatMap(m => [m.id, ...(m.children?.map(c => c.id) || [])])))}
                    className="text-xs text-blue-600 hover:underline"
                  >
                    全选
                  </button>
                  <button 
                    onClick={() => setSelectedPerms(new Set())}
                    className="text-xs text-slate-500 hover:underline"
                  >
                    取消全选
                  </button>
                </div>
              </div>
              <div className="space-y-1 border border-slate-100 rounded-xl p-2">
                {menus.map(menu => renderMenuNode(menu))}
              </div>
            </div>
            <div className="p-6 border-t border-slate-100 flex justify-end space-x-3">
              <button onClick={() => setIsPermModalOpen(false)} className="btn-secondary">取消</button>
              <button onClick={handleSavePermissions} className="btn-primary">保存权限</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
