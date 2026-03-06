import { Feather } from "lucide-react";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-bg-primary">
      <div className="w-full max-w-[400px] px-4">
        <div className="flex justify-center mb-8">
          <Feather size={40} className="text-accent" />
        </div>
        {children}
      </div>
    </div>
  );
}
