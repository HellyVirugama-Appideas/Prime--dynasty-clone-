// utils/withdrawalNotify.js
// Admin withdrawal request ko Completed / Rejected (ya Stripe Failed) kare to DRIVER ko notification:
//   - driver ki notification list me save (hamesha, FCM token ho ya na ho)
//   - FCM push (token ho to)
//   - socket event 'withdrawalUpdate'
//   type: withdrawal_completed | withdrawal_rejected | withdrawal_failed
const Driver = require('../models/driverModel');
const Notification = require('../models/notificationModel');
const { sendNotification } = require('./sendNotification');

const CUR = process.env.CURRENCY_SYMBOL || '$';
const money = cents => `${CUR}${(Number(cents || 0) / 100).toFixed(2)}`;

const buildContent = (status, w, reason) => {
    const amount = money(w.amount);
    if (status === 'completed') {
        return {
            type: 'withdrawal_completed',
            title: 'Withdrawal Completed',
            body: `Your withdrawal of ${amount} has been completed. ${money(w.netAmount)} has been sent to your account.`,
        };
    }
    if (status === 'rejected') {
        return {
            type: 'withdrawal_rejected',
            title: 'Withdrawal Rejected',
            body: `Your withdrawal request of ${amount} was rejected${reason ? `: ${reason}` : '.'} The amount remains in your wallet.`,
        };
    }
    return {
        type: 'withdrawal_failed',
        title: 'Withdrawal Failed',
        body: `Your withdrawal of ${amount} could not be processed. The amount remains in your wallet. Please try again or contact support.`,
    };
};

async function notifyDriverWithdrawal({ driverId, withdrawal, status, reason = '' }) {
    if (!driverId || !withdrawal) return { saved: false, fcm: false, socket: false };

    const { type, title, body } = buildContent(status, withdrawal, reason);
    const meta = {
        withdrawalId: String(withdrawal._id),
        status,
        amount: Number(withdrawal.amount || 0) / 100,
        netAmount: Number(withdrawal.netAmount || 0) / 100,
        processingFee: Number(withdrawal.processingFee || 0) / 100,
        reason: reason || null,
        currency: CUR,
    };

    const result = { saved: false, fcm: false, socket: false };
    const driver = await Driver.findById(driverId).select('fcmToken');

    if (driver && driver.fcmToken) {
        try {
            // sendNotification pehle Notification save karta he, phir FCM bhejta he
            await sendNotification(driver.fcmToken, {
                driver: driverId,
                title,
                body,
                type,
                meta,
                withdrawalId: meta.withdrawalId,
                status,
                amount: meta.amount,
                timestamp: new Date().toISOString(),
            });
            result.saved = true;
            result.fcm = true;
        } catch (e) {
            // FCM fail hua (token expire etc.) - DB record already ban chuka hoga
            console.error('Withdrawal FCM failed:', e.code || e.message);
            result.saved = true;
        }
    } else {
        await Notification.create({ driver: driverId, title, body, type, meta });
        result.saved = true;
    }

    try {
        if (global.io) {
            global.io.to(String(driverId)).emit('withdrawalUpdate', {
                title,
                message: body,
                type,
                ...meta,
                timestamp: new Date().toISOString(),
            });
            result.socket = true;
        }
    } catch (e) {
        console.error('Withdrawal socket notify failed:', e.message);
    }

    return result;
}

module.exports = { notifyDriverWithdrawal };