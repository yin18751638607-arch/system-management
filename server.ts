import express from "express";
import { createServer as createViteServer } from "vite";
import Database from "better-sqlite3";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const db = new Database(process.env.DB_PATH || "database.sqlite");

// Initialize Database
db.exec(`
  CREATE TABLE IF NOT EXISTS organizations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE,
    parent_id INTEGER DEFAULT 0,
    sort_order INTEGER DEFAULT 0,
    status INTEGER DEFAULT 1, -- 1: enabled, 0: disabled
    remark TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT NOT NULL UNIQUE,
    phone TEXT NOT NULL UNIQUE,
    password TEXT NOT NULL,
    email TEXT,
    status INTEGER DEFAULT 1,
    remark TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS roles (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE,
    code TEXT NOT NULL UNIQUE,
    status INTEGER DEFAULT 1,
    remark TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS menus (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    parent_id INTEGER DEFAULT 0,
    type TEXT NOT NULL, -- 'DIR', 'MENU', 'BUTTON'
    path TEXT,
    component TEXT,
    icon TEXT,
    sort_order INTEGER DEFAULT 0,
    permission TEXT,
    status INTEGER DEFAULT 1,
    remark TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS user_organizations (
    user_id INTEGER,
    org_id INTEGER,
    PRIMARY KEY (user_id, org_id),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (org_id) REFERENCES organizations(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS user_roles (
    user_id INTEGER,
    role_id INTEGER,
    PRIMARY KEY (user_id, role_id),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS role_permissions (
    role_id INTEGER,
    menu_id INTEGER,
    PRIMARY KEY (role_id, menu_id),
    FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE CASCADE,
    FOREIGN KEY (menu_id) REFERENCES menus(id) ON DELETE CASCADE
  );
`);

// Seed initial data if empty
const orgCount = db.prepare("SELECT count(*) as count FROM organizations").get() as { count: number };
if (orgCount.count === 0) {
  db.prepare("INSERT INTO organizations (name, parent_id, sort_order) VALUES (?, ?, ?)").run("顶级组织", 0, 1);
  db.prepare("INSERT INTO users (username, phone, password) VALUES (?, ?, ?)").run("admin", "13800000000", "Nl@2000");
  db.prepare("INSERT INTO roles (name, code) VALUES (?, ?)").run("超级管理员", "admin");
  db.prepare("INSERT INTO user_roles (user_id, role_id) VALUES (?, ?)").run(1, 1);
  db.prepare("INSERT INTO user_organizations (user_id, org_id) VALUES (?, ?)").run(1, 1);
  
  // Basic menus
  const insertMenu = db.prepare("INSERT INTO menus (name, parent_id, type, path, icon, sort_order) VALUES (?, ?, ?, ?, ?, ?)");
  const sysMgmtId = insertMenu.run("系统管理", 0, "DIR", "/system", "Settings", 1).lastInsertRowid;
  insertMenu.run("组织管理", sysMgmtId, "MENU", "/system/org", "Users", 1);
  insertMenu.run("用户管理", sysMgmtId, "MENU", "/system/user", "User", 2);
  insertMenu.run("角色管理", sysMgmtId, "MENU", "/system/role", "Shield", 3);
  insertMenu.run("菜单管理", sysMgmtId, "MENU", "/system/menu", "Menu", 4);
}

const app = express();
app.use(express.json());

// API Routes
// Organizations
app.get("/api/organizations", (req, res) => {
  const orgs = db.prepare("SELECT * FROM organizations ORDER BY sort_order").all();
  res.json(orgs);
});

app.post("/api/organizations", (req, res) => {
  const { name, parent_id, sort_order, status, remark } = req.body;
  try {
    const result = db.prepare("INSERT INTO organizations (name, parent_id, sort_order, status, remark) VALUES (?, ?, ?, ?, ?)").run(name, parent_id, sort_order, status, remark);
    res.json({ id: result.lastInsertRowid });
  } catch (e: any) {
    res.status(400).json({ error: e.message });
  }
});

