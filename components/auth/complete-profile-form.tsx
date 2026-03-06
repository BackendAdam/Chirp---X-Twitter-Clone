"use client";

import { useState, useEffect, useCallback } from "react";
import { completeProfile, checkUsername } from "@/actions/auth";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export function CompleteProfileForm() {
  const [username, setUsername] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const [usernameStatus, setUsernameStatus] = useState<
    "idle" | "checking" | "available" | "taken"
  >("idle");

  const checkAvailability = useCallback(async (value: string) => {
    if (value.length < 3 || !/^[a-zA-Z0-9_]+$/.test(value)) {
      setUsernameStatus("idle");
      return;
    }
    setUsernameStatus("checking");
    try {
      const result = await checkUsername(value);
      setUsernameStatus(result.data?.available ? "available" : "taken");
    } catch {
      setUsernameStatus("idle");
    }
  }, []);

  useEffect(() => {
    if (username.length < 3) return;
    const timer = setTimeout(() => checkAvailability(username), 400);
    return () => clearTimeout(timer);
  }, [username, checkAvailability]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const formData = new FormData();
    formData.set("username", username);
    formData.set("displayName", displayName);

    try {
      const result = await completeProfile(formData);
      if (result?.error) {
        setError(result.error);
        setLoading(false);
      }
    } catch {
      setLoading(false);
    }
  }

  const isValid = displayName && username.length >= 3;

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="relative">
        <Input
          label="Username"
          value={username}
          onChange={(e) => {
            const val = e.target.value.replace(/[^a-zA-Z0-9_]/g, "");
            setUsername(val);
            if (val.length < 3) setUsernameStatus("idle");
          }}
          required
          autoComplete="username"
        />
        {usernameStatus !== "idle" && (
          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm">
            {usernameStatus === "checking" && (
              <span className="text-text-secondary">...</span>
            )}
            {usernameStatus === "available" && (
              <span className="text-retweet">&#10003;</span>
            )}
            {usernameStatus === "taken" && (
              <span className="text-danger">&#10007;</span>
            )}
          </span>
        )}
      </div>

      <Input
        label="Display name"
        value={displayName}
        onChange={(e) => setDisplayName(e.target.value)}
        required
        autoComplete="name"
      />

      {error && (
        <p className="text-danger text-sm px-1">{error}</p>
      )}

      <Button
        type="submit"
        size="lg"
        loading={loading}
        disabled={!isValid || usernameStatus === "taken"}
        className="w-full mt-2"
      >
        Complete setup
      </Button>
    </form>
  );
}
