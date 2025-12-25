# Design Document

## Overview

The secure authentication system will implement AES256 encryption for sensitive service credentials and a password-based authentication mechanism that blocks application access until the correct password is provided. The system operates entirely offline and integrates seamlessly with the existing Electron application architecture.

## Architecture

### High-Level Architecture

```
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│   Login Screen  │───▶│ Authentication   │───▶│ Main App        │
│   (Renderer)    │    │ Service (Main)   │    │ (Renderer)      │
└─────────────────┘    └──────────────────┘    └─────────────────┘
                                │
                                ▼
                       ┌──────────────────┐
                       │ Encryption       │
                       │ Service (Main)   │
                       └──────────────────┘
                                │
                                ▼
                       ┌──────────────────┐
                       │ Encrypted Config │
                       │ File System      │
                       └──────────────────┘
```

### Component Interaction Flow

1. **Application Startup**: Login screen is displayed, main app features are blocked
2. **Password Entry**: User enters password, sent to main process via IPC
3. **Authentication**: Password is hashed and compared with stored hash
4. **Decryption**: On success, encrypted config is decrypted using password-derived key
5. **App Access**: Main application is unlocked and Google Service initializes with decrypted credentials

## Components and Interfaces

### 1. Authentication Service (`src/main/AuthService.js`)

**Purpose**: Manages password verification and application access control

**Key Methods**:
- `initialize()`: Sets up password hash storage and verification system
- `verifyPassword(inputPassword)`: Validates user input against stored hash
- `isAuthenticated()`: Returns current authentication state
- `generatePasswordHash(password, salt)`: Creates SHA-256 hash with salt

**Storage**:
- Password hash stored in `.auth/password.hash`
- Salt stored in `.auth/salt.key`

### 2. Encryption Service (`src/main/EncryptionService.js`)

**Purpose**: Handles AES256 encryption/decryption of service credentials

**Key Methods**:
- `encryptConfig(configData, password)`: Encrypts configuration using AES256
- `decryptConfig(password)`: Decrypts stored configuration
- `deriveKey(password, salt)`: Derives encryption key from password using PBKDF2
- `initializeEncryptedConfig()`: Creates initial encrypted config from existing data

**Storage**:
- Encrypted config stored in `.auth/config.enc`
- Encryption salt stored in `.auth/encryption.salt`

### 3. Login Screen Component (`src/components/LoginScreen.jsx`)

**Purpose**: Provides authentication UI that blocks application access

**Features**:
- Password input field with secure handling
- Error message display for failed attempts
- Loading state during authentication
- Prevents access to main application until authenticated

**IPC Communication**:
- Sends authentication requests to main process
- Receives authentication results and error messages

### 4. Secure Config Manager (`src/main/SecureConfigManager.js`)

**Purpose**: Manages encrypted configuration and provides decrypted data to services

**Key Methods**:
- `getDecryptedConfig()`: Returns decrypted configuration object
- `isConfigAvailable()`: Checks if decrypted config is loaded
- `clearConfig()`: Clears decrypted data from memory on app close

## Data Models

### Encrypted Configuration Structure

```javascript
{
  googleService: {
    spreadsheetId: "encrypted_spreadsheet_id",
    serviceAccount: {
      type: "service_account",
      project_id: "encrypted_project_id",
      private_key_id: "encrypted_private_key_id",
      private_key: "encrypted_private_key",
      client_email: "encrypted_client_email",
      client_id: "encrypted_client_id",
      // ... other service account fields
    }
  },
  columns: {
    // Column mappings from config.js
  }
}
```

### Authentication Data Structure

```javascript
{
  passwordHash: "sha256_hash_of_password",
  salt: "random_salt_for_hashing",
  encryptionSalt: "salt_for_key_derivation",
  createdAt: "timestamp",
  version: "1.0"
}
```

## Error Handling

### Authentication Errors
- **Invalid Password**: Display user-friendly error message, allow retry
- **Missing Auth Files**: Initialize authentication system with default password
- **Corrupted Auth Data**: Reset authentication system, require re-setup

### Encryption Errors
- **Decryption Failure**: Block application access, display error message
- **Missing Encrypted Config**: Create from existing config.js and service-account.json
- **Key Derivation Failure**: Log error and prevent application startup

### File System Errors
- **Permission Issues**: Display helpful error message with resolution steps
- **Missing Directories**: Automatically create required directories
- **Disk Space**: Handle gracefully with appropriate error messages

## Testing Strategy

### Unit Tests
- **Authentication Service**: Password hashing, verification, state management
- **Encryption Service**: AES256 encryption/decryption, key derivation
- **Secure Config Manager**: Configuration loading, memory management

### Integration Tests
- **IPC Communication**: Login screen to main process authentication flow
- **End-to-End Authentication**: Complete login process with encrypted config access
- **Error Scenarios**: Invalid passwords, corrupted files, missing dependencies

### Security Tests
- **Password Storage**: Verify plain text passwords are never stored
- **Memory Cleanup**: Ensure decrypted data is cleared on application exit
- **Encryption Strength**: Validate AES256 implementation and key derivation

## Security Considerations

### Password Security
- Master password "Raghav2004" is hashed with SHA-256 and unique salt
- Plain text password is never stored or logged
- Password verification occurs entirely offline

### Encryption Security
- AES256-GCM mode for authenticated encryption
- PBKDF2 key derivation with 100,000 iterations
- Unique salts for both password hashing and encryption key derivation
- Encrypted data includes authentication tags to prevent tampering

### Memory Security
- Decrypted credentials cleared from memory on application exit
- Sensitive data not logged or exposed in error messages
- Encryption keys derived fresh for each session

### File System Security
- Authentication and encryption files stored in protected `.auth` directory
- Appropriate file permissions set on sensitive files
- Backup and recovery mechanisms for authentication data

## Implementation Notes

### Migration Strategy
1. Detect existing unencrypted configuration
2. Create authentication system with default password
3. Encrypt existing configuration data
4. Update GoogleService to use SecureConfigManager
5. Add login screen to application startup flow

### Performance Considerations
- Key derivation performed once per session
- Decrypted config cached in memory for application lifetime
- Minimal impact on application startup time
- Efficient IPC communication for authentication

### Compatibility
- Works with existing Electron application structure
- No changes required to existing Google Sheets integration
- Maintains all current application functionality post-authentication