import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useTranslation } from "react-i18next";
import { useAuth } from "@/client/features/auth/model/AuthContext";

const RoutineContext = createContext(null);

// -----------------------------
// Storage keys
// -----------------------------
const STORAGE_VERSION = "v1";

// per-user key (new)
const makeUserKey = (identity) =>
  `apexpro.routines.${STORAGE_VERSION}:${String(identity).toLowerCase()}`;

// legacy key (old)
const makeLegacyKey = (email) => `apex_routines_${email}`;

// fallback (auth gec gələndə bərpa üçün)
const LAST_KEY = `apexpro.routines.${STORAGE_VERSION}:__last`;
const LAST_IDENTITY_KEY = `apexpro.routines.${STORAGE_VERSION}:__last_identity`;

// -----------------------------
// Helpers
// -----------------------------
const getUserIdentity = (user) => {
  if (!user) return null;
  if (user.email) return user.email;
  if (user?.profile?.email) return user.profile.email;
  if (user.id) return `id:${user.id}`;
  if (user.uid) return `uid:${user.uid}`;
  return null;
};

const safeParseArray = (raw) => {
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const safeStringify = (value) => {
  try {
    return JSON.stringify(value);
  } catch (e) {
    console.error("[RoutineContext] JSON stringify failed:", e);
    return null;
  }
};

const toJSONSafe = (value) => {
  try {
    return JSON.parse(JSON.stringify(value));
  } catch {
    return null;
  }
};

const isDayObject = (x) =>
  x && typeof x === "object" && ("exercises" in x || "name" in x || "id" in x);

const sanitizeExercise = (ex) => {
  const safe = toJSONSafe(ex);
  if (safe) return safe;

  // circular olsa belə save pozulmasın deyə minimal fallback
  return {
    id: ex?.id ?? null,
    uniqueId: ex?.uniqueId ?? `${Date.now()}-${Math.random()}`,
    name: ex?.name ?? "Exercise",
    sets: Array.isArray(ex?.sets) ? toJSONSafe(ex.sets) ?? [] : [],
  };
};

const normalizeDays = (input) => {
  if (!Array.isArray(input)) return [];

  // builder day objects
  if (input.every(isDayObject)) {
    return input.map((d, idx) => ({
      id: d?.id ?? idx + 1,
      name: d?.name ?? `Day ${idx + 1}`,
      exercises: Array.isArray(d?.exercises)
        ? d.exercises.map(sanitizeExercise)
        : [],
    }));
  }

  // schedule string list
  return input.map((label, idx) => ({
    id: idx + 1,
    name: typeof label === "string" ? label : `Day ${idx + 1}`,
    exercises: [],
  }));
};

const normalizeRoutine = (routine) => {
  const now = new Date().toISOString();

  const rawName =
    (routine && routine.name != null ? routine.name : null) ??
    (routine && routine.title != null ? routine.title : null) ??
    (routine && routine.routineName != null ? routine.routineName : null) ??
    "Untitled";

  const cleanName = String(rawName).trim();
  const finalName = cleanName || "Untitled";

  const rawDays =
    (routine && routine.days != null ? routine.days : null) ??
    (routine && routine.schedule != null ? routine.schedule : null) ??
    (routine && routine.planDays != null ? routine.planDays : null) ??
    [];

  const days = normalizeDays(rawDays);

  const id =
    (routine && routine.id != null ? routine.id : null) ?? Date.now();

  const titleBase =
    routine && routine.title != null ? routine.title : finalName;

  const normalized = {
    // canonical
    id,
    name: finalName,
    days,
    isCustom: routine?.isCustom === true,

    // backward compatible
    title: String(titleBase || "Untitled"),
    schedule: routine?.schedule != null ? routine.schedule : days,

    // optional meta
    image: routine?.image ?? "",
    duration: routine?.duration ?? 45,
    difficulty: routine?.difficulty ?? "Custom",
    meta: routine?.meta ?? {},

    // timestamps (ISO)
    createdAt: routine?.createdAt ?? now,
    updatedAt: now,
    dateAdded: routine?.dateAdded ?? now,
  };

  return toJSONSafe(normalized) ?? normalized;
};

const hasRoutine = (list, id) =>
  Array.isArray(list) && list.some((r) => String(r?.id) === String(id));

const mergeById = (a, b) => {
  const map = new Map();
  [...(a || []), ...(b || [])].forEach((r) => {
    if (!r) return;
    const norm = normalizeRoutine(r);
    map.set(String(norm.id), norm);
  });
  return Array.from(map.values());
};

// -----------------------------
// Provider
// -----------------------------
export const RoutineProvider = ({ children }) => {
  const { t } = useTranslation();
  const { user } = useAuth();

  const identity = getUserIdentity(user);

  const [myRoutines, setMyRoutines] = useState([]);

  const hydratedRef = useRef(false);
  const userKeyRef = useRef(null);

  const persistAll = (identityValue, routines) => {
    const payload = safeStringify(routines);
    if (!payload) return;

    try {
      // 1) per-user (new)
      if (identityValue) {
        const key = makeUserKey(identityValue);
        localStorage.setItem(key, payload);
        userKeyRef.current = key;

        // 2) legacy (email-dirsə)
        const asStr = String(identityValue);
        if (asStr.includes("@")) {
          localStorage.setItem(makeLegacyKey(asStr), payload);
        }

        // 3) last fallback
        localStorage.setItem(LAST_KEY, payload);
        localStorage.setItem(LAST_IDENTITY_KEY, String(identityValue));
      } else {
        // identity yoxdursa da last saxla (auth gec gələndə bərpa edək)
        localStorage.setItem(LAST_KEY, payload);
      }
    } catch (e) {
      console.error("[RoutineContext] localStorage persist failed:", e);
    }
  };

  // 0) İlk mount-da: auth hələ gəlməyibsə belə LAST-dan hydrate et
  useEffect(() => {
    if (hydratedRef.current) return;
    const rawLast = localStorage.getItem(LAST_KEY);
    if (rawLast) {
      const lastList = safeParseArray(rawLast).filter(Boolean).map(normalizeRoutine);
      if (lastList.length) setMyRoutines(lastList);
    }
    hydratedRef.current = true;
  }, []);

  // 1) identity gələndə: userKey/legacy/last-dan oxu və merge et
  useEffect(() => {
    if (!identity) return; // ❗ identity gəlməyibsə boşaltmırıq (sənin bug-un burdan idi)

    const key = makeUserKey(identity);
    userKeyRef.current = key;

    const rawUser = localStorage.getItem(key);

    const rawLegacy = String(identity).includes("@")
      ? localStorage.getItem(makeLegacyKey(identity))
      : null;

    const rawLast = localStorage.getItem(LAST_KEY);
    const lastIdentity = localStorage.getItem(LAST_IDENTITY_KEY);

    const listUser = rawUser ? safeParseArray(rawUser) : [];
    const listLegacy = rawLegacy ? safeParseArray(rawLegacy) : [];

    // last yalnız eyni identity üçün istifadə olunsun (cross-user olmasın)
    const listLast =
      rawLast && lastIdentity && String(lastIdentity) === String(identity)
        ? safeParseArray(rawLast)
        : [];

    const merged = mergeById(listUser, mergeById(listLegacy, listLast));

    // ❗ Əgər merged boşdursa, storage-ı overwrite ETMİRİK.
    // Sadəcə state-i update edirik.
    setMyRoutines(merged.map(normalizeRoutine));
  }, [identity]);

  // 2) Auto persist — AMMA boş list-i overwrite ETMİRİK
  useEffect(() => {
    // identity yoxdursa persist etmirik (auth gec gəlir, storage-ı boşaltmasın!)
    if (!identity) return;

    // ❗ boş list-i avtomatik yazma -> refreshdə “yox olur” problemini kəsir
    if (!myRoutines || myRoutines.length === 0) return;

    persistAll(identity, myRoutines);
  }, [myRoutines, identity]);

  // 3) Add routine — dərhal persist edir
  const addRoutine = (routine) => {
    if (!identity) {
      alert(t("routines.alerts.login_required"));
      return;
    }

    const normalized = normalizeRoutine(routine);

    setMyRoutines((prev) => {
      if (hasRoutine(prev, normalized.id)) {
        alert(t("routines.alerts.already_added"));
        return prev;
      }
      const next = [normalized, ...(prev || [])];
      persistAll(identity, next); // ✅ immediate save
      alert(t("routines.alerts.added"));
      return next;
    });
  };

  // 4) Delete routine — dərhal persist edir (boş olsa da yazırıq ki silinsin)
  const deleteRoutine = (routineId) => {
    if (!identity) {
      setMyRoutines((prev) =>
        (prev || []).filter((r) => String(r?.id) !== String(routineId))
      );
      return;
    }

    setMyRoutines((prev) => {
      const next = (prev || []).filter(
        (r) => String(r?.id) !== String(routineId)
      );
      // delete-də boş list-i də yazırıq, çünki user “silmiş” sayılır
      persistAll(identity, next);
      return next;
    });
  };

  const value = useMemo(
    () => ({ myRoutines, addRoutine, deleteRoutine }),
    [myRoutines]
  );

  return (
    <RoutineContext.Provider value={value}>
      {children}
    </RoutineContext.Provider>
  );
};

export const useRoutine = () => {
  const ctx = useContext(RoutineContext);
  if (!ctx) throw new Error("useRoutine must be used within RoutineProvider");
  return ctx;
};