import { app, BrowserWindow, ipcMain } from 'electron';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import googleService from './GoogleService.js';
import cryptoUtils from './utils/CryptoUtils.js';
import config from '../../config.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Determine if we're in development mode
const isDev = process.env.NODE_ENV === 'development' || !app.isPackaged;

let mainWindow;
let isAuthenticated = false;
let decryptedSpreadsheetId = null;

function createWindow() {
    const preloadPath = path.join(__dirname, 'preload.js');
    console.log('🔧 Preload path:', preloadPath);
    console.log('🔧 __dirname:', __dirname);

    mainWindow = new BrowserWindow({
        width: 1200,
        height: 800,
        minWidth: 800,
        minHeight: 600,
        webPreferences: {
            preload: preloadPath,
            contextIsolation: true,
            nodeIntegration: false,
            sandbox: false,
        },
        backgroundColor: '#0f172a',
        titleBarStyle: 'default',
        show: false,
    });

    // Wait for window to be ready before showing
    mainWindow.once('ready-to-show', () => {
        mainWindow.show();
    });

    // Load the app
    if (isDev) {
        mainWindow.loadURL('http://localhost:5173');
        mainWindow.webContents.openDevTools();
    } else {
        mainWindow.loadFile(path.join(__dirname, '../../dist/index.html'));
    }
}

// App lifecycle
app.whenReady().then(() => {
    createWindow();

    app.on('activate', () => {
        if (BrowserWindow.getAllWindows().length === 0) {
            createWindow();
        }
    });
});

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        app.quit();
    }
});

// IPC Handlers for Authentication
ipcMain.handle('check-auth-status', async () => {
    return { authenticated: isAuthenticated };
});

ipcMain.handle('authenticate', async (event, password) => {
    try {
        console.log('🔐 Authentication attempt...');

        // Read password hash from file
        const hashPath = path.join(process.cwd(), '.auth', 'password.hash');

        if (!fs.existsSync(hashPath)) {
            throw new Error('Password hash file not found');
        }

        const storedHash = fs.readFileSync(hashPath, 'utf8').trim();

        // Verify password
        if (!cryptoUtils.verifyPassword(password, storedHash)) {
            console.log('❌ Authentication failed: Invalid password');
            return { success: false, error: 'Invalid password' };
        }

        // Decrypt spreadsheet ID
        try {
            decryptedSpreadsheetId = cryptoUtils.decrypt(config.ENCRYPTED_SPREADSHEET_ID, password);
            console.log('✅ Spreadsheet ID decrypted successfully');
        } catch (error) {
            console.error('❌ Decryption failed:', error.message);
            return { success: false, error: 'Failed to decrypt configuration' };
        }

        // Initialize Google Service with decrypted ID
        try {
            await googleService.initialize(decryptedSpreadsheetId);
            isAuthenticated = true;
            console.log('✅ Authentication successful');
            return { success: true };
        } catch (error) {
            console.error('❌ Google Service initialization failed:', error.message);
            return { success: false, error: 'Failed to initialize services: ' + error.message };
        }
    } catch (error) {
        console.error('❌ Authentication error:', error.message);
        return { success: false, error: error.message };
    }
});

// IPC Handlers for Data (requires authentication)
ipcMain.handle('fetch-sheet-data', async (event, { page = 1, limit = 20 } = {}) => {
    try {
        // Check authentication
        if (!isAuthenticated) {
            return {
                success: false,
                error: 'Not authenticated. Please log in first.',
            };
        }

        console.log(`📡 IPC: fetch-sheet-data called (page: ${page}, limit: ${limit})`);
        const result = await googleService.fetchSheetData(page, limit);
        return { success: true, ...result };
    } catch (error) {
        console.error('❌ IPC: fetch-sheet-data error:', error);
        return {
            success: false,
            error: error.message,
            hint: error.message.includes('service-account.json')
                ? 'Please add your service-account.json file to the project root'
                : 'Check your Google Sheet configuration in config.js'
        };
    }
});

// Log startup info
console.log('🚀 Electron app starting...');
console.log('📂 Working directory:', process.cwd());
console.log('🔧 Development mode:', isDev);
console.log('🔐 Authentication required before accessing data');

