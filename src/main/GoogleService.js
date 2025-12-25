import { google } from 'googleapis';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import config from '../../config.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

class GoogleService {
    constructor() {
        this.auth = null;
        this.sheets = null;
        this.drive = null;
        this.spreadsheetId = null; // Will be set after authentication
    }

    async initialize(decryptedSpreadsheetId) {
        try {
            // Store the decrypted spreadsheet ID
            this.spreadsheetId = decryptedSpreadsheetId;

            const serviceAccountPath = path.join(process.cwd(), config.SERVICE_ACCOUNT_PATH);

            if (!fs.existsSync(serviceAccountPath)) {
                throw new Error('Service account file not found at: ' + serviceAccountPath);
            }

            const serviceAccount = JSON.parse(fs.readFileSync(serviceAccountPath, 'utf8'));

            this.auth = new google.auth.GoogleAuth({
                credentials: serviceAccount,
                scopes: [
                    'https://www.googleapis.com/auth/spreadsheets.readonly',
                    'https://www.googleapis.com/auth/drive.readonly',
                ],
            });

            this.sheets = google.sheets({ version: 'v4', auth: this.auth });
            this.drive = google.drive({ version: 'v3', auth: this.auth });

            console.log('✅ Google API authenticated successfully');
            return true;
        } catch (error) {
            console.error('❌ Google API authentication failed:', error.message);
            throw error;
        }
    }

    async fetchSheetData(page = 1, limit = 20) {
        try {
            if (!this.sheets || !this.spreadsheetId) {
                throw new Error('Service not initialized. Please authenticate first.');
            }

            console.log(`📊 Fetching data from Sheet: ${config.SHEET_NAME} (Page ${page}, Limit ${limit})`);

            // First, get the total count by fetching only the first column
            const countResponse = await this.sheets.spreadsheets.values.get({
                spreadsheetId: this.spreadsheetId,
                range: `${config.SHEET_NAME}!A:A`,
            });

            const totalRows = countResponse.data.values ? countResponse.data.values.length - 1 : 0; // Exclude header
            const totalPages = Math.ceil(totalRows / limit);

            console.log(`📊 Total rows in sheet: ${totalRows}, Total pages: ${totalPages}`);

            if (totalRows === 0) {
                console.log('⚠️ No data found in sheet');
                return {
                    data: [],
                    total: 0,
                    page: 1,
                    limit,
                    totalPages: 0,
                };
            }

            // Get headers first
            const headerResponse = await this.sheets.spreadsheets.values.get({
                spreadsheetId: this.spreadsheetId,
                range: `${config.SHEET_NAME}!1:1`,
            });

            const headers = headerResponse.data.values ? headerResponse.data.values[0] : [];

            // Log all available columns for debugging
            console.log('📋 Available columns in sheet:', headers);
            console.log('📋 Looking for columns:', config.COLUMNS);

            const nameIndex = headers.indexOf(config.COLUMNS.NAME);
            const imageUrlIndex = headers.indexOf(config.COLUMNS.IMAGE_URL);
            const addressIndex = headers.indexOf(config.COLUMNS.ADDRESS);
            const fatherNameIndex = headers.indexOf(config.COLUMNS.FATHER_NAME);
            const bloodGroupIndex = headers.indexOf(config.COLUMNS.BLOOD_GROUP);
            const mobileIndex = headers.indexOf(config.COLUMNS.MOBILE);
            const registrationIdIndex = headers.indexOf(config.COLUMNS.REGISTRATION_ID);

            console.log('📋 Column indices found:', {
                name: nameIndex,
                imageUrl: imageUrlIndex,
                address: addressIndex,
                fatherName: fatherNameIndex,
                bloodGroup: bloodGroupIndex,
                mobile: mobileIndex,
                registrationId: registrationIdIndex
            });

            if (nameIndex === -1) {
                throw new Error(`Column "${config.COLUMNS.NAME}" not found in sheet`);
            }

            // Calculate the range for the current page
            // Row 1 is headers, so data starts at row 2
            const startRow = 2 + (page - 1) * limit;
            const endRow = Math.min(startRow + limit - 1, totalRows + 1);

            console.log(`📋 Fetching rows ${startRow} to ${endRow}`);

            // Fetch only the rows for the current page
            const dataResponse = await this.sheets.spreadsheets.values.get({
                spreadsheetId: this.spreadsheetId,
                range: `${config.SHEET_NAME}!${startRow}:${endRow}`,
            });

            const rows = dataResponse.data.values || [];

            // Process rows
            const data = [];
            for (let i = 0; i < rows.length; i++) {
                const row = rows[i];
                const actualRowNumber = startRow + i - 1; // Convert to 1-based index excluding header
                const rowData = {
                    id: actualRowNumber,
                    name: row[nameIndex] || '',
                    imageUrl: imageUrlIndex !== -1 ? row[imageUrlIndex] : '',
                    address: addressIndex !== -1 ? row[addressIndex] : '',
                    fatherName: fatherNameIndex !== -1 ? row[fatherNameIndex] : '',
                    bloodGroup: bloodGroupIndex !== -1 ? row[bloodGroupIndex] : '',
                    mobile: mobileIndex !== -1 ? row[mobileIndex] : '',
                    registrationId: registrationIdIndex !== -1 ? row[registrationIdIndex] : '',
                    imageBase64: null,
                };

                // Fetch image if URL exists
                if (rowData.imageUrl) {
                    try {
                        rowData.imageBase64 = await this.fetchDriveImage(rowData.imageUrl);
                        console.log(`✅ Image loaded for: ${rowData.name}`);
                    } catch (error) {
                        console.error(`❌ Failed to load image for ${rowData.name}:`, error.message);
                        // Continue processing even if image fails
                    }
                }

                data.push(rowData);
            }

            console.log(`✅ Successfully processed ${data.length} rows for page ${page}`);

            return {
                data,
                total: totalRows,
                page,
                limit,
                totalPages,
            };
        } catch (error) {
            console.error('❌ Error fetching sheet data:', error.message);
            throw error;
        }
    }

