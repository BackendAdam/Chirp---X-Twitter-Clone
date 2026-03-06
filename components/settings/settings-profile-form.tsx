"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Camera, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar } from "@/components/ui/avatar";
import { CharCounter } from "@/components/ui/char-counter";
import { updateProfile } from "@/actions/user";
import type { ProfileResponse } from "@/actions/user";

interface SettingsProfileFormProps {
  profile: ProfileResponse;
}

export function SettingsProfileForm({ profile }: SettingsProfileFormProps) {
  const router = useRouter();
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [bio, setBio] = useState(profile.bio ?? "");
  const [location, setLocation] = useState(profile.location ?? "");
  const [website, setWebsite] = useState(profile.website ?? "");
  const [birthDate, setBirthDate] = useState(
    profile.birthDate ? new Date(profile.birthDate).toISOString().split("T")[0] : ""
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [headerPreview, setHeaderPreview] = useState<string | null>(null);
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const headerInputRef = useRef<HTMLInputElement>(null);
  const avatarFileRef = useRef<File | null>(null);
  const headerFileRef = useRef<File | null>(null);

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    avatarFileRef.current = file;
    setAvatarPreview(URL.createObjectURL(file));
  };

  const handleHeaderChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    headerFileRef.current = file;
    setHeaderPreview(URL.createObjectURL(file));
  };

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    setSuccess(false);

    const formData = new FormData();
    formData.append("displayName", displayName);
    formData.append("bio", bio);
    formData.append("location", location);
    formData.append("website", website);
    if (birthDate) formData.append("birthDate", birthDate);

    if (avatarFileRef.current) {
      formData.append("avatar", avatarFileRef.current);
    }
    if (headerFileRef.current) {
      formData.append("header", headerFileRef.current);
    }

    const result = await updateProfile(formData);

    if (result.error) {
      setError(result.error);
      setSaving(false);
      return;
    }

    setSaving(false);
    setSuccess(true);
    router.refresh();
    setTimeout(() => setSuccess(false), 3000);
  };

  return (
    <div>
      {/* Save bar */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-border-default">
        <h2 className="text-lg font-bold text-text-primary">Profile</h2>
        <Button
          size="sm"
          onClick={handleSave}
          loading={saving}
          className="bg-text-primary text-bg-primary hover:bg-text-primary/90"
        >
          Save
        </Button>
      </div>

      {/* Header Image */}
      <div className="relative w-full" style={{ aspectRatio: "3/1" }}>
        {headerPreview || profile.headerUrl ? (
          <Image
            src={headerPreview ?? profile.headerUrl!}
            alt="Header"
            fill
            className="object-cover"
          />
        ) : (
          <div className="w-full h-full bg-bg-secondary" />
        )}
        <div className="absolute inset-0 flex items-center justify-center gap-4 bg-black/30">
          <button
            onClick={() => headerInputRef.current?.click()}
            className="flex items-center justify-center w-11 h-11 rounded-full bg-black/60 hover:bg-black/70 transition-colors cursor-pointer"
          >
            <Camera size={22} className="text-white" />
          </button>
          {(headerPreview || profile.headerUrl) && (
            <button
              onClick={() => {
                setHeaderPreview(null);
                headerFileRef.current = null;
              }}
              className="flex items-center justify-center w-11 h-11 rounded-full bg-black/60 hover:bg-black/70 transition-colors cursor-pointer"
            >
              <X size={22} className="text-white" />
            </button>
          )}
        </div>
        <input
          ref={headerInputRef}
          type="file"
          accept="image/*"
          onChange={handleHeaderChange}
          className="hidden"
        />
      </div>

      {/* Avatar */}
      <div className="relative px-4 -mt-[44px] mb-4">
        <div className="relative w-[88px] h-[88px]">
          <Avatar
            src={avatarPreview ?? profile.avatarUrl}
            alt={profile.displayName}
            size="xl"
            className="border-4 border-bg-primary w-[88px] h-[88px]"
          />
          <button
            onClick={() => avatarInputRef.current?.click()}
            className="absolute inset-0 flex items-center justify-center rounded-full bg-black/30 hover:bg-black/40 transition-colors cursor-pointer"
          >
            <Camera size={22} className="text-white" />
          </button>
        </div>
        <input
          ref={avatarInputRef}
          type="file"
          accept="image/*"
          onChange={handleAvatarChange}
          className="hidden"
        />
      </div>

      {/* Form Fields */}
      <div className="px-4 pb-6 space-y-6">
        {error && <p className="text-sm text-danger">{error}</p>}
        {success && <p className="text-sm text-retweet">Profile updated successfully</p>}

        {/* Display Name */}
        <div className="relative group">
          <label className="absolute -top-2.5 left-3 px-1 text-xs text-accent bg-bg-primary">
            Name
          </label>
          <input
            type="text"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value.slice(0, 50))}
            maxLength={50}
            className="w-full rounded-md border border-border-default bg-transparent px-3 py-3 text-[15px] text-text-primary outline-none focus:border-accent transition-colors"
          />
          <div className="flex justify-end mt-1">
            <span className="text-xs text-text-secondary">
              {displayName.length}/50
            </span>
          </div>
        </div>

        {/* Bio */}
        <div className="relative group">
          <label className="absolute -top-2.5 left-3 px-1 text-xs text-accent bg-bg-primary">
            Bio
          </label>
          <textarea
            value={bio}
            onChange={(e) => setBio(e.target.value.slice(0, 160))}
            maxLength={160}
            rows={3}
            className="w-full rounded-md border border-border-default bg-transparent px-3 py-3 text-[15px] text-text-primary outline-none focus:border-accent transition-colors resize-none"
          />
          <div className="flex justify-end mt-1">
            <CharCounter current={bio.length} max={160} />
          </div>
        </div>

        {/* Location */}
        <div className="relative group">
          <label className="absolute -top-2.5 left-3 px-1 text-xs text-accent bg-bg-primary">
            Location
          </label>
          <input
            type="text"
            value={location}
            onChange={(e) => setLocation(e.target.value.slice(0, 30))}
            maxLength={30}
            className="w-full rounded-md border border-border-default bg-transparent px-3 py-3 text-[15px] text-text-primary outline-none focus:border-accent transition-colors"
          />
        </div>

        {/* Website */}
        <div className="relative group">
          <label className="absolute -top-2.5 left-3 px-1 text-xs text-accent bg-bg-primary">
            Website
          </label>
          <input
            type="text"
            value={website}
            onChange={(e) => setWebsite(e.target.value.slice(0, 100))}
            maxLength={100}
            placeholder="https://"
            className="w-full rounded-md border border-border-default bg-transparent px-3 py-3 text-[15px] text-text-primary placeholder:text-text-secondary outline-none focus:border-accent transition-colors"
          />
        </div>

        {/* Birth Date */}
        <div className="relative group">
          <label className="absolute -top-2.5 left-3 px-1 text-xs text-accent bg-bg-primary">
            Birth date
          </label>
          <input
            type="date"
            value={birthDate}
            onChange={(e) => setBirthDate(e.target.value)}
            className="w-full rounded-md border border-border-default bg-transparent px-3 py-3 text-[15px] text-text-primary outline-none focus:border-accent transition-colors"
          />
        </div>
      </div>
    </div>
  );
}
