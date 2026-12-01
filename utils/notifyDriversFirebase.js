// utils/notifyDriversFirebase.js
// book_ride ke time paas ke drivers ko FCM push bhejta hai.
// (Notification ka data/text pehle jaisa hi hai — isme sirf DEBUG LOGS add kiye hain)
const { sendRideNotification } = require('./sendNotification');
const Driver = require('../models/driverModel');

// false kar do to logs band ho jayenge (ya .env me NOTIFY_DEBUG=false)
const DEBUG = process.env.NOTIFY_DEBUG !== 'false';
const log = (...a) => { if (DEBUG) console.log(...a); };

module.exports = async function notifyDrivers(drivers, ride, user) {
    log('\n==================== 🔔 NOTIFY DRIVERS (FCM) ====================');
    log(`rideId      : ${ride && ride._id}`);
    log(`rider       : ${user && user.id} (${user && user.name})`);
    log(`drivers list: ${drivers.length}`);

    const result = { sent: 0, skipped: 0, failed: 0 };

    const notifyDriver = async (driverId, distance, time, payload) => {
        log(`\n--- Driver ${driverId} | distance: ${distance} | time: ${time}`);
        try {
            const driver = await Driver.findById(driverId);

            if (!driver) {
                log('   ⏭️  SKIP → driver DB me nahi mila');
                result.skipped++;
                return false;
            }
            if (driver.isHandlingRequest) {
                log('   ⏭️  SKIP → driver already ek request handle kar raha hai (isHandlingRequest = true)');
                result.skipped++;
                return false;
            }

            const registrationToken = driver.fcmToken;
            if (!registrationToken) {
                log('   ⏭️  SKIP → driver ka fcmToken nahi hai');
                result.skipped++;
                return false;
            }

            // ---- Jo data FCM me jayega: book_ride ka shared payload (socket + response me bhi yahi) ----
            const notificationData = payload || {
                driverId: driverId,
                userId: user.id,
                ride: ride,
                rideId: ride._id,
                distance: distance,
                time: time,
                title: 'New Ride Request',
                body: `You have a new ride request ${distance} (${time}).`,
                driver: driverId,
            };

            log(`   📱 FCM token : ${registrationToken.slice(0, 12)}...${registrationToken.slice(-6)}`);
            log(`   📝 title     : ${notificationData.title}`);
            log(`   📝 body      : ${notificationData.body}`);
            log(`   📦 data keys : ${Object.keys(notificationData).filter(k => k !== 'title' && k !== 'body').join(', ')}`);
            log(`   📏 data size : ${Buffer.byteLength(JSON.stringify(notificationData))} bytes (FCM limit 4096)`);

            await sendRideNotification(registrationToken, notificationData);

            log('   ✅ SENT');
            result.sent++;
            return true;
        } catch (error) {
            result.failed++;
            console.error(`   ❌ FAILED → ${error.code || ''} ${error.message}`);
            return false;
        }
    };

    for (const driver of drivers) {
        await notifyDriver(driver.id, driver.distance, driver.time, driver.payload);
    }

    log(`\n📊 RESULT → sent: ${result.sent}, skipped: ${result.skipped}, failed: ${result.failed}`);
    log('=================================================================\n');

    return false;
};