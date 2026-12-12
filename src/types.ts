export type MessageType = 'motivational' | 'regular' | 'observation';

export type RewardTiming = 'every_cycle' | 'grand_end';

export type CraftingCategory = 'furniture' | 'clothes';

export type CompanionId = 'scholar' | 'coder' | 'artist' | 'ninja';

export type ItemRarity = 'common' | 'uncommon' | 'rare' | 'legendary';

export type FurnitureZone = 'desk' | 'wall' | 'floor' | 'ceiling' | 'window';

export type ClothingSlot = 'top' | 'bottom' | 'shoes' | 'head' | 'accessory';

export interface SubjectItem {
  id: string;
  nameAr: string;
  nameEn: string;
  color: string;
  accentBg: string;
  iconName: string;
  isCustom?: boolean;
}

export interface CompanionCharacter {
  id: CompanionId;
  nameAr: string;
  roleAr: string;
  descriptionAr: string;
  imageUrl: string;
  accentColor: string;
}

export interface CraftableItem {
  id: number;
  nameEn: string;
  nameAr: string;
  category: CraftingCategory;
  rarity: ItemRarity;
  zone?: FurnitureZone;
  slot?: ClothingSlot;
  defaultPos?: { x: number; y: number };
  descriptionAr: string;
}

export interface StudyTask {
  id: string;
  title: string;
  completed: boolean;
}

export interface SessionConfig {
  hiddenMessage: string;
  messageType: MessageType;
  subjectId: string;
  goalTitle: string;
  tasks: StudyTask[];
  planMode: 'single' | 'multi';
  focusMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  totalCycles: number;
  rewardText: string;
  rewardTiming: RewardTiming;
  companionId: CompanionId;
  craftingMode: CraftingCategory;
}

export interface CompletedSessionLog {
  id: string;
  completedAt: string;
  subjectId: string;
  subjectName: string;
  goalTitle: string;
  tasksCount: number;
  totalFocusMinutes: number;
  cyclesCompleted: number;
  hiddenMessage: string;
  messageType: MessageType;
  rewardText: string;
  companionId: CompanionId;
  unlockedItemIds: number[];
}

export interface PlacedFurniture {
  itemId: number;
  x: number; // percentage 8..92
  y: number; // percentage 14..88
}

export interface NiyyahPersistedState {
  subjects: SubjectItem[];
  unlockedItemIds: number[];
  placedFurniture: PlacedFurniture[];
  equippedClothes: Partial<Record<ClothingSlot, number>>;
  selectedCompanionId: CompanionId;
  completedSessions: CompletedSessionLog[];
  customItemArt: Record<number, string>; // itemId -> base64 dataUrl from gemini-nano-banana-3
  theme: 'light' | 'dark';
}

export type ActiveView = 'setup' | 'timer' | 'room' | 'ai-studio' | 'calendar';
