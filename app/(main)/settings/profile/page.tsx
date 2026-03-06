import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getProfile } from "@/actions/user";
import { prisma } from "@/lib/prisma";
import { SettingsProfileForm } from "@/components/settings/settings-profile-form";

export default async function SettingsProfilePage() {
  const supabase = await createClient();
  const {
    data: { user: authUser },
  } = await supabase.auth.getUser();

  if (!authUser) redirect("/login");

  const currentUser = await prisma.user.findUnique({
    where: { id: authUser.id },
    select: { username: true },
  });

  if (!currentUser) redirect("/login");

  const profile = await getProfile(currentUser.username);
  if (!profile) redirect("/settings");

  return <SettingsProfileForm profile={profile} />;
}
