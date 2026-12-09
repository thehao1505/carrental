"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { changeName, changePassword, type FormState } from "./actions";

const MIN = 10;
const field = "mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-forest-500 focus:outline-none focus:ring-2 focus:ring-forest-500/20";

function Message({ state }: { state: FormState }) {
  if (state.error) return <p role="alert" className="text-sm text-red-700">{state.error}</p>;
  if (state.ok) return <p role="status" className="text-sm text-forest-600">{state.ok}</p>;
  return null;
}

export function PasswordForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(changePassword, {});
  const [show, setShow] = useState(false);
  const [next, setNext] = useState("");
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.ok) {
      formRef.current?.reset();
      setNext("");
    }
  }, [state]);

  const type = show ? "text" : "password";
  return (
    <form ref={formRef} action={action} className="space-y-3">
      <label className="block text-sm">
        <span className="text-gray-600">Mật khẩu hiện tại</span>
        <input name="current" type={type} autoComplete="current-password" required className={field} />
      </label>
      <label className="block text-sm">
        <span className="text-gray-600">Mật khẩu mới</span>
        <input
          name="next"
          type={type}
          autoComplete="new-password"
          required
          minLength={MIN}
          value={next}
          onChange={(e) => setNext(e.target.value)}
          className={field}
        />
        <span className={`mt-1 block text-xs ${next && next.length < MIN ? "text-amber-700" : "text-gray-500"}`}>
          Ít nhất {MIN} ký tự{next ? ` (đang có ${next.length})` : ""}.
        </span>
      </label>
      <label className="block text-sm">
        <span className="text-gray-600">Nhập lại mật khẩu mới</span>
        <input name="confirm" type={type} autoComplete="new-password" required minLength={MIN} className={field} />
      </label>
      <button type="button" onClick={() => setShow((s) => !s)} className="flex items-center gap-1.5 text-sm text-gray-600 hover:text-gray-900">
        {show ? <EyeOff className="size-4" aria-hidden="true" /> : <Eye className="size-4" aria-hidden="true" />}
        {show ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
      </button>
      <div className="flex flex-wrap items-center gap-3 pt-1">
        <button disabled={pending} className="rounded-lg bg-forest-500 px-4 py-2 text-sm font-semibold text-lemon-500 disabled:opacity-60">
          {pending ? "Đang đổi…" : "Đổi mật khẩu"}
        </button>
        <Message state={state} />
      </div>
    </form>
  );
}

export function NameForm({ name }: { name: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(changeName, {});
  const [value, setValue] = useState(name);
  return (
    <form action={action} className="space-y-3">
      <label className="block text-sm">
        <span className="text-gray-600">Tên hiển thị (hiện trong nhật ký đơn)</span>
        <input name="name" value={value} onChange={(e) => setValue(e.target.value)} required maxLength={100} className={field} />
      </label>
      <div className="flex flex-wrap items-center gap-3">
        <button disabled={pending} className="rounded-lg bg-white px-4 py-2 text-sm font-medium ring-1 ring-black/10 disabled:opacity-60">
          {pending ? "Đang lưu…" : "Lưu tên"}
        </button>
        <Message state={state} />
      </div>
    </form>
  );
}
