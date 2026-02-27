import React, { useState, useEffect } from 'react';
import { 
  Plus, 
  Edit2, 
  Trash2, 
  ChevronRight, 
  ChevronDown, 
  Folder, 
  FileText, 
  MousePointer2,
  XCircle,
  Save,
  RotateCcw
} from 'lucide-react';

interface Menu {
  id: number;
  name: string;
  parent_id: number;
  type: string;
  path: string;
  component: string;
  icon: string;
  sort_order: number;
  permission: string;
  status: number;
  remark: string;
  children?: Menu[];
}

export default function MenuMgmt() {
  const [menus, setMenus] = useState<Menu[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedKeys, setExpandedKeys] = useState<Set<number>>(new Set([1]));
  const [selectedMenu, setSelectedMenu] = useState<Partial<Menu> | null>(null);
  const [isEditing, setIsEditing] = useState(false);

  useEffect(() => {
    fetchMenus();
  }, []);

  const fetchMenus = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/menus');
      const data = await res.json();
      setMenus(buildTree(data));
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

  const toggleExpand = (id: number) => {
    const newKeys = new Set(expandedKeys);
    if (newKeys.has(id)) newKeys.delete(id);
    else newKeys.add(id);
    setExpandedKeys(newKeys);
  };

  const handleSave = async () => {
    if (!selectedMenu) return;
    const method = selectedMenu.id ? 'PUT' : 'POST';
    const url = selectedMenu.id ? `/api/menus/${selectedMenu.id}` : '/api/menus';
    
    try {
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(selectedMenu)
      });
      if (res.ok) {
        setIsEditing(false);
        fetchMenus();
      } else {
        const err = await res.json();
        alert(err.error);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('确认删除该菜单/按钮？存在子节点时不可删除。')) return;
    try {
      const res = await fetch(`/api/menus/${id}`, { method: 'DELETE' });
      if (res.ok) {
        setSelectedMenu(null);
        fetchMenus();
      } else {
        const err = await res.json();
        alert(err.error);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const renderMenuNode = (node: Menu, level = 0) => {
    const isExpanded = expandedKeys.has(node.id);
    const hasChildren = node.children && node.children.length > 0;
    const isSelected = selectedMenu?.id === node.id;

    const Icon = node.type === 'DIR' ? Folder : node.type === 'MENU' ? FileText : MousePointer2;

    return (
      <div key={node.id}>
        <div 
          className={`group flex items-center py-2 px-3 rounded-lg cursor-pointer transition-all mb-1 ${
            isSelected ? 'bg-blue-50 text-blue-600' : 'hover:bg-slate-50 text-slate-600'
          }`}
          style={{ marginLeft: `${level * 20}px` }}
          onClick={() => {
            setSelectedMenu(node);
            setIsEditing(false);
          }}
        >
          <button 
            onClick={(e) => {
              e.stopPropagation();
              toggleExpand(node.id);
            }}
            className={`p-1 mr-1 rounded hover:bg-slate-200 text-slate-400 transition-all ${!hasChildren ? 'invisible' : ''}`}
          >
            {isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
          </button>
          <Icon size={16} className="mr-2" />
          <span className="text-sm font-medium truncate flex-1">{node.name}</span>
          {node.status === 0 && <span className="text-[10px] text-slate-400 ml-2">禁用</span>}
        </div>
        {isExpanded && hasChildren && (
          <div>
            {node.children!.map(child => renderMenuNode(child, level + 1))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="h-full flex flex-col space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">菜单管理</h1>
          <p className="text-sm text-slate-500 mt-1">维护系统全部导航菜单及功能按钮。</p>
        </div>
        <div className="flex space-x-2">
          <button 
            onClick={() => {
              setSelectedMenu({ type: 'DIR', parent_id: 0, status: 1, sort_order: 1 });
              setIsEditing(true);
            }}
            className="btn-secondary text-sm flex items-center"
          >
            <Plus size={16} className="mr-1" /> 新增目录
          </button>
          <button 
            onClick={() => {
              setSelectedMenu({ type: 'MENU', parent_id: selectedMenu?.id || 0, status: 1, sort_order: 1 });
              setIsEditing(true);
            }}
            className="btn-primary text-sm flex items-center"
          >
            <Plus size={16} className="mr-1" /> 新增菜单
          </button>
        </div>
      </div>

      <div className="flex-1 flex space-x-6 overflow-hidden">
        {/* Left: Menu Tree */}
        <div className="w-80 bg-white rounded-2xl border border-slate-200 shadow-sm flex flex-col overflow-hidden">
          <div className="p-4 border-b border-slate-100 bg-slate-50/50">
            <h3 className="text-sm font-bold text-slate-700 flex items-center">
              <Folder size={16} className="mr-2 text-blue-500" /> 菜单架构
            </h3>
          </div>
          <div className="flex-1 overflow-y-auto p-3">
            {loading ? (
              <div className="text-center py-10 text-slate-400">加载中...</div>
            ) : (
              menus.map(menu => renderMenuNode(menu))
            )}
          </div>
        </div>

        {/* Right: Detail Panel */}
        <div className="flex-1 bg-white rounded-2xl border border-slate-200 shadow-sm flex flex-col overflow-hidden">
          {selectedMenu ? (
            <>
              <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                <h3 className="text-lg font-bold text-slate-900">
                  {isEditing ? (selectedMenu.id ? '编辑节点' : '新增节点') : '节点详情'}
                </h3>
                <div className="flex space-x-2">
                  {!isEditing && (
                    <>
                      <button 
                        onClick={() => setIsEditing(true)}
                        className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-all"
                      >
                        <Edit2 size={18} />
                      </button>
                      <button 
                        onClick={() => handleDelete(selectedMenu.id!)}
                        className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-all"
                      >
                        <Trash2 size={18} />
                      </button>
                    </>
                  )}
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-8">
                <div className="max-w-2xl space-y-6">
                  <div className="grid grid-cols-2 gap-6">
                    <div>
                      <label className="label">菜单类型</label>
                      <select 
                        className="input-field disabled:bg-slate-50"
                        disabled={!isEditing}
                        value={selectedMenu.type}
                        onChange={e => setSelectedMenu({ ...selectedMenu, type: e.target.value })}
                      >
                        <option value="DIR">目录</option>
                        <option value="MENU">菜单</option>
                        <option value="BUTTON">按钮</option>
                      </select>
                    </div>
                    <div>
                      <label className="label">上级菜单</label>
                      <select 
                        className="input-field disabled:bg-slate-50"
                        disabled={!isEditing}
                        value={selectedMenu.parent_id}
                        onChange={e => setSelectedMenu({ ...selectedMenu, parent_id: Number(e.target.value) })}
                      >
                        <option value={0}>顶级菜单</option>
                        {/* Flattened menu list */}
                        {menus.map(m => (
                          <option key={m.id} value={m.id}>{m.name}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="label">菜单名称 <span className="text-red-500">*</span></label>
                    <input 
                      type="text" 
                      className="input-field disabled:bg-slate-50"
                      disabled={!isEditing}
                      value={selectedMenu.name || ''}
                      onChange={e => setSelectedMenu({ ...selectedMenu, name: e.target.value })}
                    />
                  </div>

                  {selectedMenu.type !== 'BUTTON' && (
                    <div className="grid grid-cols-2 gap-6">
                      <div>
                        <label className="label">路由地址</label>
                        <input 
                          type="text" 
                          className="input-field disabled:bg-slate-50"
                          disabled={!isEditing}
                          value={selectedMenu.path || ''}
                          onChange={e => setSelectedMenu({ ...selectedMenu, path: e.target.value })}
                        />
                      </div>
                      <div>
                        <label className="label">图标</label>
                        <input 
                          type="text" 
                          className="input-field disabled:bg-slate-50"
                          disabled={!isEditing}
                          value={selectedMenu.icon || ''}
                          onChange={e => setSelectedMenu({ ...selectedMenu, icon: e.target.value })}
                        />
                      </div>
                    </div>
                  )}

                  {selectedMenu.type === 'BUTTON' && (
                    <div>
                      <label className="label">权限标识 <span className="text-red-500">*</span></label>
                      <input 
                        type="text" 
                        className="input-field disabled:bg-slate-50"
                        disabled={!isEditing}
                        value={selectedMenu.permission || ''}
                        onChange={e => setSelectedMenu({ ...selectedMenu, permission: e.target.value })}
                        placeholder="sys:user:add"
                      />
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-6">
                    <div>
                      <label className="label">排序号</label>
                      <input 
                        type="number" 
                        className="input-field disabled:bg-slate-50"
                        disabled={!isEditing}
                        value={selectedMenu.sort_order || 0}
                        onChange={e => setSelectedMenu({ ...selectedMenu, sort_order: Number(e.target.value) })}
                      />
                    </div>
                    <div>
                      <label className="label">状态</label>
                      <div className="flex items-center space-x-4 h-10">
                        <label className="flex items-center cursor-pointer">
                          <input 
                            type="radio" 
                            className="mr-2"
                            disabled={!isEditing}
                            checked={selectedMenu.status === 1}
                            onChange={() => setSelectedMenu({ ...selectedMenu, status: 1 })}
                          />
                          <span className="text-sm">启用</span>
                        </label>
                        <label className="flex items-center cursor-pointer">
                          <input 
                            type="radio" 
                            className="mr-2"
                            disabled={!isEditing}
                            checked={selectedMenu.status === 0}
                            onChange={() => setSelectedMenu({ ...selectedMenu, status: 0 })}
                          />
                          <span className="text-sm">禁用</span>
                        </label>
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="label">备注</label>
                    <textarea 
                      className="input-field h-24 resize-none disabled:bg-slate-50"
                      disabled={!isEditing}
                      value={selectedMenu.remark || ''}
                      onChange={e => setSelectedMenu({ ...selectedMenu, remark: e.target.value })}
                    />
                  </div>
                </div>
              </div>

              {isEditing && (
                <div className="p-6 border-t border-slate-100 flex justify-end space-x-3 bg-slate-50/30">
                  <button 
                    onClick={() => {
                      setIsEditing(false);
                      if (!selectedMenu.id) setSelectedMenu(null);
                    }} 
                    className="btn-secondary flex items-center"
                  >
                    <RotateCcw size={16} className="mr-2" /> 取消
                  </button>
                  <button onClick={handleSave} className="btn-primary flex items-center">
                    <Save size={16} className="mr-2" /> 保存修改
                  </button>
                </div>
              )}
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-slate-400">
              <Folder size={64} className="mb-4 opacity-10" />
              <p>请选择左侧菜单节点进行编辑或查看详情</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
