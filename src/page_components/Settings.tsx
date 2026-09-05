// @ts-nocheck
// src/pages/Settings.tsx
import { useState, useCallback } from "react";
import { useAuth } from "@/shared/lib/context/AuthContext";
import { SecuritySettings } from "../features/settings/SecuritySettings";

interface StoredUser {
  name: string;
  email: string;
  pin?: string;
  role?: string;
  status?: string;
  [key: string]: unknown;
}

const USERS_KEY = "finance_app_users_list";
const CURRENT_KEY = "finance_app_current_user";

/** Persist a display-name change to both the users list and the current-user record. */
function persistUserName(email: string, newName: string): void {
  try {
    const list: StoredUser[] = JSON.parse(
      localStorage.getItem(USERS_KEY) ?? "[]",
    );
    const next = list.map((u) =>
      u.email?.toLowerCase() === email.toLowerCase()
        ? { ...u, name: newName }
        : u,
    );
    localStorage.setItem(USERS_KEY, JSON.stringify(next));

    const current = JSON.parse(localStorage.getItem(CURRENT_KEY) ?? "null");
    if (current && current.email?.toLowerCase() === email.toLowerCase()) {
      localStorage.setItem(
        CURRENT_KEY,
        JSON.stringify({ ...current, name: newName }),
      );
    }
  } catch (err) {
    console.error("[Settings] failed to persist name:", err);
  }
}

export function Settings() {
  const { currentUser, refreshUsers } = useAuth();
  const [name, setName] = useState(currentUser?.name ?? "");
  const [savedFlash, setSavedFlash] = useState(false);

  const commitName = useCallback(() => {
    const trimmed = name.trim();
    if (
      !currentUser?.email ||
      trimmed.length === 0 ||
      trimmed === currentUser.name
    )
      return;
    persistUserName(currentUser.email, trimmed);
    refreshUsers(); // keep store in sync
    setSavedFlash(true);
    setTimeout(() => setSavedFlash(false), 1500);
  }, [name, currentUser, refreshUsers]);

  return (
    <div dir="rtl" className="page settings space-y-6">
      <section className="card p-6">
        <h2 className="text-lg font-bold mb-4">الملف الشخصي</h2>

        <label className="flex flex-col gap-1 text-sm max-w-md">
          الاسم المعروض
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            onBlur={commitName}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                commitName();
              }
            }}
            className="input-field"
            placeholder="أدخل اسمك"
            aria-label="الاسم المعروض"
          />
          {savedFlash && (
            <span className="text-xs text-emerald-600">تم الحفظ ✓</span>
          )}
        </label>

        <label className="mt-4 flex flex-col gap-1 text-sm max-w-md">
          البريد الإلكتروني
          <input
            type="email"
            value={currentUser?.email ?? ""}
            disabled
            readOnly
            className="input-field opacity-70"
            aria-label="البريد الإلكتروني"
          />
        </label>
      </section>

      {/* Optional opt-in PIN Lock: mounted for authenticated users */}
      {currentUser && <SecuritySettings />}
    </div>
  );
}
