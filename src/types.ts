export interface VaultItem {
  id: string;
  name: string;
  category: string;
  image: string;
  keywords: string[];
  stock: number;
}

export interface SelectedItemMap {
  [itemId: string]: number;
}

export interface SentEmailItem {
  id: string;
  name: string;
  quantity: number;
  image: string;
}

export interface PlayerProfileData {
  game: string;
  username: string;
  user_id: string;
  zone: string | null;
  region: string;
  level: number;
  last_login: string;
  credit_score: number;
}

export interface SentEmail {
  id: string;
  title: string;
  content: string;
  playerId: string;
  playerNickname?: string;
  recipientUsername: string;
  items: SentEmailItem[];
  gold: number;
  diamonds: number;
  sentAt: string;
}

export type ThemeMode = 'dark' | 'light';

export interface UserSettings {
  username: string;
  profileCode: string;
  vaultGold: number;
  vaultDiamonds: number;
  theme: ThemeMode;
}
