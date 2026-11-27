export type AvatarPresetId = 'crystal' | 'memory_card' | 'hourglass' | 'shield';

export type SyncStatus = 'local' | 'syncing' | 'synced' | 'error';

export interface UserProfile {
  id: string;
  username: string | null;
  display_name: string | null;
  avatar_preset: AvatarPresetId;
  bio: string | null;
  daily_goal_sessions: number;
  created_at?: string;
  updated_at?: string;
}

export const AVATAR_PRESETS: { id: AvatarPresetId; label: string }[] = [
  { id: 'crystal', label: 'Kristal' },
  { id: 'memory_card', label: 'Kart' },
  { id: 'hourglass', label: 'Sayaç' },
  { id: 'shield', label: 'Kalkan' },
];
