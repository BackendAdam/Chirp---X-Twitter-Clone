"use client";

import { useState, useEffect, useCallback } from "react";
import { signUpWithEmail, checkUsername } from "@/actions/auth";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export function RegisterForm() {
  const [displayName, setDisplayName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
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
    formData.set("email", email);
    formData.set("password", password);
    formData.set("username", username);
    formData.set("displayName", displayName);

    try {
      const result = await signUpWithEmail(formData);
      if (result?.error) {
        setError(result.error);
        setLoading(false);
      }
    } catch {
      setLoading(false);
    }
  }

  const isValid =
    displayName && username.length >= 3 && email && password.length >= 8;

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <Input
        label="Display name"
        value={displayName}
        onChange={(e) => setDisplayName(e.target.value)}
        required
        autoComplete="name"
      />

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
        label="Email"
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        required
        autoComplete="email"
      />

      <div>
        <Input
          label="Password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          autoComplete="new-password"
        />
        <p className="mt-1 px-1 text-xs text-text-secondary">
          Must be at least 8 characters
        </p>
      </div>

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
        Create account
      </Button>
    </form>
  );
}
