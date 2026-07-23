"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { useAppStore } from "@/stores/appStore";
import { TIER_LABELS } from "@/lib/subscription";

export default function SettingsPage() {
  const router = useRouter();
  const user = useAppStore((s) => s.getCurrentUser());
  const updateSettings = useAppStore((s) => s.updateSettings);
  const deleteAccount = useAppStore((s) => s.deleteAccount);
  const prices = useAppStore((s) => s.prices);

  if (!user) return null;

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <h1 className="font-display text-3xl font-bold">تنظیمات برنامه</h1>

      <section className="space-y-4 rounded-3xl bg-[var(--surface)] p-5">
        <h2 className="font-semibold">اعلان‌ها و صدا</h2>
        <label className="flex items-center justify-between gap-3 text-sm">
          <span>فعال بودن اعلان‌ها</span>
          <input
            type="checkbox"
            checked={user.settings.notificationsEnabled}
            onChange={(e) => updateSettings({ notificationsEnabled: e.target.checked })}
          />
        </label>
        <label className="block text-sm">
          <span className="mb-2 block text-[var(--muted)]">صدای سامانه</span>
          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={user.settings.volume}
            onChange={(e) => updateSettings({ volume: Number(e.target.value) })}
            className="w-full"
          />
        </label>
        <label className="block text-sm">
          <span className="mb-2 block text-[var(--muted)]">زبان</span>
          <select
            className="w-full rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-2"
            value={user.settings.language}
            onChange={(e) =>
              updateSettings({ language: e.target.value as "fa" | "en" })
            }
          >
            <option value="fa">فارسی</option>
            <option value="en">English</option>
          </select>
        </label>
      </section>

      <section className="space-y-3 rounded-3xl bg-[var(--surface)] p-5">
        <h2 className="font-semibold">اشتراک</h2>
        <p className="text-sm text-[var(--muted)]">
          نوع فعلی: <span className="text-[var(--foreground)]">{TIER_LABELS[user.subscriptionTier]}</span>
          {user.subscriptionExpiresAt && ` · انقضا: ${user.subscriptionExpiresAt}`}
        </p>
        <p className="text-xs text-[var(--muted)]">
          قیمت‌ها: نقره‌ای {prices.silver.toLocaleString("fa-IR")} تومان · طلایی{" "}
          {prices.gold.toLocaleString("fa-IR")} تومان
        </p>
        <Link href="/payment">
          <Button>ارتقا یا تغییر اشتراک</Button>
        </Link>
      </section>

      <section className="rounded-3xl border border-red-500/30 bg-[var(--surface)] p-5">
        <h2 className="font-semibold text-red-400">حذف حساب</h2>
        <p className="mt-1 text-sm text-[var(--muted)]">این عمل در فاز ماک قابل بازگشت با ریست داده است.</p>
        <Button
          variant="danger"
          className="mt-3"
          onClick={() => {
            if (confirm("آیا از حذف حساب مطمئن هستید؟")) {
              deleteAccount();
              router.replace("/login");
            }
          }}
        >
          حذف حساب کاربری
        </Button>
      </section>
    </div>
  );
}
