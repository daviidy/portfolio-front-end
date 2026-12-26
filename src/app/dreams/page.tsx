"use client";

import { useState, useEffect, useRef } from "react";
import { Plus, Check, Clock, X, Upload, ChevronDown, ImageIcon, Pencil } from "lucide-react";
import seedDreams from "@/data/dreams.json";
import Image from "next/image";
import { PasswordGate } from "@/components/password-gate";

type Category = "travel" | "lifestyle" | "sports" | "finance" | "health" | "impact" | "family";

interface Dream {
  id: string;
  title: string;
  description: string;
  category: Category;
  deadline: string | null;
  image: string | null;
  extraImages?: string[];
  achieved: boolean;
}

const CATEGORY_COLORS: Record<Category, string> = {
  travel:    "bg-sky-100 text-sky-700 dark:bg-sky-900/30 dark:text-sky-400",
  lifestyle: "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400",
  sports:    "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400",
  finance:   "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400",
  health:    "bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-400",
  impact:    "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400",
  family:    "bg-pink-100 text-pink-700 dark:bg-pink-900/30 dark:text-pink-400",
};

const EMPTY_FORM = {
  title: "",
  description: "",
  category: "travel" as Category,
  deadline: "",
  image: "",
  achieved: false,
};

function formatDeadline(iso: string | null): string {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString("en-US", { month: "short", year: "numeric" });
}

const IS_DEV = process.env.NODE_ENV === "development";
const ACHIEVED_KEY = "dy_dreams_achieved_v1";

function loadAchievedMap(): Record<string, boolean> {
  try {
    return JSON.parse(localStorage.getItem(ACHIEVED_KEY) ?? "{}");
  } catch {
    return {};
  }
}

function saveAchievedMap(map: Record<string, boolean>) {
  localStorage.setItem(ACHIEVED_KEY, JSON.stringify(map));
}

