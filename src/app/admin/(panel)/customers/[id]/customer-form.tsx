"use client";

import { useActionState } from "react";
import type { Customer } from "@/db/schema";
import { saveCustomer, type SaveState } from "../actions";

const input = "mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm";

export function CustomerForm({ customer }: { customer: Customer }) {
  const [state, action, pending] = useActionState<SaveState, FormData>(saveCustomer, {});
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="id" value={customer.id} />
      <label className="block text-sm">
        <span className="text-gray-600">Tên</span>
        <input name="name" defaultValue={customer.name} required className={input} />
      </label>
      <label className="block text-sm">
        <span className="text-gray-600">Số điện thoại</span>
        <input name="phone" defaultValue={customer.phone ?? ""} inputMode="tel" className={input} />
      </label>
      <label className="block text-sm">
        <span className="text-gray-600">Email</span>
        <input name="email" type="email" defaultValue={customer.email ?? ""} className={input} />
      </label>
      <label className="block text-sm">
        <span className="text-gray-600">Ghi chú về khách</span>
        <textarea name="note" rows={4} defaultValue={customer.note} placeholder="VD: khách quen, thích xe 7 chỗ, công ty ABC…" className={input} />
      </label>
      <div className="flex items-center gap-3">
        <button disabled={pending} className="rounded-lg bg-forest-500 px-4 py-2 text-sm font-medium text-white disabled:opacity-60">
          {pending ? "Đang lưu…" : "Lưu"}
        </button>
        {state.ok && <span className="text-sm text-forest-600">Đã lưu</span>}
        {state.error && <span role="alert" className="text-sm text-red-700">{state.error}</span>}
      </div>
    </form>
  );
}
