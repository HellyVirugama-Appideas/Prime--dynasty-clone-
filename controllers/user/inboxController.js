// controllers/user/inboxController.js
// ✅ NEW — "Inbox" screen APIs
//
//   GET    /api/user/inbox?filter=all|rides|offers|wallet|alerts&page=1&limit=20
//   GET    /api/user/inbox/unread-count
//   POST   /api/user/inbox/read        body: { ids: ["ride:<id>", "notif:<id>", ...] }
//   POST   /api/user/inbox/read-all
//   DELETE /api/user/inbox/:id         (id = item.id jaise "ride:64f..")
//   POST   /api/user/inbox/clear
//
// Inbox 4 type ke cards dikhata hai (UI ke hisaab se):
//   ride_completed  → "Ride Completed"   (Ride model se live)
//   offer_unlocked  → "Offer Unlocked"   (active Offers se live — admin `showInInbox`)
//   price_drop      → "Price Drop Alert" (Notification doc, admin panel se broadcast)
//   wallet_topup    → "Wallet Top-up"    (Wallet 'add' completed se live)
//   general         → baaki saari stored notifications

const moment = require('moment');
const mongoose = require('mongoose');
const createError = require('http-errors');

const Notification = require('../../models/notificationModel');
const InboxState = require('../../models/inboxStateModel');
const Ride = require('../../models/rideModel');
const Wallet = require('../../models/wallet');
const Offer = require('../../models/offerModel');
const { resolveType, imageFor, toFullUrl } = require('../../utils/inboxImages');

const CUR = process.env.CURRENCY_SYMBOL || '$';   // Figma me ₹ hai to .env me CURRENCY_SYMBOL=₹
const MAX_ITEMS = 60; // har source se max itne items

// UI icon/color (app side par isi key se icon dikhao)
const TYPE_META = {
    ride_completed: { icon: 'car', color: '#16A34A', group: 'rides' },
    offer_unlocked: { icon: 'tag', color: '#16A34A', group: 'offers' },
    price_drop: { icon: 'trending_down', color: '#3B82F6', group: 'alerts' },
    wallet_topup: { icon: 'wallet', color: '#8B5CF6', group: 'wallet' },
    general: { icon: 'bell', color: '#6B7280', group: 'alerts' },
};
const FILTER_TYPES = {
    rides: ['ride_completed'],
    offers: ['offer_unlocked'],
    wallet: ['wallet_topup'],
    alerts: ['price_drop', 'general'],
};

