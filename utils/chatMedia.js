// utils/chatMedia.js  ✅ NEW
// Chat me camera / gallery image aur audio messages ko validate karke disk par save karta hai.
// Files  public/uploads/chat/  me jaati hain  →  URL: /uploads/chat/<name>

const fs = require('fs');
const path = require('path');

const UPLOAD_DIR = path.join(__dirname, '..', 'public', 'uploads', 'chat');
const MAX_IMAGE = 10 * 1024 * 1024; // 10 MB
const MAX_AUDIO = 15 * 1024 * 1024; // 15 MB
const MAX_DOCUMENT = 15 * 1024 * 1024; // 15 MB (base64 ke baad ~20MB, socket limit 25MB ke andar)

const IMAGE_EXT = {
    'image/jpeg': '.jpg', 'image/jpg': '.jpg', 'image/png': '.png', 'image/webp': '.webp',
    'image/gif': '.gif', 'image/heic': '.heic', 'image/heif': '.heif',
};
const AUDIO_EXT = {
    'audio/mpeg': '.mp3', 'audio/mp3': '.mp3', 'audio/mp4': '.m4a', 'audio/x-m4a': '.m4a', 'audio/m4a': '.m4a',
    'audio/aac': '.aac', 'audio/wav': '.wav', 'audio/x-wav': '.wav', 'audio/ogg': '.ogg', 'audio/webm': '.webm',
    'audio/3gpp': '.3gp', 'audio/amr': '.amr', 'video/mp4': '.m4a', 'video/webm': '.webm', 'audio/x-caf': '.caf',
};

const DOCUMENT_EXT = {
    'application/pdf': '.pdf',
    'application/msword': '.doc',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document': '.docx',
    'application/vnd.ms-excel': '.xls',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': '.xlsx',
    'application/vnd.ms-powerpoint': '.ppt',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation': '.pptx',
    'text/plain': '.txt',
    'text/csv': '.csv',
    'application/rtf': '.rtf',
    'application/zip': '.zip',
    'application/x-zip-compressed': '.zip',
};

const baseUrl = () => (process.env.APP_BASE_URL || '').replace(/\/+$/, '');

// "/uploads/chat/x.jpg" → "https://domain/uploads/chat/x.jpg"
const toFullUrl = p => {
    if (!p) return null;
    if (/^https?:\/\//i.test(p)) return p;
    const b = baseUrl();
    return b ? `${b}${p.startsWith('/') ? '' : '/'}${p}` : p;
};

// Socket se aane wala data: Buffer | ArrayBuffer | base64 string | "data:...;base64,..." | {type:'Buffer',data:[]}
function toBuffer(data) {
    if (!data) return null;
    if (Buffer.isBuffer(data)) return data;
    if (data instanceof ArrayBuffer) return Buffer.from(data);
    if (ArrayBuffer.isView(data)) return Buffer.from(data.buffer, data.byteOffset, data.byteLength);
    if (typeof data === 'object' && data.type === 'Buffer' && Array.isArray(data.data)) return Buffer.from(data.data);
    if (typeof data === 'string') {
        const clean = data.replace(/^data:[^;]+;base64,/, '');
        return Buffer.from(clean, 'base64');
    }
    return null;
}

// "data:image/png;base64,...." me se mime nikaalo (agar client ne alag se nahi bheja)
function mimeFromDataUri(data) {
    if (typeof data !== 'string') return null;
    const m = data.match(/^data:([^;]+);base64,/);
    return m ? m[1].toLowerCase() : null;
}

/**
 * @param {Object} opts
 * @param {'image'|'audio'} opts.messageType
 * @param {Buffer|string}   opts.data       file ka content
 * @param {string}          opts.mimeType   e.g. image/jpeg
 * @param {string}          [opts.fileName]
 * @returns {{ mediaUrl, mediaMime, mediaSize, mediaName }}
 */
function saveChatMedia({ messageType, data, mimeType, fileName }) {
    const mime = String(mimeType || mimeFromDataUri(data) || '').toLowerCase();
    const TABLES = { image: IMAGE_EXT, audio: AUDIO_EXT, document: DOCUMENT_EXT };
    const LIMITS = { image: MAX_IMAGE, audio: MAX_AUDIO, document: MAX_DOCUMENT };
    const table = TABLES[messageType];
    const limit = LIMITS[messageType];
    if (!table) throw new Error(`Unsupported message type (${messageType})`);

    let ext = table[mime];
    if (!ext) {
        // mime na mile (ya application/octet-stream aaye) to file name ke extension se try karo
        const e = path.extname(fileName || '').toLowerCase();
        if (e && Object.values(table).includes(e)) ext = e;
    }
    if (!ext) throw new Error(`Unsupported ${messageType} type${mime ? ` (${mime})` : ''}`);

    const buf = toBuffer(data);
    if (!buf || !buf.length) throw new Error('Empty file');
    if (buf.length > limit) throw new Error(`${messageType} too large (max ${limit / 1024 / 1024} MB)`);

    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
    const name = `chat-${messageType}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}${ext}`;
    fs.writeFileSync(path.join(UPLOAD_DIR, name), buf);

    return {
        mediaUrl: `/uploads/chat/${name}`,
        mediaMime: mime || null,
        mediaSize: buf.length,
        mediaName: fileName ? String(fileName).slice(0, 120) : name,
    };
}

// Chat list / notification me dikhane wala short text
const previewText = (messageType, message) => {
    if (messageType === 'image') return message && message.trim() ? `📷 ${message.trim()}` : '📷 Photo';
    if (messageType === 'audio') return '🎤 Voice message';
    if (messageType === 'document') return '📄 Document';
    return (message || '').trim();
};

module.exports = { saveChatMedia, toFullUrl, previewText, UPLOAD_DIR, MAX_IMAGE, MAX_AUDIO, MAX_DOCUMENT };