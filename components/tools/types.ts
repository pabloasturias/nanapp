import { LucideIcon } from 'lucide-react';
import { StoredLog } from '../../services/toolLogs';

export type ToolId =
    | 'baby_story'
    | 'breastfeeding'
    | 'bottle'
    | 'diapers'
    | 'sleep'
    | 'meds'
    | 'growth'
    | 'teething'
    | 'solids'
    | 'vaccines'

    | 'pumping'
    | 'pediatrician_notes'
    | 'milestones'
    | 'medical_agenda'
    | 'first_words'
    | 'routines'
    | 'head_position'
    | 'endocrine_info'
    | 'reminders'
    | 'mama';

export interface ToolDefinition {
    id: ToolId;
    icon: any; // LucideIcon
    translationKey: string;
    color: string; // Tailwind color class (e.g., 'text-pink-400')
    bgColor: string; // Tailwind bg class (e.g., 'bg-pink-500/10')
}

export interface ToolData {
    id: string; // Unique instance ID (for future multiple babies support?) OR just toolId
    timestamp: number;
    babyId?: string; // Optional for backward compatibility
    [key: string]: any;
}


// --- Specific Log Types ---

export interface BreastfeedingLog extends StoredLog {
    timestamp: number; // Start time
    side: 'L' | 'R';
    durationSeconds: number;
    manual?: boolean; // true if added manually (not timer)
}

export interface BottleLog extends StoredLog {
    timestamp: number;
    amount: number; // ml
    unit: 'ml' | 'oz'; // default ml
    type: 'formula' | 'breastmilk' | 'cow' | 'water' | 'mixed';
    babyId?: string;
}

export interface DiaperLog extends StoredLog {
    timestamp: number;
    type: 'wet' | 'dirty' | 'mixed'; // mixed = wet + dirty
    color?: string; // Hex code or label for stool
    texture?: string; // e.g. 'liquid', 'soft', 'hard'
    notes?: string;
    babyId?: string;
}

export interface MedsLog extends StoredLog {
    treatmentId?: string;
    presentation?: string;
    concentration?: string;
    doseUnit?: string;
    instructions?: string;
    timestamp: number;
    medName: string; // 'Vitamin D' | 'Apiretal' etc
    dose?: string;
}

// --- Batch 2: Tracking ---

export interface SleepLog extends StoredLog {
    timestamp: number; // Start of sleep
    endTime?: number; // If finished
    durationMinutes?: number;
    type: 'nap' | 'night';
    quality?: 'good' | 'bad' | 'ok';
}

export interface GrowthLog extends StoredLog {
    heightMethod?: 'recumbent' | 'standing' | 'unknown';
    timestamp: number;
    weightKg?: number;
    heightCm?: number;
    headCm?: number; // Can be tracked here or separately
}



// --- Batch 3: Activity & Feeding ---

export interface PumpingLog extends StoredLog {
    timestamp: number;
    amountMl: number;
    durationSeconds: number;
    side: 'left' | 'right' | 'L' | 'R' | 'double';
}

export interface SolidsLog extends StoredLog {
    observedAt?: number;
    timeKnown?: boolean;
    timestamp: number;
    food: string;
    reaction: 'love' | 'ok' | 'hate' | 'allergy';
    amount?: 'taste' | 'meal';
    notes?: string;
}


// --- Batch 4: Lists & Memories ---

export interface VaccineLog extends StoredLog {
    batch?:string;
    center?:string;
    timestamp: number; // Date administered
    vaccineName: string;
    note?: string;
    doseNumber?: number;
    completed?: boolean;
    babyId?: string;
}

export interface MilestoneLog extends StoredLog {
    title?: string;
    timestamp: number;
    milestoneId: string; // 'smile', 'roll', etc
    note?: string;
    babyId?: string;
}

export interface TeethingLog extends StoredLog {
    symptoms?: string;
    timestamp: number;
    toothId: string; // 'incisor_upper_left', etc
}

export interface NoteLog extends StoredLog {
    professional?: string;
    pinned?: boolean;
    timestamp: number;
    title?: string;
    content: string;
    category?: 'doubt' | 'symptom' | 'instruction' | 'general';
}

export interface AppointmentLog extends StoredLog {
    preparedItems?:string[];
    timestamp: number; // Date of appointment
    doctorName?: string;
    reason: string;
    location?: string;
    completed: boolean;
    babyId?: string;
}

export interface FirstWordsLog extends StoredLog {
    timestamp: number;
    word: string; // "Agua"
    pronunciation?: string; // "Aba"
    notes?: string; // "Dicho en la bañera"
}

export interface MemoryLog extends StoredLog {
    title: string;
    content: string;
}

export interface RoutineLog extends StoredLog {
    timestamp: number; // Created timestamp
    startTime: string; // "08:00"
    activity: string; // "Desayuno"
    icon?: string; // lucide icon name? or category
    babyId?: string;
}

export interface HeadPositionLog extends StoredLog {
    orientation?:'left'|'right'|'center';
    timestamp: number;
    side: 'left' | 'right' | 'back';
    babyId?: string;
}



export interface SoundLog extends StoredLog {
    timestamp: number;
    title: string;
    durationSeconds: number;
    audioUrl?: string; // Blob URL? Note: LocalStorage has limit. 
    // Storing audio in localStorage is BAD. 
    // Realistically, for this demo, we might skip actual audio blob storage 
    // or store very short clips as base64 (risk of quota exceeded).
    // Better: Just "Log a memory" description for now, or use IndexedDB (too complex for this agent context?).
    // I will try to implement a simple "Microphone" record that saves to a temporary blob URL 
    // (active session only) but warns about persistence, 
    // OR just use it as a "Quote/Sound Log" (Text describing the sound).
    // Let's stick to "Transcript/Description" to be safe on storage, or very short base64.
}