// ------------------------------------------------------------------ helpers
function timeLabel(date) {
    const m = moment(date);
    const today = moment().startOf('day');
    const diffDays = today.diff(moment(date).startOf('day'), 'days');
    if (diffDays <= 0) return m.format('hh:mm A');
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays} days ago`;
    return m.format('DD MMM YYYY');
}

const shortAddress = addr => {
    if (!addr) return 'your destination';
    const first = String(addr).split(',')[0].trim();
    return first.length > 40 ? first.slice(0, 40) + '…' : first;
};

const money = paise => {
    const v = (Number(paise) || 0) / 100;
    return `${CUR}${Number.isInteger(v) ? v : v.toFixed(2)}`;
};

function offerBody(o) {
    if (o.description && o.description.trim()) {
        return /code/i.test(o.description) ? o.description.trim() : `${o.description.trim()} Use code: ${o.code}`;
    }
    const d = o.offerType === 'progress'
        ? `Earn ${CUR}${o.rewardValue || o.discountValue} bonus`
        : (o.discountType === 'flat' ? `Flat ${CUR}${o.discountValue} OFF` : `${o.discountValue}% OFF`);
    const rides = o.usageLimitPerUser > 1 ? `${o.usageLimitPerUser} rides` : 'ride';   // "Flat ₹50 OFF on your next 3 rides. Use code: AI50"
    return o.offerType === 'progress' ? `${d} — ${o.title}` : `${d} on your next ${rides}. Use code: ${o.code}`;
}

async function getState(userId) {
    let st = await InboxState.findOne({ userId });
    if (!st) st = await InboxState.create({ userId });
    return st;
}

// Saare sources se items banata hai (sorted, newest first) — read/deleted state ke saath
async function buildInbox(userId) {
    const st = await getState(userId);
    const readSet = new Set(st.readKeys);
    const deletedSet = new Set(st.deletedKeys);
    const readAllAt = st.readAllAt ? new Date(st.readAllAt) : null;
    const now = new Date();

    const [rides, topups, offers, notifs] = await Promise.all([
        Ride.find({ user: userId, status: 'Completed' })
            .select('endAddress completedAt createdAt price')
            .sort({ completedAt: -1, createdAt: -1 })
            .limit(MAX_ITEMS)
            .lean(),
        Wallet.find({ userId, type: 'add', status: 'completed' })
            .select('amount createdAt description')
            .sort({ createdAt: -1 })
            .limit(MAX_ITEMS)
            .lean(),
        Offer.find({
            isDeleted: false,
            isActive: true,
            showInInbox: { $ne: false },
            validFrom: { $lte: now },
            validTo: { $gte: now },
        }).sort({ validFrom: -1 }).limit(MAX_ITEMS).lean(),
        Notification.find({
            user: userId,
            isDeleted: { $ne: true },
            type: { $nin: ['chat_message'] },
        }).sort({ createdAt: -1 }).limit(MAX_ITEMS).lean(),
    ]);

    const items = [];

    rides.forEach(r => {
        const at = r.completedAt || r.createdAt;
        items.push({
            key: `ride:${r._id}`, type: 'ride_completed', title: 'Ride Completed',
            body: `Your ride to ${shortAddress(r.endAddress)} was completed. Thanks!`,
            at, ref: { rideId: r._id },
        });
    });

    topups.forEach(w => {
        items.push({
            key: `wallet:${w._id}`, type: 'wallet_topup', title: 'Wallet Top-up',
            body: `You have added ${money(w.amount)} to your wallet.`,
            at: w.createdAt, ref: { walletId: w._id, amount: (w.amount || 0) / 100 },
        });
    });

    offers.forEach(o => {
        items.push({
            key: `offer:${o._id}`, type: 'offer_unlocked', title: 'Offer Unlocked',
            body: offerBody(o),
            at: o.validFrom > o.createdAt ? o.validFrom : o.createdAt,
            ref: { offerId: o._id, code: o.code },
        });
    });

    notifs.forEach(n => {
        const type = TYPE_META[n.type] ? n.type : 'general';
        // purane "Ride Completed" push docs derived ride card ke saath duplicate na ho
        if (type === 'general' && /^ride completed$/i.test(String(n.title || '').trim())) return;
        items.push({
            key: `notif:${n._id}`, type, title: n.title, body: n.body,
            at: n.createdAt,
            ref: { offerId: n.offer || null, rideId: n.ride || null, bookingId: n.bookingId || null },
            storedRead: !!n.isRead,
        });
    });

    // 🔍 DEBUG — har source se kitne items mile aur kitne user ne delete/clear karke hide kiye
    const sources = {
        rides: rides.length,
        wallet: topups.length,
        offers: offers.length,
        alerts: notifs.length,
        hiddenByDelete: items.filter(i => deletedSet.has(i.key)).length,
    };
    console.log(`📥 [INBOX] user ${userId} | rides: ${sources.rides} | wallet top-ups: ${sources.wallet} | offers: ${sources.offers} | alerts/notifications: ${sources.alerts} | hidden (deleted/cleared): ${sources.hiddenByDelete}`);

    const result = items
        .filter(i => !deletedSet.has(i.key))
        .sort((a, b) => new Date(b.at) - new Date(a.at))
        .map(i => {
            const meta = TYPE_META[i.type] || TYPE_META.general;
            const isRead =
                i.storedRead === true ||
                readSet.has(i.key) ||
                (readAllAt && new Date(i.at) <= readAllAt);

            const imageType = resolveType(i.type, i.title);


            return {
                id: i.key,
                type: i.type,
                group: meta.group,
                icon: meta.icon,
                color: meta.color,
                image: toFullUrl(imageFor(imageType)),  

                title: i.title,
                body: i.body,
                createdAt: i.at,
                timeLabel: timeLabel(i.at),
                isRead: !!isRead,
                ref: i.ref || {},
            };
        });
    result.sources = sources;
    return result;
}

// ------------------------------------------------------------------ GET /inbox
exports.getInbox = async (req, res, next) => {
    try {
        const userId = req.user._id;
        const filter = FILTER_TYPES[req.query.filter] ? req.query.filter : 'all';
        const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
        const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), 50);
        const onlyUnread = req.query.unread === 'true' || req.query.unread === '1';

        let items = await buildInbox(userId);
        const sources = items.sources;
        const unreadCount = items.filter(i => !i.isRead).length;

        // ✅ type ke hisaab se kitne items (page se pehle) — app / testing me dikhane ke liye
        const byType = items.reduce((acc, i) => { acc[i.type] = (acc[i.type] || 0) + 1; return acc; }, {});

        if (filter !== 'all') items = items.filter(i => FILTER_TYPES[filter].includes(i.type));
        if (onlyUnread) items = items.filter(i => !i.isRead);

        const total = items.length;
        const data = items.slice((page - 1) * limit, page * limit);

        res.json({
            code: '1',
            message: req.t ? req.t('success') : 'success',
            unreadCount,
            counts: { total, byType, sources },   // 🔍 kaun sa type kitna hai (ride_completed, offer_unlocked, price_drop, wallet_topup)
            items: data,
            pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1, hasMore: page * limit < total },
        });
    } catch (error) {
        next(error);
    }
};

// ------------------------------------------------------------------ GET /inbox/unread-count
exports.getUnreadCount = async (req, res, next) => {
    try {
        const items = await buildInbox(req.user._id);
        res.json({ code: '1', unreadCount: items.filter(i => !i.isRead).length });
    } catch (error) {
        next(error);
    }
};

// ------------------------------------------------------------------ POST /inbox/read
exports.markRead = async (req, res, next) => {
    try {
        const userId = req.user._id;
        const ids = Array.isArray(req.body.ids) ? req.body.ids : (req.body.id ? [req.body.id] : []);
        if (!ids.length) return next(createError.BadRequest('ids is required.'));

        const notifIds = [];
        const derivedKeys = [];
        ids.forEach(k => {
            const key = String(k);
            if (key.startsWith('notif:')) {
                const oid = key.slice(6);
                if (mongoose.Types.ObjectId.isValid(oid)) notifIds.push(oid);
            } else derivedKeys.push(key);
        });

        if (notifIds.length) {
            await Notification.updateMany({ _id: { $in: notifIds }, user: userId }, { $set: { isRead: true } });
        }
        if (derivedKeys.length) {
            const st = await getState(userId);
            st.readKeys = Array.from(new Set([...st.readKeys, ...derivedKeys])).slice(-1000);
            await st.save();
        }

        const items = await buildInbox(userId);
        res.json({ code: '1', message: 'Marked as read', unreadCount: items.filter(i => !i.isRead).length });
    } catch (error) {
        next(error);
    }
};

// ------------------------------------------------------------------ POST /inbox/read-all
exports.markAllRead = async (req, res, next) => {
    try {
        const userId = req.user._id;
        await Notification.updateMany({ user: userId, isRead: { $ne: true } }, { $set: { isRead: true } });
        const st = await getState(userId);
        st.readAllAt = new Date();
        st.readKeys = [];
        await st.save();
        res.json({ code: '1', message: 'All marked as read', unreadCount: 0 });
    } catch (error) {
        next(error);
    }
};

// ------------------------------------------------------------------ DELETE /inbox/:id
exports.deleteItem = async (req, res, next) => {
    try {
        const userId = req.user._id;
        const key = String(req.params.id || '');
        if (!key) return next(createError.BadRequest('id is required.'));

        if (key.startsWith('notif:')) {
            const oid = key.slice(6);
            if (!mongoose.Types.ObjectId.isValid(oid)) return next(createError.BadRequest('Invalid id.'));
            await Notification.updateOne({ _id: oid, user: userId }, { $set: { isDeleted: true } });
        } else {
            const st = await getState(userId);
            st.deletedKeys = Array.from(new Set([...st.deletedKeys, key])).slice(-2000);
            await st.save();
        }
        res.json({ code: '1', message: 'Deleted' });
    } catch (error) {
        next(error);
    }
};

// ------------------------------------------------------------------ POST /inbox/clear
exports.clearInbox = async (req, res, next) => {
    try {
        const userId = req.user._id;
        const items = await buildInbox(userId);
        const derived = items.filter(i => !i.id.startsWith('notif:')).map(i => i.id);

        await Notification.updateMany({ user: userId }, { $set: { isDeleted: true } });
        if (derived.length) {
            const st = await getState(userId);
            st.deletedKeys = Array.from(new Set([...st.deletedKeys, ...derived])).slice(-2000);
            await st.save();
        }
        res.json({ code: '1', message: 'Inbox cleared' });
    } catch (error) {
        next(error);
    }
};

// ------------------------------------------------------------------ POST /inbox/restore
// Ride Completed / Wallet Top-up / Offer Unlocked jo pehle delete ya clear ho gaye the, unhe wapas dikhao
exports.restoreInbox = async (req, res, next) => {
    try {
        const st = await getState(req.user._id);
        const restored = st.deletedKeys.length;
        st.deletedKeys = [];
        await st.save();
        res.json({ code: '1', message: 'Inbox restored', restored });
    } catch (error) {
        next(error);
    }
};