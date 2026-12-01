const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const createError = require('http-errors');

const SALT_ROUNDS = 10;

// "123-45-6789" / "123456789" -> "123456789"
exports.normalizeSSN = raw => {
    const digits = String(raw || '').replace(/\D/g, '');
    if (digits.length !== 9) {
        throw createError.BadRequest('Invalid SSN. 9 digits required (e.g. 123-45-6789).');
    }
    return digits;
};

// ---------- bcrypt (one-way, verify ke liye) ----------
exports.hashSSN = ssn => bcrypt.hash(ssn, SALT_ROUNDS);
exports.verifySSN = (ssn, hash) => bcrypt.compare(ssn, hash);

// ---------- AES-256-GCM (reversible, profile me dikhane ke liye) ----------
// Hamesha exactly 32 bytes ki Buffer return karta he
const getKey = () => {
    const secret = String(process.env.SSN_ENCRYPTION_KEY || '')
        .trim()
        .replace(/^["']|["']$/g, '');

    if (!secret) {
        throw createError.InternalServerError('SSN_ENCRYPTION_KEY .env me set nahi he.');
    }

    // Valid 64-hex ho to seedha
    if (/^[0-9a-fA-F]{64}$/.test(secret)) return Buffer.from(secret, 'hex');

    // Warna kisi bhi text se 32-byte key (SHA-256)
    return crypto.createHash('sha256').update(secret).digest();
};

exports.encryptSSN = ssn => {
    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv('aes-256-gcm', getKey(), iv);
    const encrypted = Buffer.concat([cipher.update(ssn, 'utf8'), cipher.final()]);
    const tag = cipher.getAuthTag();
    return [iv, tag, encrypted].map(b => b.toString('hex')).join(':');
};

// Galat key ya kharab data ho to null (crash nahi)
exports.decryptSSN = payload => {
    try {
        if (!payload) return null;
        const [iv, tag, encrypted] = String(payload).split(':').map(h => Buffer.from(h, 'hex'));
        const decipher = crypto.createDecipheriv('aes-256-gcm', getKey(), iv);
        decipher.setAuthTag(tag);
        return Buffer.concat([decipher.update(encrypted), decipher.final()]).toString('utf8');
    } catch (e) {
        return null;
    }
};

// "123456789" -> "123-45-6789"
exports.formatSSN = ssn =>
    ssn && ssn.length === 9 ? `${ssn.slice(0, 3)}-${ssn.slice(3, 5)}-${ssn.slice(5)}` : ssn;

// "***-**-1234"
exports.maskSSN = last4 => (last4 ? `***-**-${last4}` : null);