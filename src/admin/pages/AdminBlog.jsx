import React, { useCallback, useEffect, useMemo, useState } from "react";

import {
  ensureBlogPostsSeeded,
  listBlogPosts,
  upsertBlogPost,
  archiveBlogPost,
  restoreBlogPost,
  resetBlogPosts,
} from "@/admin/features/blog/services/blogService";

import { PERMS, can } from "@/app/guards/permissions";
import { blogData } from "@/client/pages/blog/data/blogPosts";

import BlogHeader from "@/admin/features/blog/components/BlogHeader";
import BlogToolbar from "@/admin/features/blog/components/BlogToolbar";
import BlogGrid from "@/admin/features/blog/components/BlogGrid";
import BlogDrawer from "@/admin/features/blog/components/BlogDrawer";
import BlogEditModal from "@/admin/features/blog/components/BlogEditModal";

const CURRENT_KEY = "biofuel_currentUser";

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

export default function AdminBlog() {
  const seed = useMemo(() => (Array.isArray(blogData) ? blogData : []), []);

  const [q, setQ] = useState("");
  const [includeArchived, setIncludeArchived] = useState(false);
  const [category, setCategory] = useState("");
  const [status, setStatus] = useState(""); // "" | draft | published

  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [selectedId, setSelectedId] = useState(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState("create"); // create|edit
  const [modalInitial, setModalInitial] = useState(null);

  const currentUser = useMemo(() => readCurrentUser(), []);
  const canWrite = useMemo(() => can(currentUser, PERMS.BLOG_WRITE), [currentUser]);

  const refresh = useCallback(() => {
    ensureBlogPostsSeeded(seed);

    const res = listBlogPosts({
      q,
      includeArchived,
      filters: { category, status },
    });

    setRows(res.items);
    setTotal(res.total);

    if (selectedId) {
      const exists = res.items.some((x) => x.id === selectedId);
      if (!exists && !includeArchived) {
        setDrawerOpen(false);
        setSelectedId(null);
      }
    }
  }, [seed, q, includeArchived, category, status, selectedId]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const selected = useMemo(
    () => rows.find((x) => x.id === selectedId) || null,
    [rows, selectedId]
  );

  const openDrawerFor = (post) => {
    setSelectedId(post.id);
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
    const saved = upsertBlogPost(payload);
    setModalOpen(false);
    refresh();

    if (saved?.id) {
      setSelectedId(saved.id);
      setDrawerOpen(true);
    }
  };

  const onArchive = () => {
    if (!selected) return;
    archiveBlogPost(selected.id);

    if (!includeArchived) {
      setDrawerOpen(false);
      setSelectedId(null);
    }
    refresh();
  };

  const onRestore = () => {
    if (!selected) return;
    restoreBlogPost(selected.id);
    refresh();
  };

  const onResetToSeed = () => {
    resetBlogPosts(seed);
    setDrawerOpen(false);
    setSelectedId(null);
    refresh();
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8">
      <BlogHeader total={total} seedCount={seed.length} canWrite={canWrite} />

      <div className="border border-zinc-200 bg-white text-zinc-900 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-50">
        <BlogToolbar
          q={q}
          onChangeQ={setQ}
          includeArchived={includeArchived}
          onToggleArchived={setIncludeArchived}
          category={category}
          onChangeCategory={setCategory}
          status={status}
          onChangeStatus={setStatus}
          canWrite={canWrite}
          onCreate={openCreate}
          onResetToSeed={onResetToSeed}
        />

        <BlogGrid rows={rows} onSelect={openDrawerFor} />
      </div>

      <BlogDrawer
        open={drawerOpen && Boolean(selected)}
        post={selected}
        onClose={closeDrawer}
        canWrite={canWrite}
        onEdit={openEdit}
        onArchive={onArchive}
        onRestore={onRestore}
      />

      <BlogEditModal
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