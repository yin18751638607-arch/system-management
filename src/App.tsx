/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { 
  Users, 
  User, 
  Shield, 
  Menu as MenuIcon, 
  Settings, 
  ChevronRight, 
  LogOut,
  Bell,
  LayoutDashboard
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

// Components
import OrganizationMgmt from './components/OrganizationMgmt';
import UserMgmt from './components/UserMgmt';
import RoleMgmt from './components/RoleMgmt';
import MenuMgmt from './components/MenuMgmt';

type Tab = 'org' | 'user' | 'role' | 'menu' | 'dashboard';

export default function App() {
  const [activeTab, setActiveTab] = useState<Tab>('org');
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);

  const menuItems = [
    { id: 'dashboard', name: '工作台', icon: LayoutDashboard },
    { id: 'system', name: '系统管理', icon: Settings, children: [
      { id: 'org', name: '组织管理', icon: Users },
      { id: 'user', name: '用户管理', icon: User },
      { id: 'role', name: '角色管理', icon: Shield },
      { id: 'menu', name: '菜单管理', icon: MenuIcon },
    ]},
  ];

  return (
    <div className="flex h-screen w-full bg-slate-50 overflow-hidden">
      {/* Sidebar */}
      <motion.aside 
        initial={false}
        animate={{ width: isSidebarOpen ? 260 : 80 }}
        className="bg-white border-r border-slate-200 flex flex-col z-30"
      >
        <div className="h-16 flex items-center px-6 border-b border-slate-100">
          <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center text-white font-bold shrink-0">N</div>
          {isSidebarOpen && <span className="ml-3 font-bold text-slate-800 truncate">纳龙管理平台</span>}
        </div>

        <nav className="flex-1 py-4 px-3 space-y-1 overflow-y-auto">
          {menuItems.map(item => (
            <div key={item.id}>
              {item.children ? (
                <div className="mb-2">
                  {isSidebarOpen && <div className="px-3 py-2 text-xs font-semibold text-slate-400 uppercase tracking-wider">{item.name}</div>}
                  <div className="space-y-1">
                    {item.children.map(child => (
                      <button
                        key={child.id}
                        onClick={() => setActiveTab(child.id as Tab)}
                        className={`w-full flex items-center px-3 py-2 rounded-xl transition-all ${
                          activeTab === child.id 
                            ? 'bg-blue-50 text-blue-600' 
                            : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                        }`}
                      >
                        <child.icon size={20} className="shrink-0" />
                        {isSidebarOpen && <span className="ml-3 font-medium truncate">{child.name}</span>}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <button
                  onClick={() => setActiveTab(item.id as Tab)}
                  className={`w-full flex items-center px-3 py-2 rounded-xl transition-all mb-1 ${
                    activeTab === item.id 
                      ? 'bg-blue-50 text-blue-600' 
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <item.icon size={20} className="shrink-0" />
                  {isSidebarOpen && <span className="ml-3 font-medium truncate">{item.name}</span>}
                </button>
              )}
            </div>
          ))}
        </nav>

        <div className="p-4 border-t border-slate-100">
          <button className="w-full flex items-center px-3 py-2 text-slate-600 hover:text-red-600 hover:bg-red-50 rounded-xl transition-all">
            <LogOut size={20} className="shrink-0" />
            {isSidebarOpen && <span className="ml-3 font-medium">退出登录</span>}
          </button>
        </div>
      </motion.aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-8 z-20">
          <div className="flex items-center space-x-4">
            <button 
              onClick={() => setIsSidebarOpen(!isSidebarOpen)}
              className="p-2 hover:bg-slate-100 rounded-lg text-slate-500"
            >
              <MenuIcon size={20} />
            </button>
            <div className="flex items-center text-sm text-slate-500">
              <span>首页</span>
              <ChevronRight size={14} className="mx-2" />
              <span className="text-slate-900 font-medium">
                {activeTab === 'org' && '组织管理'}
                {activeTab === 'user' && '用户管理'}
                {activeTab === 'role' && '角色管理'}
                {activeTab === 'menu' && '菜单管理'}
                {activeTab === 'dashboard' && '工作台'}
              </span>
            </div>
          </div>

          <div className="flex items-center space-x-4">
            <button className="p-2 hover:bg-slate-100 rounded-full text-slate-500 relative">
              <Bell size={20} />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full border-2 border-white"></span>
            </button>
            <div className="flex items-center space-x-3 pl-4 border-l border-slate-200">
              <div className="text-right hidden sm:block">
                <div className="text-sm font-semibold text-slate-900">管理员</div>
                <div className="text-xs text-slate-500">超级管理员</div>
              </div>
              <div className="w-10 h-10 bg-slate-200 rounded-full overflow-hidden border border-slate-300">
                <img src="https://picsum.photos/seed/admin/100/100" alt="Avatar" referrerPolicy="no-referrer" />
              </div>
            </div>
          </div>
        </header>

        {/* Content Area */}
        <main className="flex-1 overflow-y-auto p-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
              className="h-full"
            >
              {activeTab === 'org' && <OrganizationMgmt />}
              {activeTab === 'user' && <UserMgmt />}
              {activeTab === 'role' && <RoleMgmt />}
              {activeTab === 'menu' && <MenuMgmt />}
              {activeTab === 'dashboard' && (
                <div className="flex items-center justify-center h-full text-slate-400 flex-col">
                  <LayoutDashboard size={64} className="mb-4 opacity-20" />
                  <p className="text-xl font-medium">欢迎使用纳龙系统管理平台</p>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}