    async fetchRowById(rowId) {
        try {
            if (!this.sheets || !this.spreadsheetId) {
                throw new Error('Service not initialized. Please authenticate first.');
            }

            console.log(`📋 Fetching row ${rowId} from ${config.SHEET_NAME}`);

            // Get headers first
            const headerResponse = await this.sheets.spreadsheets.values.get({
                spreadsheetId: this.spreadsheetId,
                range: `${config.SHEET_NAME}!1:1`,
            });

            const headers = headerResponse.data.values ? headerResponse.data.values[0] : [];

            // Find column indices
            const nameIndex = headers.indexOf(config.COLUMNS.NAME);
            const imageUrlIndex = headers.indexOf(config.COLUMNS.IMAGE_URL);
            const addressIndex = headers.indexOf(config.COLUMNS.ADDRESS);
            const fatherNameIndex = headers.indexOf(config.COLUMNS.FATHER_NAME);
            const bloodGroupIndex = headers.indexOf(config.COLUMNS.BLOOD_GROUP);
            const mobileIndex = headers.indexOf(config.COLUMNS.MOBILE);
            const registrationIdIndex = headers.indexOf(config.COLUMNS.REGISTRATION_ID);

            if (nameIndex === -1) {
                throw new Error(`Column "${config.COLUMNS.NAME}" not found in sheet`);
            }

            // Calculate actual row number (header is row 1, data starts at row 2)
            // rowId is 1-based excluding header
            const actualRowNumber = rowId + 1;

            console.log(`📋 Fetching actual row number: ${actualRowNumber}`);

            // Fetch the specific row
            const dataResponse = await this.sheets.spreadsheets.values.get({
                spreadsheetId: this.spreadsheetId,
                range: `${config.SHEET_NAME}!${actualRowNumber}:${actualRowNumber}`,
            });

            const rows = dataResponse.data.values || [];

            if (rows.length === 0) {
                throw new Error(`No data found for row ${rowId}`);
            }

            const row = rows[0];
            const rowData = {
                id: rowId,
                name: row[nameIndex] || '',
                imageUrl: imageUrlIndex !== -1 ? row[imageUrlIndex] : '',
                address: addressIndex !== -1 ? row[addressIndex] : '',
                fatherName: fatherNameIndex !== -1 ? row[fatherNameIndex] : '',
                bloodGroup: bloodGroupIndex !== -1 ? row[bloodGroupIndex] : '',
                mobile: mobileIndex !== -1 ? row[mobileIndex] : '',
                registrationId: registrationIdIndex !== -1 ? row[registrationIdIndex] : '',
            };

            console.log(`✅ Successfully fetched data for: ${rowData.name}`);
            return rowData;

        } catch (error) {
            console.error(`❌ Error fetching row ${rowId}:`, error.message);
            throw error;
        }
    }

    async fetchDriveImageAsBuffer(driveUrl) {
        try {
            // Extract file ID from various Google Drive URL formats
            const fileId = this.extractFileId(driveUrl);

            if (!fileId) {
                throw new Error('Could not extract file ID from URL: ' + driveUrl);
            }

            console.log(`🖼️ Fetching image buffer with file ID: ${fileId}`);

            // Fetch the file content as buffer
            const response = await this.drive.files.get(
                {
                    fileId: fileId,
                    alt: 'media',
                },
                { responseType: 'arraybuffer' }
            );

            // Convert to Buffer (for Node.js)
            const buffer = Buffer.from(response.data);
            console.log(`✅ Image buffer fetched, size: ${buffer.length} bytes`);

            return buffer;
        } catch (error) {
            console.error(`❌ Error fetching drive image as buffer:`, error.message);
            throw error;
        }
    }

    async fetchDriveImage(driveUrl) {
        try {
            // Extract file ID from various Google Drive URL formats
            const fileId = this.extractFileId(driveUrl);

            if (!fileId) {
                throw new Error('Could not extract file ID from URL: ' + driveUrl);
            }

            console.log(`🖼️ Fetching image with file ID: ${fileId}`);

            // Get file metadata to check MIME type
            const metaResponse = await this.drive.files.get({
                fileId: fileId,
                fields: 'mimeType',
            });

            const mimeType = metaResponse.data.mimeType;

            // Fetch the file content
            const response = await this.drive.files.get(
                {
                    fileId: fileId,
                    alt: 'media',
                },
                { responseType: 'arraybuffer' }
            );

            // Convert to Base64
            const base64 = Buffer.from(response.data).toString('base64');
            return `data:${mimeType};base64,${base64}`;
        } catch (error) {
            console.error(`❌ Error fetching drive image:`, error.message);
            throw error;
        }
    }

    extractFileId(url) {
        // Handle various Google Drive URL formats:
        // https://drive.google.com/file/d/FILE_ID/view
        // https://drive.google.com/open?id=FILE_ID
        // https://drive.google.com/uc?id=FILE_ID

        try {
            // Pattern 1: /file/d/FILE_ID/
            let match = url.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
            if (match) return match[1];

            // Pattern 2: ?id=FILE_ID or &id=FILE_ID
            match = url.match(/[?&]id=([a-zA-Z0-9_-]+)/);
            if (match) return match[1];

            // Pattern 3: Maybe it's just the file ID
            if (/^[a-zA-Z0-9_-]+$/.test(url)) {
                return url;
            }

            return null;
        } catch (error) {
            return null;
        }
    }
}

export default new GoogleService();
