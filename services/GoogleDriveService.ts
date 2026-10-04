import { NativeStorage } from './StorageService';
import { GoogleSignIn } from '@capawesome/capacitor-google-sign-in';

const CLIENT_ID = 'TU_CLIENT_ID.apps.googleusercontent.com'; // Sustituir por el ID real
const SCOPES = ['https://www.googleapis.com/auth/drive.file'];
const BACKUP_FILENAME = 'nanapp_backup.json';

let isInitialized = false;

export const GoogleDriveService = {
    init: async () => {
        if (isInitialized) return;
        try {
            await GoogleSignIn.initialize({
                clientId: CLIENT_ID,
                scopes: SCOPES,
            });
            isInitialized = true;
        } catch (e) {
            console.error('Failed to init GoogleSignIn', e);
        }
    },

    /**
     * Authenticate and get token
     */
    authenticate: async (): Promise<boolean> => {
        try {
            if (!isInitialized) await GoogleDriveService.init();
            const result = await GoogleSignIn.signIn();
            if (result.user) {
                NativeStorage.setItem('nanapp_gdrive_linked', 'true');
                return true;
            }
        } catch (e) {
            console.error('Login Error', e);
        }
        return false;
    },

    getAccessToken: async (): Promise<string | null> => {
        try {
            const tokens = await GoogleSignIn.getCurrentUser();
            // GoogleSignIn doesn't directly expose the raw access token via getCurrentUser in some versions,
            // but normally it does on success or we can call signIn again implicitly.
            // Let's ensure we get fresh tokens by calling getTokens
            const current = await GoogleSignIn.getTokens();
            return current.accessToken;
        } catch (e) {
            // If getTokens fails, maybe user is signed in but we need fresh tokens?
            return null;
        }
    },

    /**
     * Collect all nanapp data from NativeStorage
     */
    collectData: () => {
        const data: Record<string, any> = {};
        const allStoredData = NativeStorage.getAllData();
        Object.entries(allStoredData).forEach(([key, val]) => {
            if (key.startsWith('nanapp_') || key.startsWith('baby_')) {
                try {
                    data[key] = JSON.parse(val || '{}');
                } catch (e) {
                    data[key] = val;
                }
            }
        });
        return data;
    },

    /**
     * Save backup to Google Drive
     */
    saveBackup: async () => {
        if (NativeStorage.getItem('nanapp_gdrive_linked') !== 'true') return;

        try {
            const token = await GoogleDriveService.getAccessToken();
            if (!token) return;

            const data = GoogleDriveService.collectData();
            const content = JSON.stringify(data, null, 2);

            const searchRes = await fetch(`https://www.googleapis.com/drive/v3/files?q=name='${BACKUP_FILENAME}' and trashed=false&fields=files(id,name)`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const searchData = await searchRes.json();
            const files = searchData.files;
            const fileId = files && files.length > 0 ? files[0].id : null;

            if (fileId) {
                await GoogleDriveService.updateFile(fileId, content, token);
            } else {
                await GoogleDriveService.createFile(content, token);
            }
            
            NativeStorage.setItem('nanapp_last_backup', Date.now().toString());
            console.log('Backup saved to Google Drive');
        } catch (err) {
            console.error('Error saving to Drive', err);
        }
    },

    createFile: async (content: string, token: string) => {
        const metadata = {
            name: BACKUP_FILENAME,
            mimeType: 'application/json',
        };

        const form = new FormData();
        form.append('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }));
        form.append('file', new Blob([content], { type: 'application/json' }));

        await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart', {
            method: 'POST',
            headers: new Headers({ 
                Authorization: 'Bearer ' + token 
            }),
            body: form,
        });
    },

    updateFile: async (fileId: string, content: string, token: string) => {
        await fetch(`https://www.googleapis.com/upload/drive/v3/files/${fileId}?uploadType=media`, {
            method: 'PATCH',
            headers: new Headers({ 
                Authorization: 'Bearer ' + token 
            }),
            body: content,
        });
    },

    /**
     * Restore from Google Drive
     */
    restoreBackup: async () => {
        try {
            const token = await GoogleDriveService.getAccessToken();
            if (!token) return false;

            const searchRes = await fetch(`https://www.googleapis.com/drive/v3/files?q=name='${BACKUP_FILENAME}' and trashed=false&fields=files(id,name)`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const searchData = await searchRes.json();
            const files = searchData.files;

            if (!files || files.length === 0) return false;

            const fileId = files[0].id;
            const res = await fetch(`https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`, {
                headers: new Headers({ 
                    Authorization: 'Bearer ' + token 
                }),
            });

            const data = await res.json();
            
            // Apply data directly to NativeStorage
            Object.entries(data).forEach(([key, value]) => {
                NativeStorage.setItem(key, typeof value === 'string' ? value : JSON.stringify(value));
            });

            return true;
        } catch (err) {
            console.error('Error restoring from Drive', err);
            return false;
        }
    }
};
