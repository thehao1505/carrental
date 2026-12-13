import { LoaderCircle } from "lucide-react";

/** Shown in the admin main area while a panel page's server data loads. */
export function AdminLoading({ title, message = "Đang tải…" }: { title?: string; message?: string }) {
  return (
    <div className="space-y-5" aria-busy="true">
      {title ? (
        <h1 className="text-2xl font-bold">{title}</h1>
      ) : (
        <div className="h-8 w-48 animate-pulse rounded-lg bg-gray-200" />
      )}
      <div className="rounded-xl bg-white p-8 ring-1 ring-black/5">
        <p className="flex items-center justify-center gap-2 text-gray-500" role="status">
          <LoaderCircle className="size-5 animate-spin text-forest-500" aria-hidden="true" />
          {message}
        </p>
        <div className="mt-6 space-y-3" aria-hidden="true">
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className="h-10 animate-pulse rounded-lg bg-gray-100" />
          ))}
        </div>
      </div>
    </div>
  );
}
