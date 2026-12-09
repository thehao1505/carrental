"use client";

import { useActionState, useState } from "react";
import { login, type LoginState } from "./actions";

export function LoginForm() {
  const [state, action, pending] = useActionState<LoginState, FormData>(login, {});
  // Controlled, so React's reset of the form after a failed attempt keeps it.
  const [email, setEmail] = useState("");
  return (
    <form action={action} className="space-y-4">
      <label className="block">
        <span className="text-sm font-medium text-gray-700">Email</span>
        <input
          name="email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="username"
          required
          className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2.5 focus:border-forest-500 focus:outline-none focus:ring-2 focus:ring-forest-500/20"
        />
      </label>
      <label className="block">
        <span className="text-sm font-medium text-gray-700">Mật khẩu</span>
        <input
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2.5 focus:border-forest-500 focus:outline-none focus:ring-2 focus:ring-forest-500/20"
        />
      </label>
      {state.error && (
        <p role="alert" className="text-sm text-red-700">
          {state.error}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-lg bg-forest-500 px-4 py-2.5 font-semibold text-lemon-500 hover:bg-forest-600 disabled:opacity-60"
      >
        {pending ? "Đang đăng nhập…" : "Đăng nhập"}
      </button>
    </form>
  );
}
