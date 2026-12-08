// utils/paymentNotify.js  ✅ NEW
// User ki payment / tip successful hone par DRIVER ko notification (FCM + socket).
//   payment  → type: 'payment_success'
//   tip      → type: 'tip_received'
const Driver = require('../models/driverModel');
const { sendNotification } = require('./sendNotification');

console.log('📦 utils/paymentNotify.js loaded (debug-v2)');

const CUR = process.env.CURRENCY_SYMBOL || '$';
const money = n => `${CUR}${Number(n || 0).toFixed(2)}`;

async function pushToDriver({ driverId, title, body, data }) {
    let fcm = false;
    let socket = false;

    try {
        const driver = await Driver.findById(driverId).select('fcmToken');
        if (driver?.fcmToken) {
            // `driver` key → driver ki notification list me bhi save hoti hai (sendNotification Notification.create karta hai)
            const payload = { driver: driverId, title, body, ...data };
            console.log('   ➡️  [paymentNotify] sendNotification ko bheja ja raha hai | type =', payload.type, '| keys:', Object.keys(payload).join(', '));
            await sendNotification(driver.fcmToken, payload);
            fcm = true;
        } else {
            console.log('⚠️ Driver FCM token not found → push skip (driver:', String(driverId), ')');
        }
    } catch (e) {
        console.error('❌ Driver payment notification (FCM) failed:', e.code || '', e.message);
    }

    try {
        if (global.io) {
            const event = data.type === 'tip_received' ? 'tipReceived' : 'paymentSuccess';
            global.io.to(String(driverId)).emit(event, { title, message: body, ...data, timestamp: new Date().toISOString() });
            socket = true;
        }
    } catch (e) {
        console.error('❌ Driver payment notification (socket) failed:', e.message);
    }

    return { fcm, socket };
}

// Ride payment successful (wallet / cash / card) — tip (agar diya ho) isi notification me
async function notifyDriverPaymentSuccess({ driverId, rideId, userName, amount, tip = 0, method }) {
    if (!driverId) return { fcm: false, socket: false };
    const total = Number(amount) + Number(tip || 0);
    console.log(`💰 [PAYMENT SUCCESS → DRIVER] driver: ${driverId} | ride: ${rideId} | fare ${money(amount)} | tip ${money(tip)} | total ${money(total)} | ${method}`);
    return pushToDriver({
        driverId,
        title: 'Payment Received',
        body: tip > 0
            ? `${userName || 'Rider'} paid ${money(amount)} for the ride + ${money(tip)} tip (total ${money(total)}).`
            : `${userName || 'Rider'} paid ${money(amount)} for the ride.`,
        data: {
            type: 'payment_success',
            rideId: String(rideId),
            amount: Number(amount),            // simple amount (fare)
            tipAmount: Number(tip || 0),       // tip alag
            totalAmount: Number(total.toFixed(2)),  // amount + tip
            currency: CUR,
            paymentMethod: method,
        },
    });
}

// Tip mila
async function notifyDriverTip({ driverId, rideId, userName, amount, method }) {
    if (!driverId) return { fcm: false, socket: false };
    console.log(`🎁 [TIP → DRIVER] driver: ${driverId} | ride: ${rideId} | ${money(amount)} | ${method}`);
    return pushToDriver({
        driverId,
        title: 'Tip Received',
        body: `${userName || 'Rider'} gave you a ${money(amount)} tip${method === 'cash' ? ' (cash)' : ''}. Thank you for the great ride!`,
        data: {
            type: 'tip_received',
            rideId: String(rideId),
            amount: Number(amount),
            currency: CUR,
            paymentMethod: method,
        },
    });
}

module.exports = { notifyDriverPaymentSuccess, notifyDriverTip };