app.put("/api/organizations/:id", (req, res) => {
  const { name, parent_id, sort_order, status, remark } = req.body;
  const { id } = req.params;
  try {
    db.prepare("UPDATE organizations SET name = ?, parent_id = ?, sort_order = ?, status = ?, remark = ? WHERE id = ?").run(name, parent_id, sort_order, status, remark, id);
    res.json({ success: true });
  } catch (e: any) {
    res.status(400).json({ error: e.message });
  }
});

app.delete("/api/organizations/:id", (req, res) => {
  const { id } = req.params;
  // Check children
  const children = db.prepare("SELECT count(*) as count FROM organizations WHERE parent_id = ?").get(id) as { count: number };
  if (children.count > 0) return res.status(400).json({ error: "存在子组织，无法删除" });
  // Check users
  const users = db.prepare("SELECT count(*) as count FROM user_organizations WHERE org_id = ?").get(id) as { count: number };
  if (users.count > 0) return res.status(400).json({ error: "存在关联用户，无法删除" });

  db.prepare("DELETE FROM organizations WHERE id = ?").run(id);
  res.json({ success: true });
});

// Users
app.get("/api/users", (req, res) => {
  const users = db.prepare(`
    SELECT u.*, 
    (SELECT GROUP_CONCAT(o.name) FROM organizations o JOIN user_organizations uo ON o.id = uo.org_id WHERE uo.user_id = u.id) as org_names,
    (SELECT GROUP_CONCAT(uo.org_id) FROM user_organizations uo WHERE uo.user_id = u.id) as org_ids,
    (SELECT GROUP_CONCAT(r.name) FROM roles r JOIN user_roles ur ON r.id = ur.role_id WHERE ur.user_id = u.id) as role_names,
    (SELECT GROUP_CONCAT(ur.role_id) FROM user_roles ur WHERE ur.user_id = u.id) as role_ids
    FROM users u
  `).all();
  res.json(users);
});

app.post("/api/users", (req, res) => {
  const { username, phone, password, email, status, remark, org_ids, role_ids } = req.body;
  const insertUser = db.transaction(() => {
    const result = db.prepare("INSERT INTO users (username, phone, password, email, status, remark) VALUES (?, ?, ?, ?, ?, ?)").run(username, phone, password, email, status, remark);
    const userId = result.lastInsertRowid;
    if (org_ids) {
      const insertOrg = db.prepare("INSERT INTO user_organizations (user_id, org_id) VALUES (?, ?)");
      org_ids.forEach((oid: number) => insertOrg.run(userId, oid));
    }
    if (role_ids) {
      const insertRole = db.prepare("INSERT INTO user_roles (user_id, role_id) VALUES (?, ?)");
      role_ids.forEach((rid: number) => insertRole.run(userId, rid));
    }
    return userId;
  });
  try {
    const id = insertUser();
    res.json({ id });
  } catch (e: any) {
    res.status(400).json({ error: e.message });
  }
});

app.put("/api/users/:id", (req, res) => {
  const { phone, email, status, remark, org_ids, role_ids } = req.body;
  const { id } = req.params;
  const updateUser = db.transaction(() => {
    db.prepare("UPDATE users SET phone = ?, email = ?, status = ?, remark = ? WHERE id = ?").run(phone, email, status, remark, id);
    db.prepare("DELETE FROM user_organizations WHERE user_id = ?").run(id);
    if (org_ids) {
      const insertOrg = db.prepare("INSERT INTO user_organizations (user_id, org_id) VALUES (?, ?)");
      org_ids.forEach((oid: number) => insertOrg.run(id, oid));
    }
    db.prepare("DELETE FROM user_roles WHERE user_id = ?").run(id);
    if (role_ids) {
      const insertRole = db.prepare("INSERT INTO user_roles (user_id, role_id) VALUES (?, ?)");
      role_ids.forEach((rid: number) => insertRole.run(id, rid));
    }
  });
  try {
    updateUser();
    res.json({ success: true });
  } catch (e: any) {
    res.status(400).json({ error: e.message });
  }
});

app.delete("/api/users/:id", (req, res) => {
  const { id } = req.params;
  db.prepare("DELETE FROM users WHERE id = ?").run(id);
  res.json({ success: true });
});

