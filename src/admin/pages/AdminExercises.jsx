// src/admin/pages/AdminExercises.jsx
import React, { useCallback, useEffect, useMemo, useState } from "react";

import {
  ensureExercisesSeeded,
  listExercises,
  upsertExercise,
  archiveExercise,
  restoreExercise,
  resetExercises,
} from "@/admin/features/exercises/services/exercisesService";

import { PERMS, can } from "@/app/guards/permissions";

// Client seed dataset
import * as ExercisesData from "@/client/pages/exercises/data/exercises";

import ExercisesHeader from "@/admin/features/exercises/components/ExercisesHeader";
import ExercisesToolbar from "@/admin/features/exercises/components/ExercisesToolbar";
import ExercisesGrid from "@/admin/features/exercises/components/ExercisesGrid";
import ExerciseDrawer from "@/admin/features/exercises/components/ExerciseDrawer";
import ExerciseEditModal from "@/admin/features/exercises/components/ExerciseEditModal";

const CURRENT_KEY = "biofuel_currentUser";

function getSeedArray(mod) {
  const seed = mod?.exercises ?? mod?.default ?? mod?.EXERCISES ?? mod?.data ?? [];
  return Array.isArray(seed) ? seed : [];
}

function readCurrentUser() {
  if (typeof window === "undefined" || !window.localStorage) return null;
  const raw = window.localStorage.getItem(CURRENT_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export default function AdminExercises() {
  const seed = useMemo(() => getSeedArray(ExercisesData), []);

  const [q, setQ] = useState("");
  const [includeArchived, setIncludeArchived] = useState(false);

  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [selectedId, setSelectedId] = useState(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState("create"); // create|edit
  const [modalInitial, setModalInitial] = useState(null);

  const currentUser = useMemo(() => readCurrentUser(), []);
  const canWrite = useMemo(() => can(currentUser, PERMS.EXERCISES_WRITE), [currentUser]);

  const refresh = useCallback(() => {
    ensureExercisesSeeded(seed);

    const res = listExercises({ q, includeArchived });
    setRows(res.items);
    setTotal(res.total);

    if (selectedId) {
      const exists = res.items.some((x) => x.id === selectedId);
      if (!exists && !includeArchived) {
        setDrawerOpen(false);
        setSelectedId(null);
      }
    }
  }, [seed, q, includeArchived, selectedId]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const selected = useMemo(
    () => rows.find((x) => x.id === selectedId) || null,
    [rows, selectedId]
  );

  const openDrawerFor = (ex) => {
    setSelectedId(ex.id);
    setDrawerOpen(true);
  };

  const closeDrawer = () => setDrawerOpen(false);

  const openCreate = () => {
    setModalMode("create");
    setModalInitial(null);
    setModalOpen(true);
  };

  const openEdit = () => {
    if (!selected) return;
    setModalMode("edit");
    setModalInitial(selected);
    setModalOpen(true);
  };

  const closeModal = () => setModalOpen(false);

  const onSave = (payload) => {
    const saved = upsertExercise(payload);
    setModalOpen(false);
    refresh();

    // save-dən sonra drawer auto-open
    if (saved?.id) {
      setSelectedId(saved.id);
      setDrawerOpen(true);
    }
  };

  const onArchive = () => {
    if (!selected) return;
    archiveExercise(selected.id);

    if (!includeArchived) {
      setDrawerOpen(false);
      setSelectedId(null);
    }
    refresh();
  };

  const onRestore = () => {
    if (!selected) return;
    restoreExercise(selected.id);
    refresh();
  };

  const onResetToSeed = () => {
    // Təhlükəsizlik xəbərdarlığı
    if (!window.confirm("Initialize Database Overwrite? Local exercise data will be wiped.")) return;
    resetExercises(seed);
    setDrawerOpen(false);
    setSelectedId(null);
    refresh();
  };

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500 transition-colors">
      
      {/* 1. HEADER */}
      <ExercisesHeader total={total} seedCount={seed.length} canWrite={canWrite} />

      {/* 2. TOOLBAR & GRID CONTAINER */}
      <div>
        <ExercisesToolbar
          q={q}
          onChangeQ={setQ}
          includeArchived={includeArchived}
          onToggleArchived={setIncludeArchived}
          canWrite={canWrite}
          onCreate={openCreate}
          onResetToSeed={onResetToSeed}
        />

        <ExercisesGrid rows={rows} onSelect={openDrawerFor} />
      </div>

      {/* 3. PORTAL COMPONENTS */}
      <ExerciseDrawer
        open={drawerOpen && Boolean(selected)}
        exercise={selected}
        onClose={closeDrawer}
        canWrite={canWrite}
        onArchive={onArchive}
        onRestore={onRestore}
        onEdit={openEdit}
      />

      <ExerciseEditModal
        open={modalOpen}
        mode={modalMode}
        initialValue={modalInitial}
        canWrite={canWrite}
        onClose={closeModal}
        onSave={onSave}
      />
      
    </div>
  );
}