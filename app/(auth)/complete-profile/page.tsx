import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";
import { CompleteProfileForm } from "@/components/auth/complete-profile-form";

export const metadata = {
  title: "Complete your profile",
};

export default async function CompleteProfilePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  // If user already has a profile row, they don't need this page
  const existingUser = await prisma.user.findFirst({
    where: { id: user.id },
  });

  if (existingUser) {
    redirect("/home");
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-text-primary mb-2 text-center">
        Complete your profile
      </h1>
      <p className="text-text-secondary text-center text-[15px] mb-8">
        Choose a username and display name
      </p>

      <CompleteProfileForm />
    </div>
  );
}
