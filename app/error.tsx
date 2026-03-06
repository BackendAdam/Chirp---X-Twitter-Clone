"use client";

interface ErrorPageProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function ErrorPage({ reset }: ErrorPageProps) {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen px-4">
      <h1 className="text-3xl font-bold text-text-primary mb-2">
        Something went wrong
      </h1>
      <p className="text-text-secondary text-[15px] mb-6 text-center max-w-md">
        An unexpected error occurred. Please try again.
      </p>
      <button
        onClick={reset}
        className="inline-flex items-center justify-center h-[52px] px-8 rounded-full bg-accent text-white font-bold text-[17px] hover:bg-accent-hover transition-colors cursor-pointer"
      >
        Try again
      </button>
    </div>
  );
}
