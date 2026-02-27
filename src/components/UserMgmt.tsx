import React, { useState, useEffect } from 'react';
import { 
  Search, 
  Plus, 
  Edit2, 
  Trash2, 
  User,
  MoreVertical,
  XCircle,
  Key,
  Eye,
  EyeOff,
  ShieldCheck,
  Building2
} from 'lucide-react';

interface UserData {
  id: number;
  username: string;
  phone: string;
  email: string;
  status: number;
  remark: string;
  org_names: string;
  org_ids: string;
  role_names: string;
  role_ids: string;
  created_at: string;
}

interface Org {
  id: number;
  name: string;
}

interface Role {
  id: number;
  name: string;
}

export default function UserMgmt() {
  const [users, setUsers] = useState<UserData[]>([]);
  const [orgs, setOrgs] = useState<Org[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<any>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [passwordStrength, setPasswordStrength] = useState(0); // 0-3

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [uRes, oRes, rRes] = await Promise.all([
        fetch('/api/users'),
        fetch('/api/organizations'),
        fetch('/api/roles')
      ]);
      setUsers(await uRes.json());
      setOrgs(await oRes.json());
      setRoles(await rRes.json());
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const validatePassword = (pwd: string) => {
    let strength = 0;
    if (pwd.length >= 8) strength++;
    if (/[A-Z]/.test(pwd) && /[a-z]/.test(pwd)) strength++;
    if (/[0-9]/.test(pwd) && /[^A-Za-z0-9]/.test(pwd)) strength++;
    setPasswordStrength(strength);
    return strength === 3;
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser.id && !validatePassword(editingUser.password)) {
      alert('请输入强密码');
      return;
    }
    const method = editingUser.id ? 'PUT' : 'POST';
    const url = editingUser.id ? `/api/users/${editingUser.id}` : '/api/users';
    
    try {
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editingUser)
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
    if (!confirm('确认删除该用户？删除后不可恢复')) return;
    try {
      const res = await fetch(`/api/users/${id}`, { method: 'DELETE' });
      if (res.ok) fetchData();
    } catch (e) {
      console.error(e);
    }
  };

  const handleResetPassword = async (id: number) => {
    if (!confirm('确认重置该用户密码为 Nl@2000？重置后请通知用户登录后修改')) return;
    try {
      const res = await fetch(`/api/users/${id}/reset-password`, { method: 'POST' });
      if (res.ok) alert('密码重置成功，初始密码为 Nl@2000');
    } catch (e) {
      console.error(e);
    }
  };

  const filteredUsers = users.filter(u => 
    u.username.includes(searchQuery) || u.phone.includes(searchQuery)
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">用户管理</h1>
          <p className="text-sm text-slate-500 mt-1">维护系统登录用户信息，完成用户与多组织、角色的绑定。</p>
        </div>
        <button 
          onClick={() => {
            setEditingUser({ status: 1, org_ids: [], role_ids: [] });
            setIsModalOpen(true);
            setPasswordStrength(0);
          }}
          className="btn-primary flex items-center"
        >
          <Plus size={18} className="mr-2" />
          新增用户
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
          <div className="relative max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input 
              type="text" 
              placeholder="搜索用户名/手机号..." 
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
                <th className="px-6 py-4">用户名</th>
                <th className="px-6 py-4">手机号</th>
                <th className="px-6 py-4">所属组织</th>
                <th className="px-6 py-4">绑定角色</th>
                <th className="px-6 py-4">状态</th>
                <th className="px-6 py-4">创建时间</th>
                <th className="px-6 py-4 text-right">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr><td colSpan={7} className="px-6 py-12 text-center text-slate-400">加载中...</td></tr>
              ) : filteredUsers.length > 0 ? (
                filteredUsers.map(user => (
                  <tr key={user.id} className="hover:bg-slate-50 transition-colors group">
                    <td className="px-6 py-4">
                      <div className="flex items-center">
                        <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center mr-3 font-bold text-xs">
                          {user.username[0].toUpperCase()}
                        </div>
                        <span className="font-medium text-slate-700">{user.username}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-600">{user.phone}</td>
                    <td className="px-6 py-4">
                      <div className="flex flex-wrap gap-1">
                        {user.org_names?.split(',').map((name, i) => (
                          <span key={i} className="px-2 py-0.5 bg-slate-100 text-slate-600 text-[10px] rounded flex items-center">
                            <Building2 size={10} className="mr-1" /> {name}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-wrap gap-1">
                        {user.role_names?.split(',').map((name, i) => (
                          <span key={i} className="px-2 py-0.5 bg-blue-50 text-blue-600 text-[10px] rounded flex items-center">
                            <ShieldCheck size={10} className="mr-1" /> {name}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`status-tag ${user.status ? 'status-enabled' : 'status-disabled'}`}>
                        {user.status ? '启用' : '禁用'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-400">{new Date(user.created_at).toLocaleDateString()}</td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end space-x-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button 
                          onClick={() => handleResetPassword(user.id)}
                          className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg"
                          title="重置密码"
                        >
                          <Key size={16} />
                        </button>
                        <button 
                          onClick={() => {
                            setEditingUser({
                              ...user,
                              org_ids: user.org_ids?.split(',').map(Number) || [],
                              role_ids: user.role_ids?.split(',').map(Number) || []
                            });
                            setIsModalOpen(true);
                          }}
                          className="p-1.5 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg"
                          title="编辑"
                        >
                          <Edit2 size={16} />
                        </button>
                        <button 
                          onClick={() => handleDelete(user.id)}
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
                <tr><td colSpan={7} className="px-6 py-12 text-center text-slate-400">暂无用户数据</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal */}
      {isModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content max-h-[90vh]">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">
                {editingUser?.id ? '编辑用户' : '新增用户'}
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <XCircle size={24} />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-4 overflow-y-auto">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">用户名 <span className="text-red-500">*</span></label>
                  <input 
                    type="text" 
                    required
                    disabled={!!editingUser?.id}
                    className="input-field disabled:bg-slate-50"
                    value={editingUser?.username || ''}
                    onChange={e => setEditingUser({ ...editingUser, username: e.target.value })}
                  />
                </div>
                <div>
                  <label className="label">手机号 <span className="text-red-500">*</span></label>
                  <input 
                    type="tel" 
                    required
                    className="input-field"
                    value={editingUser?.phone || ''}
                    onChange={e => setEditingUser({ ...editingUser, phone: e.target.value })}
                  />
                </div>
              </div>

              {!editingUser?.id && (
                <div>
                  <label className="label">登录密码 <span className="text-red-500">*</span></label>
                  <div className="relative">
                    <input 
                      type={showPassword ? 'text' : 'password'} 
                      required
                      className="input-field pr-10"
                      value={editingUser?.password || ''}
                      onChange={e => {
                        setEditingUser({ ...editingUser, password: e.target.value });
                        validatePassword(e.target.value);
                      }}
                    />
                    <button 
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                    >
                      {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                  <div className="mt-2 flex space-x-1 h-1">
                    {[0, 1, 2].map(i => (
                      <div key={i} className={`flex-1 rounded-full ${i < passwordStrength ? (passwordStrength === 3 ? 'bg-emerald-500' : 'bg-amber-500') : 'bg-slate-200'}`}></div>
                    ))}
                  </div>
                  <p className="text-[10px] text-slate-400 mt-1">需包含大小写字母、数字及特殊符号，长度8-16位</p>
                </div>
              )}

              <div>
                <label className="label">所属组织 <span className="text-red-500">*</span></label>
                <div className="border border-slate-200 rounded-lg p-3 max-h-32 overflow-y-auto grid grid-cols-2 gap-2">
                  {orgs.map(org => (
                    <label key={org.id} className="flex items-center text-sm text-slate-600 cursor-pointer hover:text-blue-600">
                      <input 
                        type="checkbox" 
                        className="mr-2"
                        checked={editingUser?.org_ids?.includes(org.id)}
                        onChange={e => {
                          const ids = new Set(editingUser.org_ids || []);
                          if (e.target.checked) ids.add(org.id);
                          else ids.delete(org.id);
                          setEditingUser({ ...editingUser, org_ids: Array.from(ids) });
                        }}
                      />
                      {org.name}
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <label className="label">绑定角色 <span className="text-red-500">*</span></label>
                <div className="border border-slate-200 rounded-lg p-3 max-h-32 overflow-y-auto flex flex-wrap gap-2">
                  {roles.map(role => (
                    <label key={role.id} className="flex items-center text-sm text-slate-600 cursor-pointer hover:text-blue-600 bg-slate-50 px-2 py-1 rounded">
                      <input 
                        type="checkbox" 
                        className="mr-2"
                        checked={editingUser?.role_ids?.includes(role.id)}
                        onChange={e => {
                          const ids = new Set(editingUser.role_ids || []);
                          if (e.target.checked) ids.add(role.id);
                          else ids.delete(role.id);
                          setEditingUser({ ...editingUser, role_ids: Array.from(ids) });
                        }}
                      />
                      {role.name}
                    </label>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">邮箱</label>
                  <input 
                    type="email" 
                    className="input-field"
                    value={editingUser?.email || ''}
                    onChange={e => setEditingUser({ ...editingUser, email: e.target.value })}
                  />
                </div>
                <div>
                  <label className="label">状态</label>
                  <div className="flex items-center space-x-4 h-10">
                    <label className="flex items-center cursor-pointer">
                      <input 
                        type="radio" 
                        className="mr-2"
                        checked={editingUser?.status === 1}
                        onChange={() => setEditingUser({ ...editingUser, status: 1 })}
                      />
                      <span className="text-sm">启用</span>
                    </label>
                    <label className="flex items-center cursor-pointer">
                      <input 
                        type="radio" 
                        className="mr-2"
                        checked={editingUser?.status === 0}
                        onChange={() => setEditingUser({ ...editingUser, status: 0 })}
                      />
                      <span className="text-sm">禁用</span>
                    </label>
                  </div>
                </div>
              </div>

              <div>
                <label className="label">备注</label>
                <textarea 
                  className="input-field h-20 resize-none"
                  value={editingUser?.remark || ''}
                  onChange={e => setEditingUser({ ...editingUser, remark: e.target.value })}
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
