// src/admin/features/users/usersService.js

const USERS_KEY = "biofuel_users";
const CURRENT_KEY = "biofuel_currentUser";

// dev seed (AuthContext-dəki ilə eyni saxla)
const SEED_ADMIN_EMAIL = "admin@apexpro.local";

export const ROLES = {
  USER: "USER",
  ADMIN: "ADMIN",
  SUPERADMIN: "SUPERADMIN",
};

const safeUpper = (v) => String(v || "").toUpperCase();

const readUsers = () => {
  try {
    const raw = localStorage.getItem(USERS_KEY);
    const arr = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
};

const writeUsers = (users) => {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
};

const readCurrent = () => {
  try {
    const raw = localStorage.getItem(CURRENT_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

const writeCurrent = (u) => {
  localStorage.setItem(CURRENT_KEY, JSON.stringify(u));
};

export const getAllUsers = () => {
  const users = readUsers();

  // normalize role (safety)
  const normalized = users.map((u) => ({
    ...u,
    role: safeUpper(u.role) || ROLES.USER,
  }));

  // SUPERADMIN-ları yuxarıda göstər
  normalized.sort((a, b) => {
    const ra = safeUpper(a.role);
    const rb = safeUpper(b.role);
    const score = (r) => (r === ROLES.SUPERADMIN ? 3 : r === ROLES.ADMIN ? 2 : 1);
    return score(rb) - score(ra);
  });

  return normalized;
};

export const updateUserRole = ({ userId, email, nextRole }) => {
  const role = safeUpper(nextRole);

  if (![ROLES.USER, ROLES.ADMIN, ROLES.SUPERADMIN].includes(role)) {
    throw new Error("Invalid role.");
  }

  const users = readUsers();
  const idx = users.findIndex((u) => (userId ? u.id === userId : u.email === email));
  if (idx === -1) throw new Error("User not found.");

  const target = users[idx];
  const targetEmail = String(target.email || "").toLowerCase();

  // SUPERADMIN qorunur (seed)
  if (targetEmail === SEED_ADMIN_EMAIL.toLowerCase()) {
    // seed hər zaman SUPERADMIN qalmalıdır
    users[idx] = { ...target, role: ROLES.SUPERADMIN };
    writeUsers(users);

    // currentUser seed id/email-dirsə yenilə
    const cur = readCurrent();
    if (cur && (cur.email === target.email || cur.id === target.id)) {
      writeCurrent({ ...cur, role: ROLES.SUPERADMIN });
    }
    return users[idx];
  }

  // digərlərinə USER/ADMIN icazə
  if (role === ROLES.SUPERADMIN) {
    throw new Error("SUPERADMIN role is reserved.");
  }

  users[idx] = { ...target, role };
  writeUsers(users);

  // əgər edit etdiyin user hazırda login user-dirsə, currentUser-u da sync et
  const cur = readCurrent();
  if (cur && (cur.email === target.email || cur.id === target.id)) {
    writeCurrent({ ...cur, role });
  }

  return users[idx];
};
