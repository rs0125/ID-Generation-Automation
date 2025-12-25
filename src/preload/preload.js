import { contextBridge, ipcRenderer } from 'electron';

console.log('🔌 Preload script started loading...');

// Expose protected methods that allow the renderer process to use
// ipcRenderer without exposing the entire object
try {
    contextBridge.exposeInMainWorld('api', {
        fetchSheetData: (page = 1, limit = 20) => {
            console.log(`🔌 Preload: fetchSheetData called from renderer (page: ${page}, limit: ${limit})`);
            return ipcRenderer.invoke('fetch-sheet-data', { page, limit });
        },
        authenticate: (password) => ipcRenderer.invoke('authenticate', password),
        checkAuthStatus: () => ipcRenderer.invoke('check-auth-status'),
        generateIdCards: (rowIds) => {
            console.log(`🔌 Preload: generateIdCards called for ${rowIds.length} people`);
            return ipcRenderer.invoke('generate-id-cards', rowIds);
        },
    });
    console.log('✅ Preload: window.api exposed successfully');
} catch (error) {
    console.error('❌ Preload: Error exposing API:', error);
}

console.log('🔌 Preload script loaded completely');
