import "server-only";

import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";
import type { UserProfile } from "@/types";

/**
 * Get the current authenticated user's full profile.
 * Returns null if not authenticated or if user has no profile row.
 * Use in server components and server actions only.
 */
export async function getCurrentUser(): Promise<UserProfile | null> {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();

  if (error || !user) {
    return null;
  }

  const profile = await prisma.user.findFirst({
    where: { id: user.id },
  });

  if (!profile) {
    return null;
  }

  return profile as UserProfile;
}
