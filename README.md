# NGO ID Maker

Electron app that fetches data from Google Sheets and displays it in a modern dashboard.

## Setup Instructions

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Google Sheets

Edit `config.js` and update:

- `SPREADSHEET_ID`: Your Google Sheet ID (from URL)
- `SHEET_NAME`: The sheet/tab name (e.g., "Sheet1")
- `COLUMNS.NAME`: Column name containing names
- `COLUMNS.IMAGE_URL`: Column name containing Google Drive URLs

### 3. Add Service Account

1. Create a service account in Google Cloud Console
2. Enable Google Sheets API and Google Drive API
3. Download the JSON key file
4. Rename it to `service-account.json` and place in project root
5. Share your Google Sheet with the service account email

### 4. Run the App

```bash
npm run dev
```

This will start the Electron app in development mode.

## Features

- ✅ Fetch data from private Google Sheets
- ✅ Load images from Google Drive as Base64
- ✅ Modern dark UI with Tailwind CSS
- ✅ Checkbox selection for rows
- ✅ Circular avatar display
- ✅ Broken link icon for missing images

## Tech Stack

- Electron
- React
- Vite
- Tailwind CSS
- Google Sheets API
- Google Drive API
