import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getAccountProfile } from "@/app/actions/profile";
import { ProfileClient } from "@/components/profil/ProfileClient";

export default async function ProfilPage() {
  await cookies();

  if (!isSupabaseConfigured()) {
    redirect("/auth/login?error=configuration");
  }

  const account = await getAccountProfile();

  if (!account) {
    redirect("/auth/login");
  }

  const formattedCreatedAt = account.createdAt
    ? new Intl.DateTimeFormat("fr-FR", {
        day: "numeric",
        month: "long",
        year: "numeric",
        timeZone: "Africa/Porto-Novo",
      }).format(new Date(account.createdAt))
    : "Récemment";

  return <ProfileClient account={account} formattedCreatedAt={formattedCreatedAt} />;
}
