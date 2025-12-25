import crypto from 'crypto';

/**
 * CryptoUtils - Encryption/Decryption utilities for securing sensitive data
 * Uses AES-256-GCM for encryption and PBKDF2 for key derivation
 */
class CryptoUtils {
    /**
     * Derives a cryptographic key from a password using PBKDF2
     * @param {string} password - The password to derive the key from
     * @param {Buffer} salt - Salt for key derivation
     * @returns {Buffer} - Derived key
     */
    deriveKey(password, salt) {
        return crypto.pbkdf2Sync(password, salt, 100000, 32, 'sha256');
    }

    /**
     * Encrypts data using AES-256-GCM
     * @param {string} plaintext - Data to encrypt
     * @param {string} password - Password to use for encryption
     * @returns {Object} - Object containing encrypted data, IV, auth tag, and salt
     */
    encrypt(plaintext, password) {
        // Generate random salt and IV
        const salt = crypto.randomBytes(16);
        const iv = crypto.randomBytes(16);

        // Derive key from password
        const key = this.deriveKey(password, salt);

        // Create cipher
        const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);

        // Encrypt data
        let encrypted = cipher.update(plaintext, 'utf8', 'hex');
        encrypted += cipher.final('hex');

        // Get auth tag
        const authTag = cipher.getAuthTag();

        return {
            encryptedData: encrypted,
            iv: iv.toString('hex'),
            authTag: authTag.toString('hex'),
            salt: salt.toString('hex')
        };
    }

    /**
     * Decrypts data using AES-256-GCM
     * @param {Object} encryptedObj - Object containing encrypted data, IV, auth tag, and salt
     * @param {string} password - Password to use for decryption
     * @returns {string} - Decrypted plaintext
     */
    decrypt(encryptedObj, password) {
        try {
            // Convert hex strings back to buffers
            const salt = Buffer.from(encryptedObj.salt, 'hex');
            const iv = Buffer.from(encryptedObj.iv, 'hex');
            const authTag = Buffer.from(encryptedObj.authTag, 'hex');

            // Derive key from password
            const key = this.deriveKey(password, salt);

            // Create decipher
            const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
            decipher.setAuthTag(authTag);

            // Decrypt data
            let decrypted = decipher.update(encryptedObj.encryptedData, 'hex', 'utf8');
            decrypted += decipher.final('utf8');

            return decrypted;
        } catch (error) {
            throw new Error('Decryption failed: Invalid password or corrupted data');
        }
    }

    /**
     * Hashes a password using SHA256
     * @param {string} password - Password to hash
     * @returns {string} - Hex string of the hash
     */
    hashPassword(password) {
        return crypto.createHash('sha256').update(password).digest('hex');
    }

    /**
     * Verifies a password against a hash
     * @param {string} password - Password to verify
     * @param {string} hash - Hash to verify against
     * @returns {boolean} - True if password matches hash
     */
    verifyPassword(password, hash) {
        const passwordHash = this.hashPassword(password);
        return passwordHash === hash;
    }
}

export default new CryptoUtils();
