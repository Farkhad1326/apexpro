import React, { createContext, useContext, useState, useEffect } from "react";

const AuthContext = createContext();

const USERS_KEY = "biofuel_users";
const CURRENT_KEY = "biofuel_currentUser";

// Admin seed üçün (istəsən dəyiş)
const SEED_ADMIN_EMAIL = "admin@apexpro.local";
const SEED_ADMIN_PASSWORD = "admin123"; // dev-only
const SEED_ADMIN_NAME = "Apex Super Admin";

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // ✅ 0) İlk dəfə superadmin seed (MVP)
  const ensureSeedAdmin = () => {
    const users = JSON.parse(localStorage.getItem(USERS_KEY) || "[]");

    const idx = users.findIndex((u) => u.email === SEED_ADMIN_EMAIL);

    // yoxdursa əlavə et
    if (idx === -1) {
      users.push({
        id: Date.now(),
        fullName: SEED_ADMIN_NAME,
        email: SEED_ADMIN_EMAIL,
        password: SEED_ADMIN_PASSWORD,
        role: "SUPERADMIN",
      });
    } else {
      // varsa, mütləq SUPERADMIN et (köhnə bug-ları tam söndürmək üçün)
      users[idx] = {
        ...users[idx],
        fullName: SEED_ADMIN_NAME,
        email: SEED_ADMIN_EMAIL,
        password: SEED_ADMIN_PASSWORD,
        role: "SUPERADMIN",
      };
    }

    localStorage.setItem(USERS_KEY, JSON.stringify(users));
  };


  // 1) Səhifə açılanda yoxla: Giriş etmiş adam varmı?
  useEffect(() => {
    ensureSeedAdmin();

    const savedUser = localStorage.getItem(CURRENT_KEY);
    if (savedUser) {
      const parsed = JSON.parse(savedUser);

      // ✅ köhnə user-lar üçün migration: role yoxdursa USER et
      if (!parsed.role) {
        const users = JSON.parse(localStorage.getItem(USERS_KEY) || "[]");
        const match =
          users.find((u) => u.email === parsed.email) ||
          users.find((u) => u.id === parsed.id);

        parsed.role = match?.role || "USER";
      }

      setUser(parsed);
      localStorage.setItem(CURRENT_KEY, JSON.stringify(parsed));
    }

    setLoading(false);
  }, []);

  // 2) Qeydiyyat
  const signup = (fullName, email, password) => {
    const users = JSON.parse(localStorage.getItem(USERS_KEY) || "[]");

    const exists = users.find((u) => u.email === email);
    if (exists) throw new Error("This email is already registered!");

    const newUser = {
      id: Date.now(),
      fullName,
      email,
      password,
      role: "USER", // ✅ default role
    };

    users.push(newUser);
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
    return true;
  };

  const login = (email, password) => {
    const users = JSON.parse(localStorage.getItem(USERS_KEY) || "[]");
    const validUser = users.find((u) => u.email === email && u.password === password);

    if (!validUser) throw new Error("Invalid email or password!");

    const { password: _, ...userWithoutPass } = validUser;

    const safeUser = {
      ...userWithoutPass,
      role: userWithoutPass.role || "USER",
    };

    setUser(safeUser);
    localStorage.setItem(CURRENT_KEY, JSON.stringify(safeUser));
  };


  // 4) Logout
  const logout = () => {
    setUser(null);
    localStorage.removeItem(CURRENT_KEY);
    window.location.href = "/auth";
  };

  return (
    <AuthContext.Provider value={{ user, signup, login, logout, loading }}>
      {!loading && children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
