import React from "react";

export default function AppLoading() {
  return (
    <div className="mx-auto max-w-7xl space-y-8 pb-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-3">
          <div className="skeleton-shimmer h-3 w-32 rounded-full" />
          <div className="skeleton-shimmer h-9 w-64 rounded-xl" />
          <div className="skeleton-shimmer h-4 w-48 rounded-lg" />
        </div>
        <div className="skeleton-shimmer h-14 w-56 rounded-2xl" />
      </div>

      <div className="skeleton-shimmer h-56 w-full rounded-[2rem]" />

      <div className="grid gap-4 sm:grid-cols-3">
        {[1, 2, 3].map((i) => (
          <div key={i} className="skeleton-shimmer h-20 rounded-2xl" />
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="skeleton-shimmer h-72 rounded-[2rem]" />
        <div className="skeleton-shimmer h-72 rounded-[2rem]" />
      </div>
    </div>
  );
}