function DreamsContent() {
  const [dreams, setDreams] = useState<Dream[]>(seedDreams as Dream[]);
  const [tab, setTab] = useState<"all" | "achieved" | "pending">("all");
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState<Partial<typeof EMPTY_FORM>>({});
  const [submitting, setSubmitting] = useState(false);
  const [categoryOpen, setCategoryOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // On mount, merge JSON dreams with locally-stored achieved statuses
  useEffect(() => {
    const achieved = loadAchievedMap();
    const base = seedDreams as Dream[];
    const merged = base.map((d) =>
      d.id in achieved ? { ...d, achieved: achieved[d.id] } : d
    );
    setDreams(merged);
  }, []);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setCategoryOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  async function toggleAchieved(id: string) {
    const dream = dreams.find((d) => d.id === id)!;
    const next = !dream.achieved;

    // Always persist achieved status in localStorage (works on live site too)
    const map = loadAchievedMap();
    map[id] = next;
    saveAchievedMap(map);

    setDreams((prev) => prev.map((d) => (d.id === id ? { ...d, achieved: next } : d)));

    // In dev mode, also write back to the JSON file
    if (IS_DEV) {
      await fetch("/api/dreams", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, achieved: next }),
      });
    }
  }

  function openEdit(dream: Dream) {
    setEditingId(dream.id);
    setForm({
      title: dream.title,
      description: dream.description,
      category: dream.category,
      deadline: dream.deadline ?? "",
      image: dream.image ?? "",
      achieved: dream.achieved,
    });
    setShowModal(true);
  }

  function closeModal() {
    setShowModal(false);
    setEditingId(null);
    setForm(EMPTY_FORM);
    setErrors({});
  }

  async function deleteDream(id: string) {
    setDreams((prev) => prev.filter((d) => d.id !== id));
    if (IS_DEV) {
      await fetch("/api/dreams", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
    }
  }

  function validate() {
    const e: Partial<typeof EMPTY_FORM> = {};
    if (!form.title.trim()) e.title = "Title is required";
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function submitDream() {
    if (!validate()) return;
    setSubmitting(true);

    const payload: Dream = {
      id: editingId ?? Date.now().toString(),
      title: form.title.trim(),
      description: form.description.trim(),
      category: form.category,
      deadline: form.deadline || null,
      image: form.image.trim() || null,
      achieved: form.achieved,
    };

    const res = await fetch("/api/dreams", {
      method: editingId ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (res.ok) {
      if (editingId) {
        setDreams((prev) => prev.map((d) => (d.id === editingId ? { ...d, ...payload } : d)));
        // Keep achieved localStorage in sync
        const map = loadAchievedMap();
        map[editingId] = payload.achieved;
        saveAchievedMap(map);
      } else {
        setDreams((prev) => [...prev, payload]);
      }
      closeModal();
    }
    setSubmitting(false);
  }

  const filtered = dreams.filter((d) => {
    if (tab === "achieved") return d.achieved;
    if (tab === "pending") return !d.achieved;
    return true;
  });

  const achievedCount = dreams.filter((d) => d.achieved).length;
  const pendingCount = dreams.filter((d) => !d.achieved).length;

  return (
    <main className="flex flex-col min-h-[70vh] space-y-8">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-mono tracking-widest text-muted-foreground uppercase">Personal</p>
          <h1 className="text-3xl font-bold tracking-tight">My Dreams</h1>
          <p className="text-sm text-muted-foreground">
            {achievedCount} achieved · {pendingCount} in progress
          </p>
        </div>
        {IS_DEV && (
          <button
            onClick={() => { setEditingId(null); setShowModal(true); }}
            className="flex items-center gap-2 bg-teal-600 hover:bg-teal-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors shrink-0"
          >
            <Plus className="size-4" />
            Add dream
          </button>
        )}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 border-b border-border">
        {(["all", "pending", "achieved"] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-4 py-2 text-sm font-medium transition-colors border-b-2 -mb-px ${
              tab === t
                ? "border-teal-600 text-teal-600"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            {t === "all"
              ? `All ${dreams.length}`
              : t === "pending"
              ? `In Progress ${pendingCount}`
              : `Achieved ${achievedCount}`}
          </button>
        ))}
      </div>

      {/* Grid */}
      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <p className="text-muted-foreground text-sm">No dreams here yet.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {filtered.map((dream) => (
            <DreamCard
              key={dream.id}
              dream={dream}
              onToggle={() => toggleAchieved(dream.id)}
              onEdit={() => openEdit(dream)}
              onDelete={() => deleteDream(dream.id)}
            />
          ))}
        </div>
      )}

      {/* Add Dream Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="w-full max-w-md bg-background border border-border rounded-xl shadow-2xl flex flex-col max-h-[90vh]">
            <div className="flex items-center justify-between px-6 py-4 border-b border-border shrink-0">
              <h2 className="font-semibold text-base">{editingId ? "Edit dream" : "Add a new dream"}</h2>
              <button
                onClick={closeModal}
                className="text-muted-foreground hover:text-foreground transition-colors"
              >
                <X className="size-5" />
              </button>
            </div>

            <div className="overflow-y-auto px-6 py-5 flex flex-col gap-4">
              {/* Title */}
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-medium">
                  Title <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="I am driving a Lamborghini Urus..."
                  className={`w-full border rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-teal-500 ${
                    errors.title ? "border-rose-500" : "border-border"
                  }`}
                />
                {errors.title && <p className="text-xs text-rose-500">{errors.title}</p>}
              </div>

              {/* Description */}
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-medium">Description</label>
                <textarea
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Add some details about this dream..."
                  rows={3}
                  className="w-full border border-border rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-teal-500 resize-none"
                />
              </div>

              {/* Category */}
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-medium">Category</label>
                <div className="relative" ref={dropdownRef}>
                  <button
                    type="button"
                    onClick={() => setCategoryOpen(!categoryOpen)}
                    className="w-full flex items-center justify-between border border-border rounded-lg px-3 py-2 text-sm bg-background"
                  >
                    <span className="capitalize">{form.category}</span>
                    <ChevronDown className="size-4 text-muted-foreground" />
                  </button>
                  {categoryOpen && (
                    <div className="absolute top-full left-0 right-0 z-10 mt-1 bg-background border border-border rounded-lg shadow-lg overflow-hidden">
                      {(Object.keys(CATEGORY_COLORS) as Category[]).map((cat) => (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => { setForm({ ...form, category: cat }); setCategoryOpen(false); }}
                          className={`w-full text-left px-3 py-2 text-sm capitalize hover:bg-muted transition-colors ${
                            form.category === cat ? "bg-muted" : ""
                          }`}
                        >
                          {cat}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Image URL */}
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-medium flex items-center gap-1.5">
                  <Upload className="size-3.5" />
                  Image URL{" "}
                  <span className="text-muted-foreground text-xs font-normal">(optional)</span>
                </label>
                <input
                  type="url"
                  value={form.image}
                  onChange={(e) => setForm({ ...form, image: e.target.value })}
                  placeholder="https://..."
                  className="w-full border border-border rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              {/* Deadline */}
              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-medium flex items-center gap-1.5">
                  <Clock className="size-3.5" />
                  Deadline{" "}
                  <span className="text-muted-foreground text-xs font-normal">(optional)</span>
                </label>
                <input
                  type="date"
                  value={form.deadline}
                  onChange={(e) => setForm({ ...form, deadline: e.target.value })}
                  className="w-full border border-border rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              {/* Achieved toggle */}
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium">Mark as achieved</label>
                <button
                  type="button"
                  onClick={() => setForm({ ...form, achieved: !form.achieved })}
                  className={`relative w-10 h-5 rounded-full transition-colors ${
                    form.achieved ? "bg-teal-600" : "bg-muted-foreground/30"
                  }`}
                >
                  <span
                    className={`absolute top-0.5 left-0.5 size-4 rounded-full bg-white shadow transition-transform ${
                      form.achieved ? "translate-x-5" : "translate-x-0"
                    }`}
                  />
                </button>
              </div>
            </div>

            <div className="flex gap-3 px-6 py-4 border-t border-border shrink-0">
              <button
                onClick={closeModal}
                className="flex-1 border border-border rounded-lg py-2 text-sm font-medium hover:bg-muted transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={submitDream}
                disabled={submitting}
                className="flex-1 bg-teal-600 hover:bg-teal-700 disabled:opacity-60 text-white rounded-lg py-2 text-sm font-medium transition-colors"
              >
                {submitting ? "Saving..." : editingId ? "Save changes" : "Add dream"}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

export default function DreamsPage() {
  return (
    <PasswordGate>
      <DreamsContent />
    </PasswordGate>
  );
}

function DreamCard({
  dream,
  onToggle,
  onEdit,
  onDelete,
}: {
  dream: Dream;
  onToggle: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const images = [dream.image, ...(dream.extraImages ?? [])].filter(
    (src): src is string => Boolean(src)
  );

  return (
    <div
      className={`group relative flex flex-col gap-3 border rounded-xl p-5 transition-all ${
        dream.achieved
          ? "border-teal-200 bg-teal-50/50 dark:border-teal-900/40 dark:bg-teal-950/20"
          : "border-border bg-background hover:border-foreground/20"
      }`}
    >
      {IS_DEV && (
        <div className="absolute top-3 right-3 z-10 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-all">
          <button
            onClick={onEdit}
            className="text-muted-foreground hover:text-foreground transition-colors p-1 rounded hover:bg-muted"
            title="Edit"
          >
            <Pencil className="size-3" />
          </button>
          <button
            onClick={onDelete}
            className="text-muted-foreground hover:text-rose-500 transition-colors p-1 rounded hover:bg-muted"
            title="Remove"
          >
            <X className="size-3" />
          </button>
        </div>
      )}

      {/* Image block — always present */}
      <div className="relative w-full h-40 rounded-lg overflow-hidden bg-muted/50 border border-border/50">
        {images.length > 0 ? (
          <div className="absolute inset-0 flex gap-1">
            {images.map((src) => (
              <div key={src} className="relative flex-1">
                <Image src={src} alt={dream.title} fill className="object-cover" unoptimized />
              </div>
            ))}
          </div>
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2">
            <ImageIcon className="size-8 text-muted-foreground/30" />
            <span className="text-[10px] font-mono text-muted-foreground/40 uppercase tracking-widest">
              No image
            </span>
          </div>
        )}
        {dream.achieved && (
          <div className="absolute inset-0 bg-teal-600/20 flex items-center justify-center">
            <div className="bg-teal-600 rounded-full p-2">
              <Check className="size-5 text-white" strokeWidth={3} />
            </div>
          </div>
        )}
      </div>

      <div className="flex items-start gap-3">
        <button
          onClick={onToggle}
          title={dream.achieved ? "Mark as pending" : "Mark as achieved"}
          className={`shrink-0 mt-0.5 size-5 rounded-full border-2 flex items-center justify-center transition-all ${
            dream.achieved
              ? "bg-teal-600 border-teal-600"
              : "border-muted-foreground/40 hover:border-teal-500"
          }`}
        >
          {dream.achieved && <Check className="size-3 text-white" strokeWidth={3} />}
        </button>

        <div className="flex flex-col gap-1 flex-1 min-w-0">
          <p
            className={`text-sm font-medium leading-snug ${
              dream.achieved ? "line-through text-muted-foreground" : ""
            }`}
          >
            {dream.title}
          </p>
          {dream.description && (
            <p className="text-xs text-muted-foreground leading-relaxed line-clamp-2">
              {dream.description}
            </p>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2 flex-wrap pl-8">
        <span
          className={`text-[10px] font-mono px-2 py-0.5 rounded-full capitalize ${
            CATEGORY_COLORS[dream.category]
          }`}
        >
          {dream.category}
        </span>
        {dream.deadline && (
          <span className="text-[10px] font-mono text-muted-foreground flex items-center gap-1">
            <Clock className="size-2.5" />
            {formatDeadline(dream.deadline)}
          </span>
        )}
        {dream.achieved && (
          <span className="text-[10px] font-mono text-teal-600 dark:text-teal-400 flex items-center gap-1 ml-auto">
            <Check className="size-2.5" strokeWidth={3} />
            Achieved
          </span>
        )}
      </div>
    </div>
  );
}
