"use client";

interface ErrorPageProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function MainErrorPage({ reset }: ErrorPageProps) {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] px-4">
      <h2 className="text-xl font-bold text-text-primary mb-2">
        Something went wrong
      </h2>
      <p className="text-text-secondary text-[15px] mb-6 text-center max-w-md">
        We couldn&apos;t load this page. Please try again.
      </p>
      <button
        onClick={reset}
        className="inline-flex items-center justify-center h-11 px-6 rounded-full bg-accent text-white font-bold text-[15px] hover:bg-accent-hover transition-colors cursor-pointer"
      >
        Retry
      </button>
    </div>
  );
}
