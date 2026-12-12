"use client";

import React, { useState } from "react";
import { Plus, Trash2, X } from "lucide-react";
import {
  CATEGORY_ICON_OPTIONS,
  CategoryConfig,
  CategoryIconId,
} from "../lib/types";
import { createId } from "../lib/storage";
import { CategoryIconById } from "./AreaIcon";

export interface CategoryCreatorModalProps {
  open: boolean;
  categories: CategoryConfig[];
  onClose: () => void;
  onAddCategory: (category: CategoryConfig) => void;
  onDeleteCategory: (categoryId: string) => void;
}

export function CategoryCreatorModal({
  open,
  categories,
  onClose,
  onAddCategory,
  onDeleteCategory,
}: CategoryCreatorModalProps) {
  const [name, setName] = useState("");
  const [selectedIcon, setSelectedIcon] = useState<CategoryIconId>("star");

  if (!open) return null;

  const customCategories = categories.filter((c) => !c.isDefault);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;

    const newCategory: CategoryConfig = {
      id: createId("cat"),
      label: trimmed,
      shortLabel: trimmed.slice(0, 14),
      icon: selectedIcon,
      isDefault: false,
    };

    onAddCategory(newCategory);
    setName("");
    setSelectedIcon("star");
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-xs p-0 sm:p-4 animate-fade-in"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-t-[28px] sm:rounded-[28px] bg-white dark:bg-[#1B1B1B] border border-[#EAEAEA] dark:border-[#2A2A2A] p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-2xl animate-slide-up space-y-5"
      >
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-lg font-semibold text-[#111111] dark:text-white">
            Nueva categoría
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="w-8 h-8 rounded-full bg-[#F5F5F5] dark:bg-[#262626] text-[#737373] hover:text-[#111111] dark:hover:text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-[#737373] dark:text-[#A3A3A3]">
              Nombre
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ej. Gimnasio, Finanzas, Compras..."
              maxLength={24}
              autoFocus
              className="w-full h-11 px-3.5 rounded-xl bg-[#F5F5F5] dark:bg-[#141414] border border-[#E5E5E5] dark:border-[#2A2A2A] text-sm font-medium text-[#111111] dark:text-white placeholder:text-[#8E8E93] outline-none focus:ring-2 focus:ring-[#F97316]"
            />
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-medium text-[#737373] dark:text-[#A3A3A3]">
              Icono
            </label>
            <div className="grid grid-cols-5 gap-2">
              {CATEGORY_ICON_OPTIONS.map((iconId) => {
                const active = selectedIcon === iconId;
                return (
                  <button
                    key={iconId}
                    type="button"
                    onClick={() => setSelectedIcon(iconId)}
                    aria-label={iconId}
                    className={`h-11 rounded-xl flex items-center justify-center cursor-pointer active:scale-95 transition-all ${
                      active
                        ? "bg-[#111111] text-white dark:bg-white dark:text-[#111111] ring-2 ring-[#F97316]"
                        : "bg-[#F5F5F5] dark:bg-[#141414] text-[#525252] dark:text-[#D4D4D4] hover:bg-[#EAEAEA] dark:hover:bg-[#242424]"
                    }`}
                  >
                    <CategoryIconById icon={iconId} className="w-5 h-5" />
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="submit"
            disabled={!name.trim()}
            className="w-full h-12 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 shadow-sm cursor-pointer active:scale-[0.98] transition-all disabled:opacity-40"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
            <span>Crear categoría</span>
          </button>
        </form>

        {customCategories.length > 0 ? (
          <div className="pt-3 border-t border-[#EAEAEA] dark:border-[#262626] space-y-2">
            <p className="text-xs font-medium text-[#737373] dark:text-[#A3A3A3]">
              Tus categorías personalizadas
            </p>
            <div className="space-y-1.5 max-h-36 overflow-y-auto">
              {customCategories.map((cat) => (
                <div
                  key={cat.id}
                  className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#FAFAFA] dark:bg-[#141414] border border-[#EAEAEA] dark:border-[#262626]"
                >
                  <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#111111] dark:text-white truncate">
                    <CategoryIconById icon={cat.icon} className="w-4 h-4 text-[#F97316]" />
                    <span className="truncate">{cat.label}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => onDeleteCategory(cat.id)}
                    aria-label={`Eliminar ${cat.label}`}
                    className="w-7 h-7 rounded-lg text-[#737373] hover:text-[#DC2626] hover:bg-[#FEF2F2] dark:hover:bg-[#2A1717] flex items-center justify-center cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
