import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { DashboardClient } from "@/components/dashboard/DashboardClient";

export default async function DashboardPage() {
  await cookies();

  if (!isSupabaseConfigured()) {
    redirect("/auth/login?error=configuration");
  }

  const supabase = await createClient();
  const { data: claims, error: claimsError } = await supabase.auth.getClaims();
  const userId = claims?.claims?.sub;

  if (claimsError || typeof userId !== "string") {
    redirect("/auth/login");
  }

  const [profileResult, progressResult, activityResult] = await Promise.all([
    supabase
      .from("profiles")
      .select("display_name, university, program, study_level, subscription_tier")
      .eq("id", userId)
      .maybeSingle(),
    supabase
      .from("study_progress")
      .select("course_code, course_name, mastery_pct")
      .eq("user_id", userId)
      .order("updated_at", { ascending: false })
      .limit(5),
    supabase
      .from("student_activities")
      .select("id, activity_type, title, detail, score, created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(5),
  ]);

  const profile = profileResult.data ?? null;
  const progress = progressResult.data ?? [];
  const rawActivities = activityResult.data ?? [];
  const hasLoadError = Boolean(
    profileResult.error || progressResult.error || activityResult.error
  );

  const formatter = new Intl.DateTimeFormat("fr-FR", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Africa/Porto-Novo",
  });

  const activities = rawActivities.map((item) => ({
    id: item.id,
    activity_type: item.activity_type,
    title: item.title,
    detail: item.detail,
    score: item.score,
    formattedDate: formatter.format(new Date(item.created_at)),
  }));

  return (
    <DashboardClient
      profile={profile}
      progress={progress}
      activities={activities}
      hasLoadError={hasLoadError}
    />
  );
}
