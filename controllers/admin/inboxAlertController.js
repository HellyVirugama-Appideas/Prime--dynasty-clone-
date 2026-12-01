
const path = require('path');
const fs = require('fs');
const multer = require('multer');

const Notification = require('../../models/notificationModel');
const { broadcastToUsers } = require('../../utils/broadcastNotification');

// ======================================================
// MULTER SETUP
// ======================================================

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        const dir = path.join(
            __dirname,
            '../../public/uploads/inbox'
        );

        if (!fs.existsSync(dir)) {
            fs.mkdirSync(dir, { recursive: true });
        }

        cb(null, dir);
    },

    filename: (req, file, cb) => {
        const unique =
            Date.now() + '-' + Math.round(Math.random() * 1e9);

        cb(
            null,
            unique + path.extname(file.originalname).toLowerCase()
        );
    }
});

const upload = multer({
    storage,

    limits: {
        fileSize: 5 * 1024 * 1024
    },

    fileFilter: (req, file, cb) => {
        const allowed = /jpeg|jpg|png|webp|gif/;

        const ext = allowed.test(
            path.extname(file.originalname).toLowerCase()
        );

        const mime = allowed.test(file.mimetype);

        if (ext && mime) {
            return cb(null, true);
        }

        cb(
            new Error('Only image files are allowed (jpg, png, webp, gif)')
        );
    }
});

exports.uploadImage = upload.single('image');

// ======================================================
// RENDER ADMIN INBOX ALERTS
// ======================================================

const render = async (res, extra = {}) => {
    const history = await Notification.aggregate([
        {
            $match: {
                'meta.broadcast': true,
                'meta.broadcastId': { $exists: true, $ne: null },
                isDeleted: { $ne: true }
            }
        },

        {
            $sort: {
                createdAt: -1
            }
        },

        {
            $group: {
                _id: '$meta.broadcastId',

                title: {
                    $first: '$title'
                },

                body: {
                    $first: '$body'
                },

                type: {
                    $first: '$type'
                },

                image: {
                    $first: '$image'
                },

                createdAt: {
                    $max: '$createdAt'
                },

                recipients: {
                    $sum: 1
                },

                readCount: {
                    $sum: {
                        $cond: ['$isRead', 1, 0]
                    }
                }
            }
        },

        {
            $sort: {
                createdAt: -1
            }
        },

        {
            $limit: 30
        }
    ]);

    res.render('inboxAlerts', {
        title: 'Inbox Alerts',
        history,
        formData: {},
        ...extra
    });
};

// ======================================================
// GET /admin/inbox-alerts
// ======================================================

exports.listAlerts = async (req, res) => {
    try {
        await render(res);

    } catch (error) {
        console.error('listAlerts Error:', error);

        req.flash(
            'error',
            'Something went wrong while loading alerts.'
        );

        res.redirect('/admin');
    }
};

// ======================================================
// POST /admin/inbox-alerts/send
// ======================================================

exports.sendAlert = async (req, res) => {
    try {
        const { title, body, type, sendPush } = req.body;

        if (
            !title ||
            !title.trim() ||
            !body ||
            !body.trim() ||
            !type ||
            !type.trim()
        ) {
            req.flash(
                'error',
                'Type, title and message are required.'
            );

            return await render(res, {
                formData: req.body
            });
        }

        let imageUrl = null;

        if (req.file) {
            imageUrl = `/uploads/inbox/${req.file.filename}`;
        }

        const r = await broadcastToUsers({
            title: title.trim(),
            body: body.trim(),
            type: type.trim(),
            image: imageUrl,
            saveInbox: true,
            sendPush:
                sendPush === 'on' ||
                sendPush === 'true'
        });

        req.flash(
            'success',
            `Alert sent to ${r.saved} users (push delivered: ${r.pushed}, failed: ${r.failed}).`
        );

        return res.redirect('/admin/inbox-alerts');

    } catch (error) {
        console.error('sendAlert Error:', error);

        req.flash(
            'error',
            error.message || 'Failed to send alert.'
        );

        return res.redirect('/admin/inbox-alerts');
    }
};

// ======================================================
// POST /admin/inbox-alerts/delete/:broadcastId
// ======================================================

exports.deleteAlert = async (req, res) => {
    try {
        const { broadcastId } = req.params;

        if (!broadcastId) {
            req.flash('error', 'Invalid alert ID.');
            return res.redirect('/admin/inbox-alerts');
        }

        const result = await Notification.updateMany(
            {
                'meta.broadcast': true,
                'meta.broadcastId': broadcastId
            },
            {
                $set: {
                    isDeleted: true
                }
            }
        );

        if (!result.matchedCount) {
            req.flash('error', 'Alert not found.');
            return res.redirect('/admin/inbox-alerts');
        }

        req.flash(
            'success',
            'Alert removed from all users inboxes.'
        );

        return res.redirect('/admin/inbox-alerts');

    } catch (error) {
        console.error('deleteAlert Error:', error);

        req.flash(
            'error',
            'Failed to delete alert.'
        );

        return res.redirect('/admin/inbox-alerts');
    }
};
