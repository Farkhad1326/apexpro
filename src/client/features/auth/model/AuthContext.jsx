import React, { createContext, useContext, useEffect, useMemo, useState } from "react";

const AuthContext = createContext();

const USERS_KEY = "biofuel_users";
const CURRENT_KEY = "biofuel_currentUser";

// Admin seed (dev)
const SEED_ADMIN_EMAIL = "admin@apexpro.local";
const SEED_ADMIN_PASSWORD = "admin123";
const SEED_ADMIN_NAME = "Apex Super Admin";

const safeParse = (v, fallback) => {
  try {
    return JSON.parse(v);
  } catch {
    return fallback;
  }
};

const normalizeEmail = (email) => String(email || "").trim().toLowerCase();

const readUsers = () => {
  const raw = localStorage.getItem(USERS_KEY);
  const arr = safeParse(raw || "[]", []);
  return Array.isArray(arr) ? arr : [];
};

const writeUsers = (users) => {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // ✅ Seed admin: yalnız yoxdursa əlavə et, varsa parolu overwrite ETMƏ
  const ensureSeedAdmin = () => {
    const users = readUsers();
    const seedEmail = normalizeEmail(SEED_ADMIN_EMAIL);

    const idx = users.findIndex((u) => normalizeEmail(u.email) === seedEmail);

    if (idx === -1) {
      users.push({
        id: Date.now(),
        fullName: SEED_ADMIN_NAME,
        name: SEED_ADMIN_NAME, // compatibility
        email: SEED_ADMIN_EMAIL,
        password: SEED_ADMIN_PASSWORD,
        role: "SUPERADMIN",
      });
      writeUsers(users);
      return;
    }

    // varsa: role və ad düzəlt, amma parolu saxla
    const prev = users[idx];
    users[idx] = {
      ...prev,
      fullName: prev.fullName || SEED_ADMIN_NAME,
      name: prev.name || prev.fullName || SEED_ADMIN_NAME,
      email: prev.email || SEED_ADMIN_EMAIL,
      password: prev.password || SEED_ADMIN_PASSWORD, // yalnız boşdursa seed
      role: "SUPERADMIN",
    };

    writeUsers(users);
  };

  useEffect(() => {
    ensureSeedAdmin();

    const saved = localStorage.getItem(CURRENT_KEY);
    if (saved) {
      const parsed = safeParse(saved, null);

      if (parsed && typeof parsed === "object") {
        // migration: role yoxdursa USERS list-dən tap
        if (!parsed.role) {
          const users = readUsers();
          const match =
            users.find((u) => normalizeEmail(u.email) === normalizeEmail(parsed.email)) ||
            users.find((u) => u.id === parsed.id);

          parsed.role = match?.role || "USER";
        }

        // compatibility: name/fullName
        if (!parsed.name && parsed.fullName) parsed.name = parsed.fullName;
        if (!parsed.fullName && parsed.name) parsed.fullName = parsed.name;

        setUser(parsed);
        localStorage.setItem(CURRENT_KEY, JSON.stringify(parsed));
      }
    }

    setLoading(false);
  }, []);

  // ✅ Signup
  const signup = (fullName, email, password) => {
    const users = readUsers();
    const e = normalizeEmail(email);

    const exists = users.find((u) => normalizeEmail(u.email) === e);
    if (exists) throw new Error("This email is already registered!");

    const newUser = {
      id: Date.now(),
      fullName,
      name: fullName, // compatibility
      email: email,   // saxlayırıq user-in yazdığı kimi
      password,
      role: "USER",
    };

    users.push(newUser);
    writeUsers(users);
    return true;
  };

  // ✅ Login
  const login = (email, password) => {
    const users = readUsers();
    const e = normalizeEmail(email);

    const validUser = users.find(
      (u) => normalizeEmail(u.email) === e && u.password === password
    );

    if (!validUser) throw new Error("Invalid email or password!");

    const { password: _, ...userWithoutPass } = validUser;

    const safeUser = {
      ...userWithoutPass,
      role: userWithoutPass.role || "USER",
      name: userWithoutPass.name || userWithoutPass.fullName || "",
      fullName: userWithoutPass.fullName || userWithoutPass.name || "",
    };

    setUser(safeUser);
    localStorage.setItem(CURRENT_KEY, JSON.stringify(safeUser));
  };

  // ✅ Change password (no backend, LocalStorage)
  const changePassword = (currentPassword, newPassword) => {
    if (!user?.email) throw new Error("Not authenticated.");

    const users = readUsers();
    const e = normalizeEmail(user.email);

    const idx = users.findIndex((u) => normalizeEmail(u.email) === e);
    if (idx === -1) throw new Error("Account not found.");

    if (users[idx].password !== currentPassword) {
      throw new Error("Current password is incorrect.");
    }

    users[idx] = {
      ...users[idx],
      password: newPassword,
    };

    writeUsers(users);

    // currentUser object password saxlamır, amma yenə də refresh yazırıq (stability)
    const saved = localStorage.getItem(CURRENT_KEY);
    const parsed = safeParse(saved, null);
    if (parsed && typeof parsed === "object") {
      localStorage.setItem(CURRENT_KEY, JSON.stringify(parsed));
    }

    return true;
  };

  // ✅ Logout
  const logout = () => {
    setUser(null);
    localStorage.removeItem(CURRENT_KEY);
    window.location.href = "/auth";
  };

  const value = useMemo(
    () => ({ user, signup, login, logout, changePassword, loading }),
    [user, loading]
  );

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);