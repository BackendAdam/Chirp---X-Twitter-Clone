"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { changePassword } from "@/actions/account";

interface SettingsAccountFormProps {
  email: string;
}

export function SettingsAccountForm({ email }: SettingsAccountFormProps) {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleChangePassword = async () => {
    setError(null);
    setSuccess(false);

    if (!currentPassword) {
      setError("Please enter your current password");
      return;
    }
    if (newPassword.length < 6) {
      setError("New password must be at least 6 characters");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }

    setSaving(true);
    const result = await changePassword(currentPassword, newPassword);

    if (result.error) {
      setError(result.error);
      setSaving(false);
      return;
    }

    setSaving(false);
    setSuccess(true);
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setTimeout(() => setSuccess(false), 3000);
  };

  return (
    <div>
      {/* Email Section */}
      <div className="px-4 py-4 border-b border-border-default">
        <h2 className="text-lg font-bold text-text-primary mb-4">Account</h2>
        <div className="relative group">
          <label className="absolute -top-2.5 left-3 px-1 text-xs text-text-secondary bg-bg-primary">
            Email
          </label>
          <input
            type="email"
            value={email}
            readOnly
            className="w-full rounded-md border border-border-default bg-bg-secondary px-3 py-3 text-[15px] text-text-secondary outline-none cursor-not-allowed"
          />
        </div>
      </div>

      {/* Change Password Section */}
      <div className="px-4 py-4 border-b border-border-default">
        <h3 className="text-[15px] font-bold text-text-primary mb-4">
          Change password
        </h3>

        {error && <p className="text-sm text-danger mb-4">{error}</p>}
        {success && (
          <p className="text-sm text-retweet mb-4">Password changed successfully</p>
        )}

        <div className="space-y-4">
          <div className="relative group">
            <label className="absolute -top-2.5 left-3 px-1 text-xs text-accent bg-bg-primary">
              Current password
            </label>
            <input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full rounded-md border border-border-default bg-transparent px-3 py-3 text-[15px] text-text-primary outline-none focus:border-accent transition-colors"
            />
          </div>

          <div className="relative group">
            <label className="absolute -top-2.5 left-3 px-1 text-xs text-accent bg-bg-primary">
              New password
            </label>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full rounded-md border border-border-default bg-transparent px-3 py-3 text-[15px] text-text-primary outline-none focus:border-accent transition-colors"
            />
          </div>

          <div className="relative group">
            <label className="absolute -top-2.5 left-3 px-1 text-xs text-accent bg-bg-primary">
              Confirm new password
            </label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full rounded-md border border-border-default bg-transparent px-3 py-3 text-[15px] text-text-primary outline-none focus:border-accent transition-colors"
            />
          </div>

          <Button
            size="sm"
            onClick={handleChangePassword}
            loading={saving}
            disabled={!currentPassword || !newPassword || !confirmPassword}
            className="bg-text-primary text-bg-primary hover:bg-text-primary/90"
          >
            Update password
          </Button>
        </div>
      </div>

      {/* Danger Zone */}
      <div className="px-4 py-4">
        <h3 className="text-[15px] font-bold text-danger mb-2">Danger zone</h3>
        <p className="text-[13px] text-text-secondary mb-4">
          Once you delete your account, there is no going back. Please be certain.
        </p>
        <button
          disabled
          className="px-4 py-2 text-sm font-bold rounded-full border border-danger text-danger opacity-50 cursor-not-allowed"
        >
          Delete account
        </button>
      </div>
    </div>
  );
}
