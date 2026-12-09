const crypto = require('crypto');

const algorithm = 'aes-256-gcm';

const getKey = () => {
    const key = process.env.TOKEN_ENCRYPTION_KEY;

    if (!key || !/^[a-fA-F0-9]{64}$/.test(key)) {
        throw new Error('Invalid encryption key');
    }

    return Buffer.from(key, 'hex');
};

const encryptToken = (token) => {
    const iv = crypto.randomBytes(12);

    const cipher = crypto.createCipheriv(
        algorithm,
        getKey(),
        iv
    );

    const encrypted = Buffer.concat([
        cipher.update(token, 'utf8'),
        cipher.final()
    ]);

    const authTag = cipher.getAuthTag();

    return [
        iv.toString('hex'),
        authTag.toString('hex'),
        encrypted.toString('hex')
    ].join(':');
};

const decryptToken = (encryptedToken) => {
    const [iv, authTag, encrypted] =
        encryptedToken.split(':');

    const decipher = crypto.createDecipheriv(
        algorithm,
        getKey(),
        Buffer.from(iv, 'hex')
    );

    decipher.setAuthTag(
        Buffer.from(authTag, 'hex')
    );

    const decrypted = Buffer.concat([
        decipher.update(Buffer.from(encrypted, 'hex')),
        decipher.final()
    ]);

    return decrypted.toString('utf8');
};

module.exports = {
    encryptToken,
    decryptToken
};