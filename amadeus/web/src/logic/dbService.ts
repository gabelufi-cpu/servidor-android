
import { Conversation, PersonalitySettings, TtsSettings, MusicSettings, SynthesizedMemory, LimbicAnalysis } from '../types';

export interface UserBrain {
    username: string;
    conversations: Conversation[];
    personality: PersonalitySettings;
    tts: TtsSettings;
    music: MusicSettings;
    memories: SynthesizedMemory[];
    lastLimbicState?: LimbicAnalysis | null;
    apiKey: string;
    groqKey?: string;
    groqKey2?: string;
    lastSeen: number;
}

class DatabaseService {
    async initDB(): Promise<void> {
        return Promise.resolve();
    }

    /**
     * Veriyi tamamen yerel AppData klasörüne (brain_data) kaydeder.
     */
    async saveBrain(brain: UserBrain): Promise<void> {
        // Browser storage for now. Moving this to the central server is a later step.
        localStorage.setItem('amadeus_brain_backup_' + brain.username, JSON.stringify(brain));
    }

    /**
     * AppData klasöründen kullanıcı verisini yükler.
     */
    async loadBrain(username: string): Promise<UserBrain | null> {
        const data = localStorage.getItem('amadeus_brain_backup_' + username);
        return data ? JSON.parse(data) : null;
    }

}

export const dbService = new DatabaseService();
