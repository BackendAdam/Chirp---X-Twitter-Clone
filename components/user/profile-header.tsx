"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { MapPin, Link as LinkIcon, Calendar, MoreHorizontal } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { FollowButton } from "./follow-button";
import { EditProfileModal } from "./edit-profile-modal";
import { formatCount } from "@/lib/utils";
import type { ProfileResponse } from "@/actions/user";

interface ProfileHeaderProps {
  profile: ProfileResponse;
}

function formatJoinDate(date: Date): string {
  const months = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December",
  ];
  return `Joined ${months[date.getMonth()]} ${date.getFullYear()}`;
}

function formatWebsite(url: string): string {
  try {
    const u = new URL(url);
    return u.hostname + (u.pathname !== "/" ? u.pathname : "");
  } catch {
    return url;
  }
}

export function ProfileHeader({ profile }: ProfileHeaderProps) {
  const [showEditModal, setShowEditModal] = useState(false);

  return (
    <div>
      {/* Header Image */}
      <div className="relative w-full" style={{ aspectRatio: "3/1" }}>
        {profile.headerUrl ? (
          <Image
            src={profile.headerUrl}
            alt="Header"
            fill
            className="object-cover"
            priority
          />
        ) : (
          <div className="w-full h-full bg-bg-secondary" />
        )}
      </div>

      {/* Avatar + Action Buttons Row */}
      <div className="relative px-4">
        {/* Avatar — overlapping header */}
        <div className="absolute -top-[34px] tablet:-top-[68px]">
          <Avatar
            src={profile.avatarUrl}
            alt={`${profile.displayName}'s avatar`}
            size="2xl"
            className="border-4 border-bg-primary h-[68px] w-[68px] tablet:h-[134px] tablet:w-[134px]"
          />
        </div>

        {/* Action buttons — right-aligned */}
        <div className="flex justify-end gap-2 pt-3 pb-3 min-h-[36px] tablet:min-h-[68px]">
          {profile.isOwnProfile ? (
            <Button
              variant="secondary"
              size="default"
              onClick={() => setShowEditModal(true)}
              className="border-border-default text-text-primary hover:bg-bg-hover"
            >
              Edit profile
            </Button>
          ) : (
            <>
              <button aria-label="More options" className="flex items-center justify-center w-11 h-11 rounded-full border border-border-default hover:bg-bg-hover transition-colors cursor-pointer">
                <MoreHorizontal size={18} className="text-text-primary" />
              </button>
              <FollowButton
                userId={profile.id}
                initialIsFollowing={profile.isFollowing}
              />
            </>
          )}
        </div>
      </div>

      {/* Profile Info */}
      <div className="px-4 pb-4">
        {/* Display Name + Username */}
        <div className="mb-3">
          <div className="flex items-center gap-1">
            <h2 className="text-xl font-bold text-text-primary">
              {profile.displayName}
            </h2>
            {profile.isVerified && (
              <svg viewBox="0 0 22 22" className="w-5 h-5 text-accent fill-current">
                <path d="M20.396 11c-.018-.646-.215-1.275-.57-1.816-.354-.54-.852-.972-1.438-1.246.223-.607.27-1.264.14-1.897-.131-.634-.437-1.218-.882-1.687-.47-.445-1.053-.75-1.687-.882-.633-.13-1.29-.083-1.897.14-.273-.587-.704-1.086-1.245-1.44S11.647 1.62 11 1.604c-.646.017-1.273.213-1.813.568s-.969.855-1.24 1.44c-.608-.223-1.267-.272-1.902-.14-.635.13-1.22.436-1.69.882-.445.47-.749 1.055-.878 1.69-.13.633-.08 1.29.144 1.896-.587.274-1.087.705-1.443 1.245-.356.54-.555 1.17-.574 1.817.02.647.218 1.276.574 1.817.356.54.856.972 1.443 1.245-.224.606-.274 1.263-.144 1.896.13.636.433 1.221.878 1.69.47.446 1.055.752 1.69.883.635.13 1.294.083 1.902-.144.271.592.706 1.092 1.246 1.448s1.18.556 1.823.57c.646-.015 1.277-.213 1.82-.57s.97-.856 1.24-1.448c.61.227 1.27.277 1.907.144.635-.131 1.22-.437 1.69-.882.445-.47.749-1.055.878-1.691.13-.634.08-1.29-.144-1.896.587-.274 1.084-.705 1.439-1.246.354-.54.551-1.17.569-1.816zM9.662 14.85l-3.429-3.428 1.293-1.302 2.072 2.072 4.4-4.794 1.347 1.246z" />
              </svg>
            )}
          </div>
          <p className="text-[15px] text-text-secondary">
            @{profile.username}
          </p>
        </div>

        {/* Bio */}
        {profile.bio && (
          <p className="text-[15px] text-text-primary whitespace-pre-wrap mb-3">
            {profile.bio}
          </p>
        )}

        {/* Info Row: Location, Website, Join Date */}
        <div className="flex flex-wrap gap-x-3 gap-y-1 mb-3">
          {profile.location && (
            <span className="flex items-center gap-1 text-[15px] text-text-secondary">
              <MapPin size={16} className="shrink-0" />
              {profile.location}
            </span>
          )}
          {profile.website && (
            <a
              href={profile.website.startsWith("http") ? profile.website : `https://${profile.website}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1 text-[15px] text-accent hover:underline"
            >
              <LinkIcon size={16} className="shrink-0" />
              {formatWebsite(profile.website)}
            </a>
          )}
          <span className="flex items-center gap-1 text-[15px] text-text-secondary">
            <Calendar size={16} className="shrink-0" />
            {formatJoinDate(new Date(profile.createdAt))}
          </span>
        </div>

        {/* Stats Row: Following / Followers */}
        <div className="flex gap-5">
          <Link
            href={`/${profile.username}/following`}
            className="text-[14px] hover:underline"
          >
            <span className="font-bold text-text-primary">
              {formatCount(profile.followingCount)}
            </span>{" "}
            <span className="text-text-secondary">Following</span>
          </Link>
          <Link
            href={`/${profile.username}/followers`}
            className="text-[14px] hover:underline"
          >
            <span className="font-bold text-text-primary">
              {formatCount(profile.followersCount)}
            </span>{" "}
            <span className="text-text-secondary">Followers</span>
          </Link>
        </div>
      </div>

      {/* Edit Profile Modal */}
      {profile.isOwnProfile && (
        <EditProfileModal
          open={showEditModal}
          onClose={() => setShowEditModal(false)}
          profile={profile}
        />
      )}
    </div>
  );
}
