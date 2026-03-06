import Link from "next/link";
import { OAuthButtons } from "@/components/auth/oauth-buttons";
import { RegisterForm } from "@/components/auth/register-form";

export const metadata = {
  title: "Create account",
};

export default function RegisterPage() {
  return (
    <div>
      <h1 className="text-2xl font-bold text-text-primary mb-8 text-center">
        Create your account
      </h1>

      <OAuthButtons />

      <div className="flex items-center gap-3 my-5">
        <div className="flex-1 h-px bg-border-default" />
        <span className="text-text-secondary text-sm">or</span>
        <div className="flex-1 h-px bg-border-default" />
      </div>

      <RegisterForm />

      <p className="text-center mt-8 text-[15px] text-text-secondary">
        Already have an account?{" "}
        <Link href="/login" className="text-accent hover:underline">
          Log in
        </Link>
      </p>
    </div>
  );
}