app.post("/api/users/:id/reset-password", (req, res) => {
  const { id } = req.params;
  db.prepare("UPDATE users SET password = ? WHERE id = ?").run("Nl@2000", id);
  res.json({ success: true });
});

// Roles
app.get("/api/roles", (req, res) => {
  const roles = db.prepare(`
    SELECT r.*,
    (SELECT GROUP_CONCAT(rp.menu_id) FROM role_permissions rp WHERE rp.role_id = r.id) as permission_ids
    FROM roles r
  `).all();
  res.json(roles);
});

app.post("/api/roles", (req, res) => {
  const { name, code, status, remark } = req.body;
  try {
    const result = db.prepare("INSERT INTO roles (name, code, status, remark) VALUES (?, ?, ?, ?)").run(name, code, status, remark);
    res.json({ id: result.lastInsertRowid });
  } catch (e: any) {
    res.status(400).json({ error: e.message });
  }
});

app.put("/api/roles/:id", (req, res) => {
  const { name, status, remark } = req.body;
  const { id } = req.params;
  try {
    db.prepare("UPDATE roles SET name = ?, status = ?, remark = ? WHERE id = ?").run(name, status, remark, id);
    res.json({ success: true });
  } catch (e: any) {
    res.status(400).json({ error: e.message });
  }
});

app.delete("/api/roles/:id", (req, res) => {
  const { id } = req.params;
  const users = db.prepare("SELECT count(*) as count FROM user_roles WHERE role_id = ?").get(id) as { count: number };
  if (users.count > 0) return res.status(400).json({ error: "存在关联用户，无法删除" });
  db.prepare("DELETE FROM roles WHERE id = ?").run(id);
  res.json({ success: true });
});

app.post("/api/roles/:id/permissions", (req, res) => {
  const { id } = req.params;
  const { menu_ids } = req.body;
  const updatePerms = db.transaction(() => {
    db.prepare("DELETE FROM role_permissions WHERE role_id = ?").run(id);
    const insert = db.prepare("INSERT INTO role_permissions (role_id, menu_id) VALUES (?, ?)");
    menu_ids.forEach((mid: number) => insert.run(id, mid));
  });
  try {
    updatePerms();
    res.json({ success: true });
  } catch (e: any) {
    res.status(400).json({ error: e.message });
  }
});

// Menus
app.get("/api/menus", (req, res) => {
  const menus = db.prepare("SELECT * FROM menus ORDER BY sort_order").all();
  res.json(menus);
});

app.post("/api/menus", (req, res) => {
  const { name, parent_id, type, path, component, icon, sort_order, permission, status, remark } = req.body;
  try {
    const result = db.prepare("INSERT INTO menus (name, parent_id, type, path, component, icon, sort_order, permission, status, remark) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)").run(name, parent_id, type, path, component, icon, sort_order, permission, status, remark);
    res.json({ id: result.lastInsertRowid });
  } catch (e: any) {
    res.status(400).json({ error: e.message });
  }
});

app.put("/api/menus/:id", (req, res) => {
  const { name, parent_id, type, path, component, icon, sort_order, permission, status, remark } = req.body;
  const { id } = req.params;
  try {
    db.prepare("UPDATE menus SET name = ?, parent_id = ?, type = ?, path = ?, component = ?, icon = ?, sort_order = ?, permission = ?, status = ?, remark = ? WHERE id = ?").run(name, parent_id, type, path, component, icon, sort_order, permission, status, remark, id);
    res.json({ success: true });
  } catch (e: any) {
    res.status(400).json({ error: e.message });
  }
});

app.delete("/api/menus/:id", (req, res) => {
  const { id } = req.params;
  const children = db.prepare("SELECT count(*) as count FROM menus WHERE parent_id = ?").get(id) as { count: number };
  if (children.count > 0) return res.status(400).json({ error: "存在子菜单，无法删除" });
  db.prepare("DELETE FROM menus WHERE id = ?").run(id);
  res.json({ success: true });
});

async function startServer() {
  const PORT = 3000;

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, "dist")));
    app.get("*", (req, res) => {
      res.sendFile(path.join(__dirname, "dist", "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
