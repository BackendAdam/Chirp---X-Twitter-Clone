export interface UserProfile {
  id: string;
  email: string;
  username: string;
  displayName: string;
  bio: string | null;
  avatarUrl: string | null;
  headerUrl: string | null;
  location: string | null;
  website: string | null;
  birthDate: Date | null;
  isVerified: boolean;
  isPrivate: boolean;
  followersCount: number;
  followingCount: number;
  tweetsCount: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface UserCard {
  id: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  bio: string | null;
  isVerified: boolean;
  followersCount: number;
  followingCount: number;
}
