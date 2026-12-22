import React, { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { ArchivesCatalog } from "@/components/archives/ArchivesCatalog";

export interface ArchiveSubject {
  id: string;
  title: string;
  university: string;
  year: string;
  type: string;
  code: string;
  price: string;
  duration: string;
  summary: string;
  sampleQuestion: string;
  file_url?: string;
}

export default async function ArchivesPage() {
  let archives: ArchiveSubject[] = [];

  if (isSupabaseConfigured()) {
    try {
      const supabase = await createClient();
      const { data, error } = await (supabase.from("archives") as any)
        .select("*")
        .order("created_at", { ascending: false });

      if (!error && data) {
        archives = data.map((item: any) => ({
          id: item.id,
          title: item.title,
          university: item.university,
          year: item.year,
          type: item.exam_type,
          code: item.code,
          price: item.price,
          duration: item.duration,
          summary: item.summary,
          sampleQuestion: item.sample_question,
          file_url: item.file_url,
        }));
      }
    } catch {
      // Fallback empty
    }
  }

  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl space-y-6">
          <div className="skeleton-shimmer h-28 rounded-2xl" />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="skeleton-shimmer h-64 rounded-[2rem]" />
            ))}
          </div>
        </div>
      }
    >
      <ArchivesCatalog initialArchives={archives} />
    </Suspense>
  );
}
