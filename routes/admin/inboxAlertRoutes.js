// routes/admin/inboxAlertRoutes.js
const router = require('express').Router();
const inboxAlertController = require('../../controllers/admin/inboxAlertController');

router.get('/inbox-alerts', inboxAlertController.listAlerts);

router.post(
    '/inbox-alerts/send',
    inboxAlertController.uploadImage,
    inboxAlertController.sendAlert
);

router.post('/inbox-alerts/delete/:broadcastId', inboxAlertController.deleteAlert);

module.exports = router;