export type PetMood = 'energetic' | 'calm' | 'mischievous' | 'sentimental';
export type ActiveView = 'fate' | 'diary' | 'guardian' | 'compatibility';

export interface DiaryEntry {
  content: string;
  mood: PetMood;
  time: string;
}

export interface CareRecord {
  type: 'vaccine' | 'deworming' | 'bath' | 'grooming';
  lastDate: string;
}

export interface PetProfile {
  id: string;
  petName: string;
  petBreed: string;
  petBirth: string;
  ownerBirth: string;
  currentMood?: PetMood;
  diaryHistory?: DiaryEntry[];
  careRecords?: CareRecord[];
  healthTips?: string[];
  dosAndDonts?: { dos: string[]; donts: string[] };
  compatibility?: {
    analysis: string;
    scores: {
      communication: number;
      growth: number;
      healing: number;
    };
  };
  baziResult: {
    pillars: string[];
    dayGan: string;
    element: { label: string, color: string, title: string };
  };
}
