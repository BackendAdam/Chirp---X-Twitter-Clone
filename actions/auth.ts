"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createServiceClient } from "@/lib/supabase/service";
import { prisma } from "@/lib/prisma";
import { loginSchema, registerSchema, completeProfileSchema } from "@/lib/validators";
import { RESERVED_USERNAMES } from "@/lib/constants";

interface ActionResult<T = undefined> {
  error?: string;
  data?: T;
}

export async function signUpWithEmail(formData: FormData): Promise<ActionResult<{ user: { id: string } }>> {
  const raw = {
    email: formData.get("email"),
    password: formData.get("password"),
    username: formData.get("username"),
    displayName: formData.get("displayName"),
  };

  const parsed = registerSchema.safeParse(raw);
  if (!parsed.success) {
    return { error: parsed.error.issues[0].message };
  }

  const { email, password, username, displayName } = parsed.data;

  // Check reserved usernames
  if (RESERVED_USERNAMES.includes(username.toLowerCase())) {
    return { error: "This username is reserved" };
  }

  // Check username availability
  const existingUser = await prisma.user.findFirst({
    where: { username: { equals: username, mode: "insensitive" } },
  });

  if (existingUser) {
    return { error: "Username is already taken" };
  }

  // Use admin API to create auth user with auto-confirmed email.
  // supabase.auth.signUp() requires email confirmation by default,
  // which blocks immediate sign-in.
  const serviceClient = createServiceClient();
  const { data: adminData, error: adminError } =
    await serviceClient.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
    });

  if (adminError || !adminData.user) {
    return { error: adminError?.message ?? "Failed to create account" };
  }

  // Create user profile row in Prisma
  try {
    await prisma.user.create({
      data: {
        id: adminData.user.id,
        email,
        username,
        displayName,
      },
    });
  } catch {
    // If user row creation fails, clean up the auth user
    await serviceClient.auth.admin.deleteUser(adminData.user.id);
    return { error: "Failed to create user profile" };
  }

  // Sign in via the regular client so the session cookie gets set
  const supabase = await createClient();
  const { error: signInError } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (signInError) {
    return { error: "Account created but sign-in failed. Please log in manually." };
  }

  redirect("/home");
}

export async function signInWithEmail(formData: FormData): Promise<ActionResult> {
  const raw = {
    email: formData.get("email"),
    password: formData.get("password"),
  };

  const parsed = loginSchema.safeParse(raw);
  if (!parsed.success) {
    return { error: parsed.error.issues[0].message };
  }

  const { email, password } = parsed.data;

  const supabase = await createClient();
  const { error: authError } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (authError) {
    return { error: authError.message };
  }

  redirect("/home");
}

export async function signInWithOAuth(
  provider: "google" | "github"
): Promise<ActionResult<{ url: string }>> {
  const supabase = await createClient();

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider,
    options: {
      redirectTo: `${process.env.NEXT_PUBLIC_APP_URL}/auth/callback`,
    },
  });

  if (error || !data.url) {
    return { error: error?.message ?? "Failed to initiate OAuth" };
  }

  return { data: { url: data.url } };
}

export async function signOut(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

export async function checkUsername(username: string): Promise<ActionResult<{ available: boolean }>> {
  if (!username || username.length < 3) {
    return { data: { available: false } };
  }

  if (RESERVED_USERNAMES.includes(username.toLowerCase())) {
    return { data: { available: false } };
  }

  const existingUser = await prisma.user.findFirst({
    where: { username: { equals: username, mode: "insensitive" } },
  });

  return { data: { available: !existingUser } };
}

export async function completeProfile(formData: FormData): Promise<ActionResult> {
  const raw = {
    username: formData.get("username"),
    displayName: formData.get("displayName"),
  };

  const parsed = completeProfileSchema.safeParse(raw);
  if (!parsed.success) {
    return { error: parsed.error.issues[0].message };
  }

  const { username, displayName } = parsed.data;

  // Check reserved usernames
  if (RESERVED_USERNAMES.includes(username.toLowerCase())) {
    return { error: "This username is reserved" };
  }

  // Check username availability
  const existingUser = await prisma.user.findFirst({
    where: { username: { equals: username, mode: "insensitive" } },
  });

  if (existingUser) {
    return { error: "Username is already taken" };
  }

  // Get current authenticated user
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();

  if (authError || !user) {
    return { error: "Not authenticated" };
  }

  try {
    await prisma.user.create({
      data: {
        id: user.id,
        email: user.email!,
        username,
        displayName,
      },
    });
  } catch {
    return { error: "Failed to create user profile" };
  }

  redirect("/home");
}
