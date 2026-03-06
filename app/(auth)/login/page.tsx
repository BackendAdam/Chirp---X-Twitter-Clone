import Link from "next/link";
import { OAuthButtons } from "@/components/auth/oauth-buttons";
import { LoginForm } from "@/components/auth/login-form";

export const metadata = {
  title: "Log in",
};

export default function LoginPage() {
  return (
    <div>
      <h1 className="text-2xl font-bold text-text-primary mb-8 text-center">
        Sign in to Twitter Clone
      </h1>

      <OAuthButtons />

      <div className="flex items-center gap-3 my-5">
        <div className="flex-1 h-px bg-border-default" />
        <span className="text-text-secondary text-sm">or</span>
        <div className="flex-1 h-px bg-border-default" />
      </div>

      <LoginForm />

      <p className="text-center mt-8 text-[15px] text-text-secondary">
        Don&apos;t have an account?{" "}
        <Link href="/register" className="text-accent hover:underline">
          Sign up
        </Link>
      </p>
    </div>
  );
}
