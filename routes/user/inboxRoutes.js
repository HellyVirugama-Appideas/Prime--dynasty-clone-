// routes/user/inboxRoutes.js  ✅ NEW
const router = require('express').Router();
const { checkUser } = require('../../controllers/user/authController');
const inbox = require('../../controllers/user/inboxController');

router.get('/inbox', checkUser, inbox.getInbox);
router.get('/inbox/unread-count', checkUser, inbox.getUnreadCount);
router.post('/inbox/read', checkUser, inbox.markRead);
router.post('/inbox/read-all', checkUser, inbox.markAllRead);
router.post('/inbox/clear', checkUser, inbox.clearInbox);
router.post('/inbox/restore', checkUser, inbox.restoreInbox);   // delete/clear kiye hue cards wapas
router.delete('/inbox/:id', checkUser, inbox.deleteItem);

module.exports = router;