// utils/broadcastNotification.js
const admin = require('firebase-admin');
const crypto = require('crypto');
const User = require('../models/userModel');
const Notification = require('../models/notificationModel');

const CHUNK = 500; // FCM multicast limit

/**
 * @param {Object} o
 * @param {string} o.title
 * @param {string} o.body
 * @param {string} [o.type]        price_drop | general | offer_unlocked ...
 * @param {string} [o.image]       image URL (optional)
 * @param {boolean} [o.saveInbox]  true → har user ke Inbox me Notification doc bhi banta hai
 * @param {boolean} [o.sendPush]   true → FCM push bhi jaata hai
 * @param {Object} [o.extra]       push data payload (offerId, code ...)
 * @param {Object} [o.offer]
 * @returns {Promise<{broadcastId, users, saved, pushed, failed}>}
 */
async function broadcastToUsers({
    title,
    body,
    type = 'general',
    image = null,               // ✅ NEW
    saveInbox = true,
    sendPush = true,
    extra = {},
    offer,
}) {
    const broadcastId = crypto.randomBytes(8).toString('hex');
    const users = await User.find({ blocked: { $ne: true } }).select('_id fcmToken').lean();

    let saved = 0;
    if (saveInbox && users.length) {
        const docs = users.map(u => ({
            user: u._id,
            title,
            body,
            type,
            image: image || null,           // ✅ NEW — image save ho raha hai
            isRead: false,
            offer: offer || undefined,
            meta: { broadcast: true, broadcastId },
        }));

        for (let i = 0; i < docs.length; i += 1000) {
            await Notification.insertMany(docs.slice(i, i + 1000), { ordered: false });
        }
        saved = docs.length;
    }

    let pushed = 0;
    let failed = 0;

    if (sendPush) {
        const tokens = [...new Set(users.map(u => u.fcmToken).filter(Boolean))];

        // data payload me bhi image bhej rahe hain
        const data = {
            data: JSON.stringify({
                type,
                image: image || null,       // ✅ NEW
                timestamp: new Date().toISOString(),
                ...extra,
            }),
        };

        for (let i = 0; i < tokens.length; i += CHUNK) {
            try {
                const message = {
                    tokens: tokens.slice(i, i + CHUNK),
                    notification: {
                        title,
                        body,
                        ...(image ? { image } : {}),   // ✅ FCM me image
                    },
                    data,
                };

                const r = await admin.messaging().sendEachForMulticast(message);
                pushed += r.successCount;
                failed += r.failureCount;
            } catch (err) {
                console.error('broadcast FCM error:', err.message);
                failed += tokens.slice(i, i + CHUNK).length;
            }
        }
    }

    return { broadcastId, users: users.length, saved, pushed, failed };
}

module.exports = { broadcastToUsers };