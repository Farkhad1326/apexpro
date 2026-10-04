// src/admin/pages/AdminWorkouts.jsx
import React, { useCallback, useEffect, useMemo, useState } from "react";

import {
  ensureWorkoutsSeeded,
  listWorkouts,
  upsertWorkout,
  archiveWorkout,
  restoreWorkout,
  resetWorkouts,
} from "@/admin/features/workouts/services/workoutsService";

import { PERMS, can } from "@/app/guards/permissions";

// client seed dataset
import * as WorkoutsData from "@/client/features/workouts/data/workouts";

import WorkoutsHeader from "@/admin/features/workouts/components/WorkoutsHeader";
import WorkoutsToolbar from "@/admin/features/workouts/components/WorkoutsToolbar";
import WorkoutsGrid from "@/admin/features/workouts/components/WorkoutsGrid";
import WorkoutDrawer from "@/admin/features/workouts/components/WorkoutDrawer";
import WorkoutEditModal from "@/admin/features/workouts/components/WorkoutEditModal";

const CURRENT_KEY = "biofuel_currentUser";

function getSeedArray(mod) {
  const seed = mod?.workouts ?? mod?.default ?? mod?.WORKOUTS ?? mod?.data ?? [];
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

export default function AdminWorkouts() {
  const seed = useMemo(() => getSeedArray(WorkoutsData), []);

  const [q, setQ] = useState("");
  const [includeArchived, setIncludeArchived] = useState(false);

  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [selectedId, setSelectedId] = useState(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState("create"); // "create" | "edit"
  const [modalInitial, setModalInitial] = useState(null);

  const currentUser = useMemo(() => readCurrentUser(), []);
  const canWrite = useMemo(() => can(currentUser, PERMS.WORKOUTS_WRITE), [currentUser]);

  const refresh = useCallback(() => {
    // seed LS only if empty (service handles it)
    ensureWorkoutsSeeded(seed);

    const res = listWorkouts({ q, includeArchived });
    setRows(res.items);
    setTotal(res.total);

    // if selected disappears (e.g., archived while includeArchived=false), close drawer safely
    if (selectedId) {
      const exists = res.items.some((w) => w.id === selectedId);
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
    () => rows.find((w) => w.id === selectedId) || null,
    [rows, selectedId]
  );

  const openDrawerFor = (w) => {
    setSelectedId(w.id);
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

  const onSaveWorkout = (payload) => {
    upsertWorkout(payload);
    setModalOpen(false);
    refresh();
  };

  const onArchive = () => {
    if (!selected) return;
    archiveWorkout(selected.id);

    // if includeArchived is off, archived workout disappears => close drawer
    if (!includeArchived) {
      setDrawerOpen(false);
      setSelectedId(null);
    }
    refresh();
  };

  const onRestore = () => {
    if (!selected) return;
    restoreWorkout(selected.id);
    refresh();
  };

  const onResetToSeed = () => {
    if(!window.confirm("Initialize Database Overwrite? Local data will be wiped.")) return;
    resetWorkouts(seed);
    setDrawerOpen(false);
    setSelectedId(null);
    refresh();
  };

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500 transition-colors">
      
      {/* 1. HEADER */}
      <WorkoutsHeader total={total} seedCount={seed.length} canWrite={canWrite} />

      {/* 2. TOOLBAR & GRID CONTAINER */}
      <div>
        <WorkoutsToolbar
          q={q}
          onChangeQ={setQ}
          includeArchived={includeArchived}
          onToggleArchived={setIncludeArchived}
          canWrite={canWrite}
          onCreate={openCreate}
          onResetToSeed={onResetToSeed}
        />
        
        <WorkoutsGrid rows={rows} onSelect={openDrawerFor} />
      </div>

      {/* 3. PORTAL COMPONENTS */}
      <WorkoutDrawer
        open={drawerOpen && Boolean(selected)}
        workout={selected}
        onClose={closeDrawer}
        canWrite={canWrite}
        onArchive={onArchive}
        onRestore={onRestore}
        onEdit={openEdit}
      />

      <WorkoutEditModal
        open={modalOpen}
        mode={modalMode}
        initialValue={modalInitial}
        canWrite={canWrite}
        onClose={closeModal}
        onSave={onSaveWorkout}
      />
      
    </div>
  );
}