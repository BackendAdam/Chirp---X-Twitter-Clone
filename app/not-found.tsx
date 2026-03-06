import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen px-4">
      <h1 className="text-3xl font-bold text-text-primary mb-2">
        This page doesn&apos;t exist
      </h1>
      <p className="text-text-secondary text-[15px] mb-6">
        Try searching for something else, or go back to the home page.
      </p>
      <Link
        href="/home"
        className="inline-flex items-center justify-center h-[52px] px-8 rounded-full bg-accent text-white font-bold text-[17px] hover:bg-accent-hover transition-colors"
      >
        Go to Home
      </Link>
    </div>
  );
}
