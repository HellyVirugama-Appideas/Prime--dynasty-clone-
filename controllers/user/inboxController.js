
const moment = require('moment');
const mongoose = require('mongoose');
const createError = require('http-errors');

const Notification = require('../../models/notificationModel');
const InboxState = require('../../models/inboxStateModel');

// UI grouping metadata
// Notification title, body, image and type MongoDB se aayenge.
const TYPE_META = {
    ride_completed: {
        icon: 'car',
        color: '#16A34A',
        group: 'rides'
    },
    offer_unlocked: {
        icon: 'tag',
        color: '#16A34A',
        group: 'offers'
    },
    price_drop: {
        icon: 'trending_down',
        color: '#3B82F6',
        group: 'alerts'
    },
    wallet_topup: {
        icon: 'wallet',
        color: '#8B5CF6',
        group: 'wallet'
    },
    general: {
        icon: 'bell',
        color: '#6B7280',
        group: 'alerts'
    }
};

function getTypeMeta(type) {
    return TYPE_META[type] || TYPE_META.general;
}

function timeLabel(date) {
    const m = moment(date);
    const today = moment().startOf('day');
    const diffDays = today.diff(moment(date).startOf('day'), 'days');

    if (diffDays <= 0) return m.format('hh:mm A');
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays} days ago`;

    return m.format('DD MMM YYYY');
}

async function getState(userId) {
    let st = await InboxState.findOne({ userId });

    if (!st) {
        st = await InboxState.create({ userId });
    }

    return st;
}

// ======================================================
// BUILD INBOX
// Only Admin-created broadcast notifications
// ======================================================

async function buildInbox(userId) {
    const st = await getState(userId);

    const readSet = new Set(st.readKeys || []);
    const deletedSet = new Set(st.deletedKeys || []);

    const readAllAt = st.readAllAt
        ? new Date(st.readAllAt)
        : null;

    const notifications = await Notification.find({
        user: userId,
        'meta.broadcast': true,
        isDeleted: { $ne: true }
    })
        .sort({ createdAt: -1 })
        .lean();

    return notifications
        .map(n => {
            const key = `notif:${n._id}`;
            const meta = getTypeMeta(n.type);

            const isRead =
                n.isRead === true ||
                readSet.has(key) ||
                (
                    readAllAt &&
                    new Date(n.createdAt) <= readAllAt
                );

            return {
                id: key,
                type: n.type,
                group: meta.group,
                icon: meta.icon,
                color: meta.color,

                title: n.title,
                body: n.body,
                image: n.image || null,

                createdAt: n.createdAt,
                timeLabel: timeLabel(n.createdAt),

                isRead: !!isRead,

                ref: {
                    broadcastId: n.meta?.broadcastId || null,
                    notificationId: n._id
                }
            };
        })
        .filter(item => !deletedSet.has(item.id));
}

// ======================================================
// GET INBOX
// GET /api/user/inbox
// ======================================================

exports.getInbox = async (req, res, next) => {
    try {
        const userId = req.user._id;

        const allowedFilters = [
            'all',
            'rides',
            'offers',
            'wallet',
            'alerts'
        ];

        const filter = allowedFilters.includes(req.query.filter)
            ? req.query.filter
            : 'all';

        const page = Math.max(
            parseInt(req.query.page, 10) || 1,
            1
        );

        const limit = Math.min(
            Math.max(parseInt(req.query.limit, 10) || 20, 1),
            50
        );

        const onlyUnread =
            req.query.unread === 'true' ||
            req.query.unread === '1';

        let items = await buildInbox(userId);

        const unreadCount = items.filter(
            item => !item.isRead
        ).length;

        // Filter dynamically using group
        if (filter !== 'all') {
            items = items.filter(
                item => item.group === filter
            );
        }

        if (onlyUnread) {
            items = items.filter(
                item => !item.isRead
            );
        }

        const total = items.length;

        const data = items.slice(
            (page - 1) * limit,
            page * limit
        );

        return res.json({
            code: '1',
            message: req.t
                ? req.t('success')
                : 'success',

            unreadCount,

            items: data,

            pagination: {
                page,
                limit,
                total,
                totalPages: Math.ceil(total / limit) || 1,
                hasMore: page * limit < total
            }
        });

    } catch (error) {
        next(error);
    }
};

// ======================================================
// GET UNREAD COUNT
// GET /api/user/inbox/unread-count
// ======================================================

exports.getUnreadCount = async (req, res, next) => {
    try {
        const items = await buildInbox(req.user._id);

        const unreadCount = items.filter(
            item => !item.isRead
        ).length;

        return res.json({
            code: '1',
            unreadCount
        });

    } catch (error) {
        next(error);
    }
};

// ======================================================
// MARK AS READ
// POST /api/user/inbox/read
// ======================================================

exports.markRead = async (req, res, next) => {
    try {
        const userId = req.user._id;

        const ids = Array.isArray(req.body.ids)
            ? req.body.ids
            : (req.body.id ? [req.body.id] : []);

        if (!ids.length) {
            return next(
                createError.BadRequest('ids is required.')
            );
        }

        const notifIds = ids
            .map(id => String(id))
            .filter(key => key.startsWith('notif:'))
            .map(key => key.slice(6))
            .filter(id => mongoose.Types.ObjectId.isValid(id));

        if (notifIds.length) {
            await Notification.updateMany(
                {
                    _id: { $in: notifIds },
                    user: userId,
                    'meta.broadcast': true
                },
                {
                    $set: { isRead: true }
                }
            );
        }

        const items = await buildInbox(userId);

        return res.json({
            code: '1',
            message: 'Marked as read',
            unreadCount: items.filter(
                item => !item.isRead
            ).length
        });

    } catch (error) {
        next(error);
    }
};

// ======================================================
// MARK ALL AS READ
// POST /api/user/inbox/read-all
// ======================================================

exports.markAllRead = async (req, res, next) => {
    try {
        const userId = req.user._id;

        await Notification.updateMany(
            {
                user: userId,
                'meta.broadcast': true,
                isDeleted: { $ne: true },
                isRead: { $ne: true }
            },
            {
                $set: { isRead: true }
            }
        );

        const st = await getState(userId);

        st.readAllAt = new Date();
        st.readKeys = [];

        await st.save();

        return res.json({
            code: '1',
            message: 'All marked as read',
            unreadCount: 0
        });

    } catch (error) {
        next(error);
    }
};

// ======================================================
// DELETE SINGLE INBOX ITEM
// DELETE /api/user/inbox/:id
// ======================================================

exports.deleteItem = async (req, res, next) => {
    try {
        const userId = req.user._id;
        const key = String(req.params.id || '');

        if (!key.startsWith('notif:')) {
            return next(
                createError.BadRequest('Invalid notification id.')
            );
        }

        const oid = key.slice(6);

        if (!mongoose.Types.ObjectId.isValid(oid)) {
            return next(
                createError.BadRequest('Invalid id.')
            );
        }

        const result = await Notification.updateOne(
            {
                _id: oid,
                user: userId,
                'meta.broadcast': true
            },
            {
                $set: { isDeleted: true }
            }
        );

        if (!result.matchedCount) {
            return next(
                createError.NotFound('Notification not found.')
            );
        }

        return res.json({
            code: '1',
            message: 'Deleted'
        });

    } catch (error) {
        next(error);
    }
};

// ======================================================
// CLEAR INBOX
// POST /api/user/inbox/clear
// ======================================================

exports.clearInbox = async (req, res, next) => {
    try {
        const userId = req.user._id;

        await Notification.updateMany(
            {
                user: userId,
                'meta.broadcast': true,
                isDeleted: { $ne: true }
            },
            {
                $set: { isDeleted: true }
            }
        );

        const st = await getState(userId);

        st.deletedKeys = [];
        st.readKeys = [];
        st.readAllAt = new Date();

        await st.save();

        return res.json({
            code: '1',
            message: 'Inbox cleared'
        });

    } catch (error) {
        next(error);
    }
};
