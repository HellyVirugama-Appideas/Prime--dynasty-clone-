// const createError = require('http-errors');
// const multilingual = require('../../utils/multilingual');
// const { sendRideNotification } = require('../../utils/sendNotification');
// const generateCode = require('../../utils/generateCode');

// const Ride = require('../../models/rideModel');
// const RideReq = require('../../models/rideReqModel');
// const Driver = require('../../models/driverModel');
// const User = require('../../models/userModel');
// const Transaction = require("../../models/transaction")
// const Offer = require('../../models/offerModel');
// const UserOfferProgress = require('../../models/userOfferProgressModel');
// const geolib = require('geolib');

// const FareConfig = require('../../models/fareConfigModel');
// const { calculateFare, getActiveFareConfig } = require('../../utils/fareEngine');
// const { autoApplyProgressRewards } = require('../../utils/rewardAutoApply');
// const { applyReferralReward } = require('../../utils/referralReward');
// const { processRideCompletion } = require('../../utils/Incentiveservice');


// // exports.getRides = async (req, res, next) => {
// //     try {
// //         const rides = await Ride.find({ driver: req.driver.id })
// //             .populate('user', 'name profile phone')
// //             .select('-driver -__v -otp')
// //             .sort('-_id');

// //         const updatedRides = await Promise.all(
// //             rides.map(async (ride) => {

// //                 const transaction = await Transaction.findOne({
// //                     rideId: ride._id
// //                 }).sort({ createdAt: -1 });

// //                 return {
// //                     ...ride.toObject(),

// //                     driverId: req.driver.id,

// //                     // ✅ payment
// //                     paymentMethod: transaction?.source || transaction?.paymentMethod || transaction?.method || null,
// //                     paymentStatus: transaction?.status || null,
// //                     amount: transaction?.amount || null,

// //                     // 🔥 ONLY upcoming rides ke liye
// //                     scheduledTime: ride.status?.toLowerCase() === "upcoming"
// //                         ? ride.scheduleTime
// //                         : null
// //                 };
// //             })
// //         );

// //         res.json({
// //             code: '1',
// //             message: req.t('success'),
// //             rides: updatedRides
// //         });

// //     } catch (error) {
// //         next(error);
// //     }
// // };

// // const getRideFareDetails = async (doc, fareConfig) => {
// //     let baseFare = Number(doc.baseFare) || 0;
// //     let distanceCharge = Number(doc.distanceCharge) || 0;
// //     let platformFee = Number(doc.platformFee) || 0;
// //     let surgeCharge = Number(doc.surgeCharge) || 0;
// //     let total = Number(doc.estimatedTotal) || 0;
// //     let tripType = doc.tripType || null;
// //     let distanceKm = null;

// //     const coords = [doc.pickupLat, doc.pickupLng, doc.endLat, doc.endLng].map(Number);
// //     const hasCoords = coords.every((n) => Number.isFinite(n) && n !== 0);

// //     if (hasCoords) {
// //         distanceKm = Number(
// //             (
// //                 geolib.getDistance(
// //                     { latitude: coords[0], longitude: coords[1] },
// //                     { latitude: coords[2], longitude: coords[3] }
// //                 ) / 1000
// //             ).toFixed(2)
// //         );
// //     }

// //     if (!total && hasCoords) {
// //         const cfg = fareConfig || (await getActiveFareConfig(FareConfig));
// //         const f = calculateFare({ distanceKm, fareConfig: cfg });
// //         ({ baseFare, distanceCharge, platformFee, surgeCharge } = f);
// //         total = f.estimatedTotal;
// //         tripType = tripType || f.tripType;
// //     }

// //     if (!total) total = Number(doc.price) || 0;

// //     return {
// //         tripType,
// //         distanceKm,
// //         baseFare,
// //         distanceCharge,
// //         platformFee,
// //         surgeCharge,
// //         total,
// //         currency: '₹',
// //     };
// // };

// const getRideFareDetails = async (doc, fareConfig) => {
//     let baseFare = Number(doc.baseFare) || 0;
//     let distanceCharge = Number(doc.distanceCharge) || 0;
//     let platformFee = Number(doc.platformFee) || 0;
//     let surgeCharge = Number(doc.surgeCharge) || 0;
//     let total = Number(doc.estimatedTotal) || 0;
//     let tripType = doc.tripType || null;
//     let distanceKm = null;

//     const coords = [doc.pickupLat, doc.pickupLng, doc.endLat, doc.endLng].map(Number);
//     const hasCoords = coords.every((n) => Number.isFinite(n) && n !== 0);

//     if (hasCoords) {
//         distanceKm = Number(
//             (
//                 geolib.getDistance(
//                     { latitude: coords[0], longitude: coords[1] },
//                     { latitude: coords[2], longitude: coords[3] }
//                 ) / 1000
//             ).toFixed(2)
//         );
//     }

//     if (!total && hasCoords) {
//         const cfg = fareConfig || (await getActiveFareConfig(FareConfig));
//         const f = calculateFare({ distanceKm, fareConfig: cfg });
//         ({ baseFare, distanceCharge, platformFee, surgeCharge } = f);
//         total = f.estimatedTotal;
//         tripType = tripType || f.tripType;
//     }

//     if (!total) total = Number(doc.price) || 0;

//     return {
//         tripType,
//         distanceKm,
//         baseFare,
//         distanceCharge,
//         platformFee,
//         surgeCharge,
//         total,
//         currency: '₹',
//     };
// };

// const ACT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
// const ACT_DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

// // Date -> { y, mo, d, h, mi, wd } (tz minutes ho to us timezone me, warna server local)
// const actParts = (date, tz) => {
//     if (tz !== null) {
//         const x = new Date(date.getTime() + tz * 60000);
//         return {
//             y: x.getUTCFullYear(), mo: x.getUTCMonth(), d: x.getUTCDate(),
//             h: x.getUTCHours(), mi: x.getUTCMinutes(), wd: x.getUTCDay(),
//         };
//     }
//     return {
//         y: date.getFullYear(), mo: date.getMonth(), d: date.getDate(),
//         h: date.getHours(), mi: date.getMinutes(), wd: date.getDay(),
//     };
// };

// const actPad = (n) => String(n).padStart(2, '0');
// const actDateKey = (p) => `${p.y}-${actPad(p.mo + 1)}-${actPad(p.d)}`;

// // 14:05 -> "2:05 pm"
// const actTime = (p) => {
//     const h12 = p.h % 12 === 0 ? 12 : p.h % 12;
//     return `${h12}:${actPad(p.mi)} ${p.h >= 12 ? 'pm' : 'am'}`;
// };

// // "33 min 45 sec" / "1 hr 5 mins" / "00:45:10" / "45" (minutes) -> seconds
// const actDurationSeconds = (value) => {
//     if (value === undefined || value === null) return 0;
//     const str = String(value).toLowerCase().trim();
//     if (!str) return 0;

//     const clock = str.match(/^(\d+):(\d{1,2})(?::(\d{1,2}))?$/);
//     if (clock) {
//         return clock[3] !== undefined
//             ? Number(clock[1]) * 3600 + Number(clock[2]) * 60 + Number(clock[3])
//             : Number(clock[1]) * 60 + Number(clock[2]);
//     }

//     const h = str.match(/(\d+(?:\.\d+)?)\s*(?:h|hr|hrs|hour|hours)\b/);
//     const m = str.match(/(\d+(?:\.\d+)?)\s*(?:m|min|mins|minute|minutes)\b/);
//     const s = str.match(/(\d+(?:\.\d+)?)\s*(?:s|sec|secs|second|seconds)\b/);
//     if (h || m || s) {
//         return Math.round(
//             (h ? parseFloat(h[1]) * 3600 : 0) +
//             (m ? parseFloat(m[1]) * 60 : 0) +
//             (s ? parseFloat(s[1]) : 0)
//         );
//     }

//     const plain = parseFloat(str); // sirf number -> minutes
//     return Number.isFinite(plain) ? Math.round(plain * 60) : 0;
// };

// // 2025 -> "33 min 45 sec" (design jaisa), 1 ghante se zyada -> "1 hr 05 min"
// const actFormatDuration = (sec) => {
//     if (!sec) return null;
//     const h = Math.floor(sec / 3600);
//     const m = Math.floor((sec % 3600) / 60);
//     const s = sec % 60;
//     return h > 0 ? `${h} hr ${actPad(m)} min` : `${actPad(m)} min ${actPad(s)} sec`;
// };

// // "6.4 km" / "3 mi" / "850 m" / "6.4" -> km
// const actDistanceKm = (value) => {
//     if (value === undefined || value === null) return null;
//     const str = String(value).toLowerCase().replace(/,/g, '');
//     const num = parseFloat(str);
//     if (!Number.isFinite(num)) return null;
//     if (/\b(mi|mile|miles)\b/.test(str)) return num * 1.609344;
//     if (/\d\s*m(?!i)\b/.test(str) && !/km/.test(str)) return num / 1000;
//     return num;
// };

// const actCapitalize = (t) => (t ? String(t).charAt(0).toUpperCase() + String(t).slice(1) : null);

// // ---------------------------------------------------------------------
// // STEP 3 — UPDATED: getRides (purane ko isse replace karo)
// // ---------------------------------------------------------------------
// exports.getRides = async (req, res, next) => {
//     try {
//         const tzRaw = req.query.tzOffset;
//         const tz =
//             tzRaw !== undefined && tzRaw !== '' && Number.isFinite(Number(tzRaw))
//                 ? Number(tzRaw)
//                 : null;

//         const rides = await Ride.find({ driver: req.driver.id })
//             .populate('user', 'name profile phone')
//             .select('-driver -__v -otp')
//             .sort('-_id');

//         // Saari rides ke transactions ek hi query me (N+1 se bachne ke liye)
//         const transactions = await Transaction.find({
//             rideId: { $in: rides.map((r) => r._id) },
//         }).sort({ createdAt: -1 });

//         const txByRide = {};
//         transactions.forEach((t) => {
//             const key = String(t.rideId);
//             if (!txByRide[key]) txByRide[key] = t; // latest transaction
//         });

//         const fareConfig = await getActiveFareConfig(FareConfig);
//         const todayKey = actDateKey(actParts(new Date(), tz));

//         const items = [];

//         for (const ride of rides) {
//             const transaction = txByRide[String(ride._id)];
//             const fare = await getRideFareDetails(ride, fareConfig);

//             // Trip date: complete hui ho to completedAt, schedule ride ho to scheduleTime, warna createdAt
//             const tripDate = new Date(
//                 ride.completedAt || (ride.isSchedule && ride.scheduleTime) || ride.createdAt || Date.now()
//             );
//             const p = actParts(tripDate, tz);
//             const dateKey = actDateKey(p);

//             const durationSeconds = actDurationSeconds(ride.time);
//             const km = actDistanceKm(ride.distance);
//             const distanceKm = km !== null ? Number(km.toFixed(1)) : fare.distanceKm;

//             const paymentMethodRaw =
//                 transaction?.source || transaction?.paymentMethod || transaction?.method || ride.paymentMethod || null;

//             const driverEarning =
//                 transaction && transaction.driverAmount
//                     ? Number((transaction.driverAmount / 100).toFixed(2))
//                     : null;

//             // ✅ Activity card + Trip Details screen ka data
//             const item = {
//                 rideId: ride.id,
//                 status: ride.status,
//                 rideStatus: ride.rideStatus,

//                 tripDate,
//                 date: dateKey,
//                 dateTitle: dateKey === todayKey
//                     ? 'Today'
//                     : `${ACT_DAYS[p.wd]}, ${ACT_MONTHS[p.mo]} ${p.d}`,
//                 tripTime: actTime(p), // "12:14 pm" (ride.time purana duration field alag rehta hai)

//                 total: fare.total,
//                 earn: fare.total,
//                 driverEarning,
//                 currency: fare.currency,

//                 duration: actFormatDuration(durationSeconds), // "33 min 45 sec"
//                 durationSeconds,
//                 distance: distanceKm !== null && distanceKm !== undefined ? `${distanceKm.toFixed(1)} km` : null, // "6.4 km"
//                 distanceKm,

//                 pickup: {
//                     address: ride.pickupAddress,
//                     latitude: Number(ride.pickupLat),
//                     longitude: Number(ride.pickupLng),
//                 },
//                 drop: {
//                     address: ride.endAddress,
//                     latitude: Number(ride.endLat),
//                     longitude: Number(ride.endLng),
//                 },

//                 user: ride.user
//                     ? {
//                         id: ride.user.id,
//                         name: ride.user.name,
//                         profile: ride.user.profile,
//                         phone: ride.user.phone,
//                     }
//                     : null,

//                 paymentMethod: actCapitalize(paymentMethodRaw), // "Cash"
//                 paymentStatus: transaction?.status || null,

//                 // Fare Details
//                 baseFare: fare.baseFare,
//                 distanceCharge: fare.distanceCharge,
//                 platformFee: fare.platformFee,
//                 surgeCharge: fare.surgeCharge,
//                 tripType: fare.tripType,
//                 fareDetails: {
//                     baseFare: fare.baseFare,
//                     distanceCharge: fare.distanceCharge,
//                     platformFee: fare.platformFee,
//                     surgeCharge: fare.surgeCharge,
//                     total: fare.total,
//                 },
//             };

//             items.push({ item, ride, transaction, tripDate });
//         }

//         // Naya trip upar (design jaisa)
//         items.sort((a, b) => b.tripDate - a.tripDate);

//         // ✅ Date-wise groups: Today, Tue Aug 9, ...
//         const groups = [];
//         const groupIndex = {};
//         items.forEach(({ item }) => {
//             if (groupIndex[item.date] === undefined) {
//                 groupIndex[item.date] = groups.length;
//                 groups.push({ date: item.date, title: item.dateTitle, rides: [] });
//             }
//             groups[groupIndex[item.date]].rides.push(item);
//         });

//         // ✅ Purani flat list (backward compatible) + naye fields
//         const updatedRides = items.map(({ item, ride, transaction }) => ({
//             ...ride.toObject(),
//             ...item,

//             driverId: req.driver.id,

//             // purane fields jaise the
//             paymentMethod: item.paymentMethod,
//             paymentStatus: transaction?.status || null,
//             amount: transaction?.amount || null,

//             scheduledTime:
//                 ride.status?.toLowerCase() === 'upcoming' ? ride.scheduleTime : null,
//         }));

//         res.json({
//             code: '1',
//             message: req.t('success'),
//             activity: groups,
//             rides: updatedRides,
//         });
//     } catch (error) {
//         next(error);
//     }
// };


// exports.verifyRideOTP = async (req, res, next) => {
//     try {
//         const ride = await Ride.findById(req.body.rideId)
//             .populate('user', 'name profile phone fcmToken')
//             .select('-driver -__v')
//             .sort('-_id');

//         if (Number(req.body.otp) !== ride.otp)
//             return next(createError.BadRequest('Invalid OTP.'));

//         // Update ride status
//         ride.rideStatus = 'start';
//         await ride.save();

//         // Notify user
//         const notificationData = {
//             code: '1',
//             title: 'Ride Status',
//             body: 'Your ride is on the way.',
//             rideId: ride._id.toString(),
//             rideStatus: ride.rideStatus,
//         };

//         await sendRideNotification(ride.user?.fcmToken, notificationData);

//         io.to(ride.user.id).emit('rideStatusNotify', {
//             rideId: ride.id,
//             rideStatus: ride.rideStatus,
//         });

//         res.json({ code: '1', message: req.t('success'), ride });
//     } catch (error) {
//         next(error);
//     }
// };

// exports.driverResponse = async (req, res, next) => {
//     try {
//         const { driverId, rideId, response, time, distance, userId } = req.body;
//         const isSchedule = req.body.isSchedule === 'true';

//         if (!driverId || !rideId || !response)
//             return next(createError.BadRequest('Invalid request data.'));

//         const driver = await Driver.findById(driverId);
//         if (!driver) return next(createError.BadRequest('Driver not found.'));

//         const ride = await RideReq.findById(rideId);
//         if (!ride) return next(createError.BadRequest('Ride not found.'));

//         const isScheduledRide = isSchedule || !!ride.scheduleTime || !!ride.scheduledDate || !!ride.isSchedule;

//         // ======================= ACCEPT =======================
//         if (response === 'accept') {

//             let rideResponse = await Ride.create({
//                 ...ride._doc,
//                 driver: driverId,
//                 time,
//                 distance,
//                 otp: generateCode(6),
//                 status: 'Upcoming',
//                 rideStatus: 'start',
//                 isSchedule: isScheduledRide,
//             });

//             if (!isSchedule)
//                 await Driver.findByIdAndUpdate(driverId, { status: 'busy' });

//             await rideResponse.populate({
//                 path: 'driver',
//                 populate: {
//                     path: 'type',
//                     select: '-__v -distanceRate -typeFor -capacity',
//                 },
//                 select: 'name profile phone plateNumber', // ✅ plateNumber add
//             });

//             await rideResponse.populate({
//                 path: 'user',
//                 select: 'name phone',
//             });

//             rideResponse = rideResponse._doc;
//             rideResponse.type = multilingual(rideResponse.driver.type, req);
//             rideResponse.driver.type = undefined;
//             rideResponse.__v = undefined;

//             // ✅ Vehicle plate number (driver ne vehicle_info me jo diya)
//             const vehiclePlateNumber = driver.plateNumber || null;

//             // User: body ka userId, nahi mila to ride me jo user he wahi
//             const user = await User.findById(userId || ride.user);

//             if (user?.fcmToken) {
//                 const notificationData = {
//                     code: '1',
//                     message: req.t('success'),
//                     title: 'Ride Accepted',
//                     body: vehiclePlateNumber
//                         ? `Your ride has been successfully booked. Vehicle: ${vehiclePlateNumber}`
//                         : 'Your ride has been successfully booked.',
//                     ride: rideResponse,                 // ride.driver.plateNumber bhi isme jayega
//                     vehiclePlateNumber,                 // ✅ top level par bhi
//                     user: userId || String(ride.user),
//                 };
//                 await sendRideNotification(user.fcmToken, notificationData);
//             } else {
//                 console.warn('[driverResponse] user ka fcmToken nahi mila, notification skip');
//             }

//             return res.json({
//                 code: '1',
//                 message: req.t('success'),
//                 distance: distance,
//                 time: time,
//                 vehiclePlateNumber,
//             });
//         }

//         // ======================= REJECT =======================
//         else if (response === 'reject') {

//             const user = await User.findById(userId || ride.user);

//             if (!user || !user.fcmToken) {
//                 return res.json({
//                     code: '0',
//                     message: 'User or FCM token not found'
//                 });
//             }

//             const notificationData = {
//                 code: '0',
//                 title: 'Ride Rejected',
//                 body: req.t('ride.fail'),
//                 user: userId || String(ride.user),
//             };

//             await sendRideNotification(user.fcmToken, notificationData);

//             return res.json({ code: '0', message: req.t('ride.rejected') });
//         }

//         else {
//             return res.json({ code: '0', message: 'Invalid response.' });
//         }
//     } catch (error) {
//         next(error);
//     }
// };

// // ==================== START JOURNEY ====================
// // exports.startJourney = async (req, res, next) => {
// //     try {
// //         const { rideId } = req.body;

// //         // Get driverId safely
// //         let driverId = req.driver?._id || req.driver?.id;

// //         if (!driverId && req.headers.authorization) {
// //             try {
// //                 const token = req.headers.authorization.split(' ')[1];
// //                 const decoded = jwt.verify(token, process.env.JWT_SECRET);
// //                 driverId = decoded._id;
// //             } catch (e) {
// //                 console.log('Token decode failed');
// //             }
// //         }

// //         console.log('========== START JOURNEY API CALLED ==========');
// //         console.log('Ride ID:', rideId);
// //         console.log('Driver ID found:', driverId);

// //         if (!rideId) {
// //             return next(createError.BadRequest('rideId is required'));
// //         }

// //         if (!driverId) {
// //             return next(createError.Unauthorized('Driver authentication failed. Please login again.'));
// //         }

// //         // Find the ride with populated driver
// //         const ride = await Ride.findById(rideId)
// //             .populate('user', 'name phone fcmToken')
// //             // .populate('driver', 'name _id');   // _id bhi populate kar rahe hain
// //             .populate('driver', 'name _id profile rating');

// //         if (!ride) {
// //             console.log('❌ Ride not found');
// //             return next(createError.NotFound('Ride not found'));
// //         }

// //         // ✅ Fixed Comparison: Both sides ko string mein convert kar rahe hain
// //         const rideDriverId = ride.driver?._id ? ride.driver._id.toString() : ride.driver?.toString();

// //         console.log('Ride.driver ID (string):', rideDriverId);
// //         console.log('Request driverId (string):', driverId.toString());

// //         let etaText = "Arriving soon";

// //         if (ride.driver?.location && ride.pickupLocation?.coordinates) {

// //             const [driverLng, driverLat] = ride.driver.location.coordinates;
// //             const [pickupLng, pickupLat] = ride.pickupLocation.coordinates;

// //             const distanceKm = getDistanceInKm(driverLat, driverLng, pickupLat, pickupLng);

// //             // Assume avg speed = 30 km/h (city traffic)
// //             const timeMinutes = Math.ceil((distanceKm / 30) * 60);

// //             if (timeMinutes <= 1) {
// //                 etaText = "1 minute away";
// //             } else {
// //                 etaText = `${timeMinutes} minutes away`;
// //             }
// //         }

// //         const driverData = {
// //             driverId: ride.driver?._id,
// //             driverName: ride.driver?.name || '',

// //             // ✅ direct DB value (NO base URL)
// //             imageUrl: ride.driver?.profile || '',

// //             rating: ride.driver?.rating || 0,

// //             time: etaText   // 🔥 dynamic
// //         };

// //         if (rideDriverId !== driverId.toString()) {
// //             console.log('❌ Unauthorized: Driver is not assigned to this ride');
// //             return next(createError.Forbidden('You are not authorized for this ride'));
// //         }

// //         // Check current status
// //         if (!['start', 'Upcoming'].includes(ride.rideStatus)) {
// //             console.log('⚠️ Ride cannot be started from current status:', ride.rideStatus);
// //             return next(createError.BadRequest('Ride cannot be started at this stage. Current status: ' + ride.rideStatus));
// //         }

// //         console.log('✅ Starting journey...');

// //         // Update ride status
// //         ride.rideStatus = 'wayToPickup';
// //         ride.status = 'Ongoing';
// //         await ride.save();

// //         console.log('✅ Ride status updated to wayToPickup');

// //         // Notification for User
// //         const notificationData = {
// //             code: '1',
// //             title: 'Journey Started',
// //             body: 'Your journey has started. Driver is on the way to pickup.',
// //             rideId: ride._id.toString(),
// //             rideStatus: 'wayToPickup'
// //         };

// //         if (ride.user?.fcmToken) {
// //             // await sendRideNotification(ride.user.fcmToken, notificationData);
// //             // console.log('✅ FCM notification sent to user');

// //             await sendRideNotification(ride.user.fcmToken, {
// //                 title: 'Journey Started',
// //                 body: 'Your journey has started. Driver is on the way to pickup.',
// //                 rideId: ride._id.toString(),
// //                 rideStatus: 'wayToPickup',
// //                 user: ride.user._id,
// //                 driver: driverId,
// //             });
// //         }

// //         if (global.io) {
// //             global.io.to(ride.user._id.toString()).emit('rideStatusNotify', {
// //                 rideId: ride._id.toString(),
// //                 rideStatus: 'wayToPickup',
// //                 message: 'Your journey has started',
// //                 driver: driverData
// //             });
// //             console.log('✅ Socket notification sent to user');
// //         }

// //         if (global.io) {
// //             global.io.to(driverId.toString()).emit('journeyStarted', {
// //                 rideId: ride._id.toString(),
// //                 message: 'Journey started successfully'
// //             });
// //         }

// //         console.log('========== JOURNEY STARTED SUCCESSFULLY ==========\n');

// //         return res.json({
// //             code: '1',
// //             message: 'Journey started successfully',
// //             rideId: ride._id.toString(),
// //             rideStatus: 'wayToPickup',
// //             driver: driverData
// //         });

// //     } catch (error) {
// //         console.error('❌ startJourney Error:', error);
// //         next(error);
// //     }
// // };

// // ==================== START JOURNEY ====================
// // ==================== START JOURNEY ====================
// exports.startJourney = async (req, res, next) => {
//     try {
//         const { rideId } = req.body;

//         // Get driverId safely
//         let driverId = req.driver?._id || req.driver?.id;

//         if (!driverId && req.headers.authorization) {
//             try {
//                 const token = req.headers.authorization.split(' ')[1];
//                 const decoded = jwt.verify(token, process.env.JWT_SECRET);
//                 driverId = decoded._id;
//             } catch (e) {
//                 console.log('Token decode failed');
//             }
//         }

//         console.log('========== START JOURNEY API CALLED ==========');
//         console.log('Ride ID:', rideId);
//         console.log('Driver ID found:', driverId);

//         if (!rideId) {
//             return next(createError.BadRequest('rideId is required'));
//         }

//         if (!driverId) {
//             return next(createError.Unauthorized('Driver authentication failed. Please login again.'));
//         }

//         // Find the ride with populated driver + the vehicle TYPE the USER
//         // selected while booking (Ride.type) — Type is multilingual
//         // (en/fr/ar.name), so we populate it and resolve via multilingual().
//         const ride = await Ride.findById(rideId)
//             .populate('user', 'name phone fcmToken')
//             .populate('driver', 'name _id profile rating')
//             .populate('type', 'en fr ar typeFor');

//         if (!ride) {
//             console.log('❌ Ride not found');
//             return next(createError.NotFound('Ride not found'));
//         }

//         // ✅ Fixed Comparison: Both sides ko string mein convert kar rahe hain
//         const rideDriverId = ride.driver?._id ? ride.driver._id.toString() : ride.driver?.toString();

//         console.log('Ride.driver ID (string):', rideDriverId);
//         console.log('Request driverId (string):', driverId.toString());

//         let etaText = "Arriving soon";

//         if (ride.driver?.location && ride.pickupLocation?.coordinates) {

//             const [driverLng, driverLat] = ride.driver.location.coordinates;
//             const [pickupLng, pickupLat] = ride.pickupLocation.coordinates;

//             const distanceKm = getDistanceInKm(driverLat, driverLng, pickupLat, pickupLng);

//             const timeMinutes = Math.ceil((distanceKm / 30) * 60);

//             if (timeMinutes <= 1) {
//                 etaText = "1 minute away";
//             } else {
//                 etaText = `${timeMinutes} minutes away`;
//             }
//         }

//         // ✅ Dynamic carType — the vehicle type the USER selected while
//         // booking (ride.type), resolved via multilingual() using the
//         // Accept-Language header. NOT ride.driver.type (driver's own
//         // registered type — a different thing entirely).
//         const carTypeName = ride.type ? (multilingual(ride.type, req).name || '') : '';

//         const driverData = {
//             driverId: ride.driver?._id,
//             driverName: ride.driver?.name || '',
//             imageUrl: ride.driver?.profile || '',
//             rating: ride.driver?.rating || 0,
//             carType: carTypeName,   // ✅ user-selected type, dynamic
//             time: etaText
//         };

//         if (rideDriverId !== driverId.toString()) {
//             console.log('❌ Unauthorized: Driver is not assigned to this ride');
//             return next(createError.Forbidden('You are not authorized for this ride'));
//         }

//         // Check current status
//         if (!['start', 'Upcoming'].includes(ride.rideStatus)) {
//             console.log('⚠️ Ride cannot be started from current status:', ride.rideStatus);
//             return next(createError.BadRequest('Ride cannot be started at this stage. Current status: ' + ride.rideStatus));
//         }

//         console.log('✅ Starting journey...');

//         ride.rideStatus = 'wayToPickup';
//         ride.status = 'Ongoing';
//         await ride.save();

//         console.log('✅ Ride status updated to wayToPickup');

//         if (ride.user?.fcmToken) {
//             await sendRideNotification(ride.user.fcmToken, {
//                 title: 'Journey Started',
//                 body: 'Your journey has started. Driver is on the way to pickup.',
//                 rideId: ride._id.toString(),
//                 rideStatus: 'wayToPickup',
//                 user: ride.user._id,
//                 driver: driverId,
//             });
//         }

//         if (global.io) {
//             global.io.to(ride.user._id.toString()).emit('rideStatusNotify', {
//                 rideId: ride._id.toString(),
//                 rideStatus: 'wayToPickup',
//                 message: 'Your journey has started',
//                 driver: driverData
//             });
//             console.log('✅ Socket notification sent to user');
//         }

//         if (global.io) {
//             global.io.to(driverId.toString()).emit('journeyStarted', {
//                 rideId: ride._id.toString(),
//                 message: 'Journey started successfully'
//             });
//         }

//         console.log('========== JOURNEY STARTED SUCCESSFULLY ==========\n');

//         return res.json({
//             code: '1',
//             message: 'Journey started successfully',
//             rideId: ride._id.toString(),
//             rideStatus: 'wayToPickup',
//             driver: driverData
//         });

//     } catch (error) {
//         console.error('❌ startJourney Error:', error);
//         next(error);
//     }
// };

// // ---------------------------------------------------------------------
// // STEP 2 — NEW: helper + getFareDetails API
// // (kahin bhi rakh sakti ho, bas completeRide se UPAR rakhna)
// // ---------------------------------------------------------------------

// // Ride / RideReq ka fare breakup. Booking time par save hui values use hoti hain.
// // Agar purani ride me breakup save nahi hai to pickup/drop coordinates se
// // fare engine se dobara calculate hota hai. Last fallback: ride.price


// // GET /api/driver/fare-details            -> driver ki last completed ride ("Your last trip")
// // GET /api/driver/fare-details?rideId=ID  -> specific ride
// exports.getFareDetails = async (req, res, next) => {
//     try {
//         const rideId = req.query.rideId || req.body?.rideId;

//         let ride;
//         if (rideId) {
//             ride = await Ride.findOne({ _id: rideId, driver: req.driver.id });
//         } else {
//             ride = await Ride.findOne({
//                 driver: req.driver.id,
//                 status: 'Completed',
//             }).sort('-_id');
//         }

//         if (!ride) {
//             return next(
//                 createError.NotFound(rideId ? 'Ride not found.' : 'No completed trip found.')
//             );
//         }

//         const fareDetails = await getRideFareDetails(ride);

//         res.json({
//             code: '1',
//             message: req.t('success'),
//             data: { rideId: ride.id, ...fareDetails },
//         });
//     } catch (error) {
//         if (error.name === 'CastError')
//             return next(createError.BadRequest('Invalid rideId.'));
//         next(error);
//     }
// };

// // exports.completeRide = async (req, res, next) => {
// //     try {
// //         const { rideId } = req.body;
// //         const driverId = req.driver.id;

// //         console.log('========== COMPLETE RIDE API CALLED ==========');
// //         console.log('Ride ID:', rideId);
// //         console.log('Driver ID:', driverId);

// //         if (!rideId) {
// //             return next(createError.BadRequest('rideId is required'));
// //         }

// //         // 1. Find the ride
// //         const ride = await Ride.findById(rideId)
// //             .populate('user', 'name phone fcmToken')
// //             .populate({
// //                 path: 'driver',
// //                 select: 'name phone'
// //             });

// //         if (!ride) {
// //             console.log('❌ Ride not found');
// //             return next(createError.NotFound('Ride not found'));
// //         }

// //         // 2. Check if this driver is assigned to this ride
// //         if (ride.driver._id.toString() !== driverId.toString()) {
// //             console.log('❌ Unauthorized: Driver is not assigned to this ride');
// //             return next(createError.Forbidden('You are not authorized to complete this ride'));
// //         }

// //         // 3. Check current status
// //         if (ride.status === 'Completed') {
// //             console.log('⚠️ Ride is already completed');
// //             return res.json({
// //                 code: '0',
// //                 message: 'Ride is already completed'
// //             });
// //         }

// //         if (!['Ongoing', 'wayToPickup', 'tripStarted', 'start'].includes(ride.rideStatus)) {
// //             console.log('⚠️ Ride cannot be completed in current state:', ride.rideStatus);
// //             return next(createError.BadRequest('Ride cannot be completed at this stage'));
// //         }

// //         console.log('✅ Ride validation passed. Completing ride...');

// //         // 4. Update Ride
// //         ride.status = 'Completed';
// //         ride.rideStatus = 'wayToDone';
// //         ride.completedAt = new Date();

// //         await ride.save();

// //         console.log('✅ Ride status updated to Completed');

// //         // ★★★ PROGRESS OFFERS UPDATE ★★★
// //         try {
// //             await updateOfferProgress(ride.user._id, ride);
// //             console.log('✅ Offer progress updated');
// //         } catch (progressErr) {
// //             console.error('❌ updateOfferProgress error (ride still completed):', progressErr);
// //             // error ignore karo taaki ride complete na ruke
// //         }

// //         // ★★★ DRIVER INCENTIVES — milestone reach hua to wallet me reward credit ★★★   👈 YAHAN PASTE
// //         try {
// //             await processRideCompletion(driverId, ride);
// //             console.log('✅ Driver incentives processed');
// //         } catch (incentiveErr) {
// //             console.error('❌ processRideCompletion error (ride still completed):', incentiveErr);
// //         }

// //         await Driver.findByIdAndUpdate(driverId, { status: 'online' });

// //         // ★★★ FARE DETAILS ("Your last trip" screen) ★★★
// //         let fareDetails;
// //         try {
// //             fareDetails = await getRideFareDetails(ride);
// //         } catch (fareErr) {
// //             console.error('❌ fare details error (ride still completed):', fareErr);
// //             fareDetails = {
// //                 tripType: null,
// //                 distanceKm: null,
// //                 baseFare: 0,
// //                 distanceCharge: 0,
// //                 platformFee: 0,
// //                 surgeCharge: 0,
// //                 total: Number(ride.price) || 0,
// //                 currency: '$',
// //             };
// //         }

// //         // 5. Change Driver Status to Online
// //         await Driver.findByIdAndUpdate(driverId, {
// //             status: 'online'
// //         });

// //         console.log('✅ Driver status changed to online');

// //         // 6. Send Notification via FCM
// //         if (ride.user?.fcmToken) {
// //             await sendRideNotification(ride.user.fcmToken, {
// //                 title: 'Ride Completed',
// //                 body: `Your ride has been completed. Total fare: $${fareDetails.total}. Thank you for riding with us!`,
// //                 rideId: ride._id.toString(),
// //                 rideStatus: 'wayToDone',
// //                 status: 'Completed',
// //                 price: ride.price,
// //                 user: ride.user._id,
// //             });
// //             console.log('✅ FCM notification sent to user');
// //         } else {
// //             console.warn('⚠️ User FCM token not found');
// //         }

// //         // 7. Send Real-time Socket Notification to User (with fare details)
// //         if (global.io) {
// //             global.io.to(ride.user._id.toString()).emit('rideCompleted', {
// //                 rideId: ride._id.toString(),
// //                 status: 'Completed',
// //                 rideStatus: 'wayToDone',
// //                 message: 'Ride has been completed successfully',
// //                 price: ride.price,
// //                 fare: `$${fareDetails.total}`,
// //                 fareDetails,
// //             });
// //             console.log('✅ Socket event rideCompleted sent to user');
// //         }

// //         // 8. Send Socket to Driver (confirmation with fare details)
// //         if (global.io) {
// //             global.io.to(driverId.toString()).emit('rideCompleteSuccess', {
// //                 rideId: ride._id.toString(),
// //                 message: 'Ride completed successfully',
// //                 price: ride.price,
// //                 fare: `$${fareDetails.total}`,
// //                 fareDetails,
// //             });
// //         }

// //         console.log('========== RIDE COMPLETED SUCCESSFULLY ==========\n');

// //         // 9. Return response with fare details
// //         return res.json({
// //             code: '1',
// //             message: 'Ride completed successfully',
// //             rideId: ride._id.toString(),
// //             fare: {
// //                 price: ride.price,
// //                 currency: '$',
// //                 message: `Total fare for this ride is $${fareDetails.total}`
// //             },
// //             fareDetails,
// //         });

// //     } catch (error) {
// //         console.error('❌ completeRide Error:', error);
// //         next(error);
// //     }
// // };

// exports.completeRide = async (req, res, next) => {
//     try {
//         const { rideId } = req.body;
//         const driverId = req.driver.id;

//         console.log('========== COMPLETE RIDE API CALLED ==========');
//         console.log('Ride ID:', rideId);
//         console.log('Driver ID:', driverId);

//         if (!rideId) {
//             return next(createError.BadRequest('rideId is required'));
//         }

//         // 1. Find the ride
//         const ride = await Ride.findById(rideId)
//             .populate('user', 'name phone fcmToken')
//             .populate({
//                 path: 'driver',
//                 select: 'name phone'
//             });

//         if (!ride) {
//             console.log('❌ Ride not found');
//             return next(createError.NotFound('Ride not found'));
//         }

//         // 2. Check if this driver is assigned to this ride
//         if (ride.driver._id.toString() !== driverId.toString()) {
//             console.log('❌ Unauthorized: Driver is not assigned to this ride');
//             return next(createError.Forbidden('You are not authorized to complete this ride'));
//         }

//         // 3. Check current status
//         if (ride.status === 'Completed') {
//             console.log('⚠️ Ride is already completed');
//             return res.json({
//                 code: '0',
//                 message: 'Ride is already completed'
//             });
//         }

//         if (!['Ongoing', 'wayToPickup', 'tripStarted', 'start'].includes(ride.rideStatus)) {
//             console.log('⚠️ Ride cannot be completed in current state:', ride.rideStatus);
//             return next(createError.BadRequest('Ride cannot be completed at this stage'));
//         }

//         console.log('✅ Ride validation passed. Completing ride...');

//         // 4. Update Ride
//         ride.status = 'Completed';
//         ride.rideStatus = 'wayToDone';
//         ride.completedAt = new Date(); // rideModel.js me `completedAt: Date` field hona zaroori hai

//         await ride.save();

//         console.log('✅ Ride status updated to Completed');

//         // ★★★ USER PROGRESS OFFERS + REWARD AUTO APPLY ★★★
//         try {
//             await updateOfferProgress(ride.user._id, ride);
//             console.log('✅ Offer progress updated');

//             // Target pura hua to reward user ke wallet me apne aap credit + history entry
//             await autoApplyProgressRewards(ride.user._id);
//             console.log('✅ Rewards auto applied');
//         } catch (progressErr) {
//             console.error('❌ offer progress / auto apply error (ride still completed):', progressErr);
//             // error ignore karo taaki ride complete na ruke
//         }

//         // ★★★ REFERRAL BONUS — alag try me, taaki upar ke offer logic ka error isse na roke ★★★
//         try {
//             const referral = await applyReferralReward(ride.user._id, ride);
//             if (referral) {
//                 console.log(`✅ Referral bonus credited to referrer: $${referral.amount}`);
//             }
//         } catch (referralErr) {
//             console.error('❌ referral bonus error (ride still completed):', referralErr);
//         }

//         // ★★★ DRIVER INCENTIVES & BONUS — milestone reach hua to driver wallet me reward ★★★
//         try {
//             await processRideCompletion(driverId, ride);
//             console.log('✅ Driver incentives processed');
//         } catch (incentiveErr) {
//             console.error('❌ processRideCompletion error (ride still completed):', incentiveErr);
//         }

//         // ★★★ FARE DETAILS ("Your last trip" screen) ★★★
//         let fareDetails;
//         try {
//             fareDetails = await getRideFareDetails(ride);
//         } catch (fareErr) {
//             console.error('❌ fare details error (ride still completed):', fareErr);
//             fareDetails = {
//                 tripType: null,
//                 distanceKm: null,
//                 baseFare: 0,
//                 distanceCharge: 0,
//                 platformFee: 0,
//                 surgeCharge: 0,
//                 total: Number(ride.price) || 0,
//                 currency: '₹',
//             };
//         }

//         // 5. Change Driver Status to Online
//         await Driver.findByIdAndUpdate(driverId, {
//             status: 'online'
//         });

//         console.log('✅ Driver status changed to online');

//         // 6. Send Notification via FCM
//         if (ride.user?.fcmToken) {
//             await sendRideNotification(ride.user.fcmToken, {
//                 title: 'Ride Completed',
//                 body: `Your ride has been completed. Total fare: ₹${fareDetails.total}. Thank you for riding with us!`,
//                 rideId: ride._id.toString(),
//                 rideStatus: 'wayToDone',
//                 status: 'Completed',
//                 price: ride.price,
//                 user: ride.user._id,
//             });
//             console.log('✅ FCM notification sent to user');
//         } else {
//             console.warn('⚠️ User FCM token not found');
//         }

//         // 7. Send Real-time Socket Notification to User (with fare details)
//         if (global.io) {
//             global.io.to(ride.user._id.toString()).emit('rideCompleted', {
//                 rideId: ride._id.toString(),
//                 status: 'Completed',
//                 rideStatus: 'wayToDone',
//                 message: 'Ride has been completed successfully',
//                 price: ride.price,
//                 fare: `₹${fareDetails.total}`,
//                 fareDetails,
//             });
//             console.log('✅ Socket event rideCompleted sent to user');
//         }

//         // 8. Send Socket to Driver (confirmation with fare details)
//         if (global.io) {
//             global.io.to(driverId.toString()).emit('rideCompleteSuccess', {
//                 rideId: ride._id.toString(),
//                 message: 'Ride completed successfully',
//                 price: ride.price,
//                 fare: `₹${fareDetails.total}`,
//                 fareDetails,
//             });
//         }

//         console.log('========== RIDE COMPLETED SUCCESSFULLY ==========\n');

//         // 9. Return response with fare details
//         return res.json({
//             code: '1',
//             message: 'Ride completed successfully',
//             rideId: ride._id.toString(),
//             fare: {
//                 price: ride.price,
//                 currency: '₹',
//                 message: `Total fare for this ride is ₹${fareDetails.total}`
//             },
//             fareDetails,
//         });

//     } catch (error) {
//         console.error('❌ completeRide Error:', error);
//         next(error);
//     }
// };


// const updateOfferProgress = async (userId, ride) => {
//     const now = new Date();

//     const progressOffers = await Offer.find({
//         offerType: 'progress',
//         isActive: true,
//         isDeleted: false,
//         validFrom: { $lte: now },
//         validTo: { $gte: now },
//     });

//     for (const offer of progressOffers) {
//         let progress = await UserOfferProgress.findOne({ userId, offerId: offer._id });

//         if (!progress) {
//             progress = new UserOfferProgress({ userId, offerId: offer._id });
//         }

//         if (progress.isCompleted) continue;

//         if (offer.progressType === 'rides_in_period') {
//             // getOffers mein real-time count hota hai, yahan kuch nahi karna
//         }
//         else if (offer.progressType === 'consecutive_days') {
//             const rideDate = new Date(ride.completedAt || ride.createdAt).setHours(0, 0, 0, 0);
//             const lastDate = progress.lastRideDate
//                 ? new Date(progress.lastRideDate).setHours(0, 0, 0, 0)
//                 : null;

//             if (!lastDate) {
//                 progress.consecutiveDays = 1;
//             } else {
//                 const diffDays = Math.round((rideDate - lastDate) / (1000 * 60 * 60 * 24));
//                 if (diffDays === 1) {
//                     progress.consecutiveDays += 1;
//                 } else if (diffDays > 1) {
//                     progress.consecutiveDays = 1; // streak toot gaya
//                 }
//                 // same day → kuch mat karo
//             }
//             progress.lastRideDate = ride.completedAt || ride.createdAt;
//         }
//         else if (offer.progressType === 'rides_in_time_window') {
//             const rideTimeObj = new Date(ride.completedAt || ride.createdAt);
//             const rideTime = rideTimeObj.getHours() * 60 + rideTimeObj.getMinutes();

//             const [sH, sM] = (offer.timeWindowStart || '00:00').split(':').map(Number);
//             const [eH, eM] = (offer.timeWindowEnd || '23:59').split(':').map(Number);
//             const startMin = sH * 60 + sM;
//             const endMin = eH * 60 + eM;

//             if (rideTime >= startMin && rideTime <= endMin) {
//                 progress.currentCount = (progress.currentCount || 0) + 1;
//             }
//         }

//         // Completion check
//         const current = offer.progressType === 'consecutive_days'
//             ? (progress.consecutiveDays || 0)
//             : (progress.currentCount || 0);

//         if (current >= offer.targetCount) {
//             progress.isCompleted = true;
//             progress.completedAt = now;

//             // TODO: yahan wallet credit karo
//             // await creditWallet(userId, offer.rewardValue, `Reward: ${offer.title}`);
//         }

//         await progress.save();
//     }
// };

// // ===================== RIDE HISTORY =====================
// const HISTORY_STATUS = {
//     completed: 'Completed',
//     cancelled: 'Cancelled',
//     upcoming: 'Upcoming',
//     ongoing: 'Ongoing',
//     expired: 'Expired',
// };

// const histEscape = s => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// const histTz = raw =>
//     raw !== undefined && raw !== '' && Number.isFinite(Number(raw)) ? Number(raw) : null;

// // filter = today | yesterday | week | month | custom (startDate, endDate = YYYY-MM-DD)
// // Kuch na do to saari history. Return: { ok, start, end }
// const histRange = ({ filter, startDate, endDate }, tz) => {
//     const toStart = (y, mo, d) =>
//         tz !== null ? new Date(Date.UTC(y, mo - 1, d) - tz * 60000) : new Date(y, mo - 1, d, 0, 0, 0, 0);
//     const toEnd = (y, mo, d) => new Date(toStart(y, mo, d).getTime() + 86400000 - 1);

//     const t = actParts(new Date(), tz); // t.mo 0-based
//     const type = String(filter || '').toLowerCase().replace(/[\s_-]/g, '');
//     const DAY = 86400000;

//     if (type === 'today') return { ok: true, start: toStart(t.y, t.mo + 1, t.d), end: toEnd(t.y, t.mo + 1, t.d) };
//     if (type === 'yesterday') {
//         return {
//             ok: true,
//             start: new Date(toStart(t.y, t.mo + 1, t.d).getTime() - DAY),
//             end: new Date(toEnd(t.y, t.mo + 1, t.d).getTime() - DAY),
//         };
//     }
//     if (type === 'week' || type === 'thisweek') {
//         return { ok: true, start: new Date(toStart(t.y, t.mo + 1, t.d).getTime() - 6 * DAY), end: toEnd(t.y, t.mo + 1, t.d) };
//     }
//     if (type === 'month' || type === 'thismonth') {
//         return { ok: true, start: toStart(t.y, t.mo + 1, 1), end: toEnd(t.y, t.mo + 1, t.d) };
//     }

//     if (type === 'custom' || startDate || endDate) {
//         const parse = s => {
//             const m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(String(s || '').trim());
//             return m ? { y: +m[1], mo: +m[2], d: +m[3] } : null;
//         };
//         const from = parse(startDate || endDate);
//         const to = parse(endDate || startDate);
//         if (!from || !to) return { ok: false };
//         const start = toStart(from.y, from.mo, from.d);
//         const end = toEnd(to.y, to.mo, to.d);
//         if (start > end) return { ok: false };
//         return { ok: true, start, end };
//     }

//     if (type) return { ok: false }; // unknown filter
//     return { ok: true, start: null, end: null }; // koi date filter nahi
// };

// // Ek ride ka card / detail ka common data
// const buildHistoryItem = ({ ride, transaction, fare, tz, todayKey, req }) => {
//     const tripDate = new Date(
//         ride.completedAt || (ride.isSchedule && ride.scheduleTime) || ride.createdAt || Date.now()
//     );
//     const p = actParts(tripDate, tz);
//     const dateKey = actDateKey(p);

//     const durationSeconds = actDurationSeconds(ride.time);
//     const km = actDistanceKm(ride.distance);
//     const distanceKm = km !== null ? Number(km.toFixed(1)) : fare.distanceKm;

//     const isCompleted = ride.status === 'Completed';

//     // Driver ki earning: commission ke baad (Transaction.driverAmount, cents). Nahi mili to fare total.
//     // Cancelled / adhoori ride ki earning 0.
//     let earning = 0;
//     if (isCompleted) {
//         earning =
//             transaction && transaction.driverAmount
//                 ? Number((transaction.driverAmount / 100).toFixed(2))
//                 : fare.total;
//     }

//     const paymentRaw =
//         transaction?.source || transaction?.paymentMethod || transaction?.method || ride.paymentMethod || null;

//     return {
//         rideId: ride.id || String(ride._id),
//         status: ride.status,                 // Completed | Cancelled | Upcoming | Ongoing | Expired
//         rideStatus: ride.rideStatus,
//         isSchedule: !!ride.isSchedule,

//         // Date / time
//         tripDate,
//         date: dateKey,
//         dateTitle: dateKey === todayKey ? 'Today' : `${ACT_DAYS[p.wd]}, ${ACT_MONTHS[p.mo]} ${p.d}`,
//         tripTime: actTime(p), // "2:05 pm"

//         // Earn
//         earn: earning,
//         earning,
//         total: fare.total,                   // customer ne jitna diya (fare)
//         currency: fare.currency,

//         // Duration / distance
//         duration: actFormatDuration(durationSeconds), // "33 min 45 sec"
//         durationSeconds,
//         distance: distanceKm !== null && distanceKm !== undefined ? `${Number(distanceKm).toFixed(1)} km` : null,
//         distanceKm,

//         // Locations
//         pickup: {
//             address: ride.pickupAddress,
//             latitude: Number(ride.pickupLat),
//             longitude: Number(ride.pickupLng),
//         },
//         drop: {
//             address: ride.endAddress,
//             latitude: Number(ride.endLat),
//             longitude: Number(ride.endLng),
//         },

//         // Client (user) ki detail
//         client: ride.user
//             ? {
//                   id: ride.user.id || String(ride.user._id),
//                   name: ride.user.name || null,
//                   profile: ride.user.profile || null,
//                   phone: ride.user.phone || null,
//                   countryCode: ride.user.country_code || null,
//               }
//             : null,

//         // Vehicle type jo user ne book kiya
//         carType: ride.type ? multilingual(ride.type, req).name || null : null,

//         // Payment
//         paymentMethod: actCapitalize(paymentRaw),
//         paymentStatus: transaction?.status || ride.paymentStatus || null,

//         // Fare Details
//         tripType: fare.tripType,
//         fareDetails: {
//             baseFare: fare.baseFare,
//             distanceCharge: fare.distanceCharge,
//             platformFee: fare.platformFee,
//             surgeCharge: fare.surgeCharge,
//             total: fare.total,
//         },

//         // Cancel hui ho to wajah
//         cancellationReason: ride.status === 'Cancelled' ? ride.cancellationReason || null : null,
//     };
// };

// // ---------------------------------------------------------------------
// // GET /api/driver/ride-history
// // query: page, limit, status (history | all | completed | cancelled | upcoming | ongoing | expired)
// //        filter (today | yesterday | week | month | custom), startDate, endDate (YYYY-MM-DD)
// //        search (pickup/drop address, client ka naam, ride id), tzOffset (minutes, India = 330)
// // ---------------------------------------------------------------------
// exports.getRideHistory = async (req, res, next) => {
//     try {
//         const tz = histTz(req.query.tzOffset);
//         const page = Math.max(parseInt(req.query.page) || 1, 1);
//         const limit = Math.min(Math.max(parseInt(req.query.limit) || 20, 1), 100);
//         const skip = (page - 1) * limit;
//         const search = String(req.query.search || '').trim();

//         // Status: default "history" = Completed + Cancelled
//         const statusParam = String(req.query.status || 'history').toLowerCase().trim();
//         let statuses;
//         if (statusParam === 'history') statuses = ['Completed', 'Cancelled'];
//         else if (statusParam === 'all') statuses = null;
//         else if (HISTORY_STATUS[statusParam]) statuses = [HISTORY_STATUS[statusParam]];
//         else {
//             return next(
//                 createError.BadRequest('status must be one of: history, all, ' + Object.keys(HISTORY_STATUS).join(', '))
//             );
//         }

//         const range = histRange(req.query, tz);
//         if (!range.ok) {
//             return next(
//                 createError.BadRequest(
//                     'Invalid date filter. filter = today | yesterday | week | month | custom ' +
//                         '(custom needs startDate & endDate as YYYY-MM-DD).'
//                 )
//             );
//         }

//         const query = { driver: req.driver.id };
//         if (statuses) query.status = { $in: statuses };
//         if (range.start) query.createdAt = { $gte: range.start, $lte: range.end };

//         // Search: address, client ka naam, ya ride id
//         if (search) {
//             const rx = new RegExp(histEscape(search), 'i');
//             const matchedUsers = await User.find({ name: rx }).select('_id').limit(200).lean();

//             const or = [
//                 { pickupAddress: rx },
//                 { endAddress: rx },
//                 { user: { $in: matchedUsers.map(u => u._id) } },
//             ];
//             if (mongoose.Types.ObjectId.isValid(search)) or.push({ _id: search });
//             query.$or = or;
//         }

//         const [rides, total, matched] = await Promise.all([
//             Ride.find(query)
//                 .populate('user', 'name profile phone country_code')
//                 .populate('type', 'en fr ar typeFor')
//                 .select('-driver -__v -otp')
//                 .sort('-_id')
//                 .skip(skip)
//                 .limit(limit),
//             Ride.countDocuments(query),
//             // Summary ke liye saari matching rides (sirf zaroori fields)
//             Ride.find(query).select('_id status distance time price estimatedTotal').lean(),
//         ]);

//         // Transactions: summary + page, dono ke liye ek hi query
//         const transactions = await Transaction.find({ rideId: { $in: matched.map(r => r._id) } })
//             .sort({ createdAt: -1 })
//             .lean();

//         const txByRide = {};
//         transactions.forEach(t => {
//             const key = String(t.rideId);
//             if (!txByRide[key]) txByRide[key] = t; // latest
//         });

//         // ✅ Summary (poore filter ki, sirf page ki nahi)
//         const summary = { totalRides: 0, completedRides: 0, cancelledRides: 0, totalEarning: 0, totalKm: 0, totalMinutes: 0 };
//         matched.forEach(r => {
//             summary.totalRides++;
//             if (r.status === 'Cancelled') summary.cancelledRides++;
//             if (r.status !== 'Completed') return;

//             summary.completedRides++;
//             const tx = txByRide[String(r._id)];
//             summary.totalEarning += tx?.driverAmount
//                 ? tx.driverAmount / 100
//                 : Number(r.estimatedTotal) || Number(r.price) || 0;
//             summary.totalKm += actDistanceKm(r.distance) || 0;
//             summary.totalMinutes += actDurationSeconds(r.time) / 60;
//         });

//         const totalMinutes = Math.round(summary.totalMinutes);

//         const fareConfig = await getActiveFareConfig(FareConfig);
//         const todayKey = actDateKey(actParts(new Date(), tz));

//         const items = [];
//         for (const ride of rides) {
//             const fare = await getRideFareDetails(ride, fareConfig);
//             items.push(
//                 buildHistoryItem({ ride, transaction: txByRide[String(ride._id)], fare, tz, todayKey, req })
//             );
//         }

//         // Date-wise groups (Today, Tue Aug 9, ...)
//         const groups = [];
//         const groupIndex = {};
//         items.forEach(item => {
//             if (groupIndex[item.date] === undefined) {
//                 groupIndex[item.date] = groups.length;
//                 groups.push({ date: item.date, title: item.dateTitle, rides: [] });
//             }
//             groups[groupIndex[item.date]].rides.push(item);
//         });

//         res.json({
//             code: '1',
//             message: req.t('success'),
//             summary: {
//                 totalRides: summary.totalRides,
//                 completedRides: summary.completedRides,
//                 cancelledRides: summary.cancelledRides,
//                 totalEarning: Number(summary.totalEarning.toFixed(2)),
//                 totalKm: Number(summary.totalKm.toFixed(1)),
//                 totalMinutes,
//                 totalHoursText: `${Math.floor(totalMinutes / 60)}h ${String(totalMinutes % 60).padStart(2, '0')}m`,
//             },
//             filter: {
//                 status: statusParam,
//                 filter: req.query.filter || null,
//                 from: range.start,
//                 to: range.end,
//                 search: search || null,
//             },
//             history: groups, // date-wise
//             rides: items,    // flat list
//             pagination: {
//                 currentPage: page,
//                 limit,
//                 totalPages: Math.ceil(total / limit),
//                 totalRides: total,
//                 hasMore: skip + rides.length < total,
//             },
//         });
//     } catch (error) {
//         console.error('getRideHistory error:', error);
//         next(error);
//     }
// };

// // ---------------------------------------------------------------------
// // GET /api/driver/ride-history/:rideId   (Trip Details screen)
// // ---------------------------------------------------------------------
// exports.getRideHistoryDetail = async (req, res, next) => {
//     try {
//         const tz = histTz(req.query.tzOffset);

//         const ride = await Ride.findOne({ _id: req.params.rideId, driver: req.driver.id })
//             .populate('user', 'name profile phone country_code')
//             .populate('type', 'en fr ar typeFor')
//             .select('-driver -__v -otp');

//         if (!ride) return next(createError.NotFound('Ride not found.'));

//         const [transaction, fareConfig] = await Promise.all([
//             Transaction.findOne({ rideId: ride._id }).sort({ createdAt: -1 }).lean(),
//             getActiveFareConfig(FareConfig),
//         ]);

//         const fare = await getRideFareDetails(ride, fareConfig);
//         const todayKey = actDateKey(actParts(new Date(), tz));
//         const item = buildHistoryItem({ ride, transaction, fare, tz, todayKey, req });

//         const cents = v => (v !== undefined && v !== null ? Number((v / 100).toFixed(2)) : null);

//         res.json({
//             code: '1',
//             message: req.t('success'),
//             data: {
//                 ...item,

//                 // Payment ki poori detail
//                 payment: {
//                     method: item.paymentMethod,
//                     status: item.paymentStatus,
//                     amountPaid: cents(transaction?.amount),
//                     adminCommission: cents(transaction?.adminCommission),
//                     driverAmount: cents(transaction?.driverAmount),
//                     commissionRate: transaction?.commissionRate ?? null,
//                     couponCode: transaction?.couponCode || null,
//                     discount: cents(transaction?.discountAmount),
//                     paidAt: transaction?.createdAt || null,
//                 },

//                 // Timeline
//                 timeline: {
//                     requestedAt: ride.createdAt || null,
//                     scheduledFor: ride.isSchedule ? ride.scheduleTime || null : null,
//                     completedAt: ride.completedAt || null,
//                 },
//             },
//         });
//     } catch (error) {
//         if (error.name === 'CastError') return next(createError.BadRequest('Invalid rideId.'));
//         console.error('getRideHistoryDetail error:', error);
//         next(error);
//     }
// };

const createError = require('http-errors');
const multilingual = require('../../utils/multilingual');
const { sendRideNotification } = require('../../utils/sendNotification');
const generateCode = require('../../utils/generateCode');
const generateRideOtp = require('../../utils/generateRideOtp'); // ✅ NEW — 4 digit ride OTP
const { getEstimatedEarnings } = require('../../utils/rideRequestPayload'); // ✅ NEW

const Ride = require('../../models/rideModel');
const RideReq = require('../../models/rideReqModel');
const Driver = require('../../models/driverModel');
const User = require('../../models/userModel');
const Transaction = require("../../models/transaction")
const Offer = require('../../models/offerModel');
const UserOfferProgress = require('../../models/userOfferProgressModel');
const geolib = require('geolib');

const FareConfig = require('../../models/fareConfigModel');
const { calculateFare, getActiveFareConfig } = require('../../utils/fareEngine');
const { autoApplyProgressRewards } = require('../../utils/rewardAutoApply');
const { applyReferralReward } = require('../../utils/referralReward');
const { processRideCompletion } = require('../../utils/Incentiveservice');


// exports.getRides = async (req, res, next) => {
//     try {
//         const rides = await Ride.find({ driver: req.driver.id })
//             .populate('user', 'name profile phone')
//             .select('-driver -__v -otp')
//             .sort('-_id');

//         const updatedRides = await Promise.all(
//             rides.map(async (ride) => {

//                 const transaction = await Transaction.findOne({
//                     rideId: ride._id
//                 }).sort({ createdAt: -1 });

//                 return {
//                     ...ride.toObject(),

//                     driverId: req.driver.id,

//                     // ✅ payment
//                     paymentMethod: transaction?.source || transaction?.paymentMethod || transaction?.method || null,
//                     paymentStatus: transaction?.status || null,
//                     amount: transaction?.amount || null,

//                     // 🔥 ONLY upcoming rides ke liye
//                     scheduledTime: ride.status?.toLowerCase() === "upcoming"
//                         ? ride.scheduleTime
//                         : null
//                 };
//             })
//         );

//         res.json({
//             code: '1',
//             message: req.t('success'),
//             rides: updatedRides
//         });

//     } catch (error) {
//         next(error);
//     }
// };

// const getRideFareDetails = async (doc, fareConfig) => {
//     let baseFare = Number(doc.baseFare) || 0;
//     let distanceCharge = Number(doc.distanceCharge) || 0;
//     let platformFee = Number(doc.platformFee) || 0;
//     let surgeCharge = Number(doc.surgeCharge) || 0;
//     let total = Number(doc.estimatedTotal) || 0;
//     let tripType = doc.tripType || null;
//     let distanceKm = null;

//     const coords = [doc.pickupLat, doc.pickupLng, doc.endLat, doc.endLng].map(Number);
//     const hasCoords = coords.every((n) => Number.isFinite(n) && n !== 0);

//     if (hasCoords) {
//         distanceKm = Number(
//             (
//                 geolib.getDistance(
//                     { latitude: coords[0], longitude: coords[1] },
//                     { latitude: coords[2], longitude: coords[3] }
//                 ) / 1000
//             ).toFixed(2)
//         );
//     }

//     if (!total && hasCoords) {
//         const cfg = fareConfig || (await getActiveFareConfig(FareConfig));
//         const f = calculateFare({ distanceKm, fareConfig: cfg });
//         ({ baseFare, distanceCharge, platformFee, surgeCharge } = f);
//         total = f.estimatedTotal;
//         tripType = tripType || f.tripType;
//     }

//     if (!total) total = Number(doc.price) || 0;

//     return {
//         tripType,
//         distanceKm,
//         baseFare,
//         distanceCharge,
//         platformFee,
//         surgeCharge,
//         total,
//         currency: '₹',
//     };
// };

const getRideFareDetails = async (doc, fareConfig) => {
    let baseFare = Number(doc.baseFare) || 0;
    let distanceCharge = Number(doc.distanceCharge) || 0;
    let platformFee = Number(doc.platformFee) || 0;
    let surgeCharge = Number(doc.surgeCharge) || 0;
    let total = Number(doc.estimatedTotal) || 0;
    let tripType = doc.tripType || null;
    let distanceKm = null;
 
    const coords = [doc.pickupLat, doc.pickupLng, doc.endLat, doc.endLng].map(Number);
    const hasCoords = coords.every((n) => Number.isFinite(n) && n !== 0);
 
    if (hasCoords) {
        distanceKm = Number(
            (
                geolib.getDistance(
                    { latitude: coords[0], longitude: coords[1] },
                    { latitude: coords[2], longitude: coords[3] }
                ) / 1000
            ).toFixed(2)
        );
    }
 
    if (!total && hasCoords) {
        const cfg = fareConfig || (await getActiveFareConfig(FareConfig));
        const f = calculateFare({ distanceKm, fareConfig: cfg });
        ({ baseFare, distanceCharge, platformFee, surgeCharge } = f);
        total = f.estimatedTotal;
        tripType = tripType || f.tripType;
    }
 
    if (!total) total = Number(doc.price) || 0;
 
    return {
        tripType,
        distanceKm,
        baseFare,
        distanceCharge,
        platformFee,
        surgeCharge,
        total,
        currency: '₹',
    };
};

const ACT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const ACT_DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

// Date -> { y, mo, d, h, mi, wd } (tz minutes ho to us timezone me, warna server local)
const actParts = (date, tz) => {
    if (tz !== null) {
        const x = new Date(date.getTime() + tz * 60000);
        return {
            y: x.getUTCFullYear(), mo: x.getUTCMonth(), d: x.getUTCDate(),
            h: x.getUTCHours(), mi: x.getUTCMinutes(), wd: x.getUTCDay(),
        };
    }
    return {
        y: date.getFullYear(), mo: date.getMonth(), d: date.getDate(),
        h: date.getHours(), mi: date.getMinutes(), wd: date.getDay(),
    };
};

const actPad = (n) => String(n).padStart(2, '0');
const actDateKey = (p) => `${p.y}-${actPad(p.mo + 1)}-${actPad(p.d)}`;

// 14:05 -> "2:05 pm"
const actTime = (p) => {
    const h12 = p.h % 12 === 0 ? 12 : p.h % 12;
    return `${h12}:${actPad(p.mi)} ${p.h >= 12 ? 'pm' : 'am'}`;
};

// ✅ Figma jaisa: 15:00 -> "03:00 PM"
const actTimeFigma = (p) => {
    const h12 = p.h % 12 === 0 ? 12 : p.h % 12;
    return `${actPad(h12)}:${actPad(p.mi)} ${p.h >= 12 ? 'PM' : 'AM'}`;
};

// "33 min 45 sec" / "1 hr 5 mins" / "00:45:10" / "45" (minutes) -> seconds
const actDurationSeconds = (value) => {
    if (value === undefined || value === null) return 0;
    const str = String(value).toLowerCase().trim();
    if (!str) return 0;

    const clock = str.match(/^(\d+):(\d{1,2})(?::(\d{1,2}))?$/);
    if (clock) {
        return clock[3] !== undefined
            ? Number(clock[1]) * 3600 + Number(clock[2]) * 60 + Number(clock[3])
            : Number(clock[1]) * 60 + Number(clock[2]);
    }

    const h = str.match(/(\d+(?:\.\d+)?)\s*(?:h|hr|hrs|hour|hours)\b/);
    const m = str.match(/(\d+(?:\.\d+)?)\s*(?:m|min|mins|minute|minutes)\b/);
    const s = str.match(/(\d+(?:\.\d+)?)\s*(?:s|sec|secs|second|seconds)\b/);
    if (h || m || s) {
        return Math.round(
            (h ? parseFloat(h[1]) * 3600 : 0) +
            (m ? parseFloat(m[1]) * 60 : 0) +
            (s ? parseFloat(s[1]) : 0)
        );
    }

    const plain = parseFloat(str); // sirf number -> minutes
    return Number.isFinite(plain) ? Math.round(plain * 60) : 0;
};

// 2025 -> "33 min 45 sec" (design jaisa), 1 ghante se zyada -> "1 hr 05 min"
const actFormatDuration = (sec) => {
    if (!sec) return null;
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    return h > 0 ? `${h} hr ${actPad(m)} min` : `${actPad(m)} min ${actPad(s)} sec`;
};

// "6.4 km" / "3 mi" / "850 m" / "6.4" -> km
const actDistanceKm = (value) => {
    if (value === undefined || value === null) return null;
    const str = String(value).toLowerCase().replace(/,/g, '');
    const num = parseFloat(str);
    if (!Number.isFinite(num)) return null;
    if (/\b(mi|mile|miles)\b/.test(str)) return num * 1.609344;
    if (/\d\s*m(?!i)\b/.test(str) && !/km/.test(str)) return num / 1000;
    return num;
};

const actCapitalize = (t) => (t ? String(t).charAt(0).toUpperCase() + String(t).slice(1) : null);

// ---------------------------------------------------------------------
// STEP 3 — UPDATED: getRides (purane ko isse replace karo)
// ---------------------------------------------------------------------
exports.getRides = async (req, res, next) => {
    try {
        // ✅ timezone: ?tzOffset=330 (minutes, UTC se aage) — nahi bheja to .env DEFAULT_TZ_OFFSET_MINUTES, wo bhi nahi to server local
        const tzRaw = req.query.tzOffset !== undefined && req.query.tzOffset !== ''
            ? req.query.tzOffset
            : process.env.DEFAULT_TZ_OFFSET_MINUTES;
        const tz =
            tzRaw !== undefined && tzRaw !== '' && Number.isFinite(Number(tzRaw))
                ? Number(tzRaw)
                : null;

        const rides = await Ride.find({ driver: req.driver.id })
            .populate('user', 'name profile phone')
            .populate('type', 'en.name')            // ✅ vehicle type name (Prime / Economy)
            .select('-driver -__v -otp')
            .sort('-_id');

        // Saari rides ke transactions ek hi query me (N+1 se bachne ke liye)
        const transactions = await Transaction.find({
            rideId: { $in: rides.map((r) => r._id) },
        }).sort({ createdAt: -1 });

        const txByRide = {};
        transactions.forEach((t) => {
            const key = String(t.rideId);
            if (!txByRide[key]) txByRide[key] = t; // latest transaction
        });

        const fareConfig = await getActiveFareConfig(FareConfig);
        const todayKey = actDateKey(actParts(new Date(), tz));

        const items = [];

        for (const ride of rides) {
            const transaction = txByRide[String(ride._id)];
            const fare = await getRideFareDetails(ride, fareConfig);

            // Trip date: complete hui ho to completedAt, schedule ride ho to scheduleTime, warna createdAt
            // ✅ PROPER TIME: scheduled ride → scheduleTime, warna trip shuru hone ka time (tripStartedAt → createdAt)
            const tripDate = new Date(
                (ride.isSchedule && ride.scheduleTime) || ride.tripStartedAt || ride.createdAt || ride.completedAt || Date.now()
            );
            const p = actParts(tripDate, tz);
            const dateKey = actDateKey(p);

            // ✅ DISTANCE: pickup → drop (coordinates se). Purana ride.distance driver app ne accept ke time
            //    bheja tha (driver → pickup), isliye trip ka distance galat ("92 km") aata tha.
            const distanceKm = fare.distanceKm !== null && fare.distanceKm !== undefined
                ? Number(fare.distanceKm.toFixed(1))
                : null;

            // ✅ DURATION: asli (tripStartedAt/arrivedAt → completedAt), na ho to distance se estimate (30 km/h).
            //    Purana ride.time bhi driver → pickup ka time tha.
            const estimatedSeconds = distanceKm ? Math.max(60, Math.round((distanceKm / 30) * 3600)) : 0;
            const startedFrom = ride.tripStartedAt || ride.arrivedAt;
            let durationSeconds = estimatedSeconds;
            let durationType = distanceKm ? 'estimated' : null;
            if (startedFrom && ride.completedAt) {
                const actual = Math.round((new Date(ride.completedAt) - new Date(startedFrom)) / 1000);
                if (actual >= 60 && actual <= 12 * 3600) { durationSeconds = actual; durationType = 'actual'; }
            }

            const paymentMethodRaw =
                transaction?.source || transaction?.paymentMethod || transaction?.method || ride.paymentMethod || null;

            const driverEarning =
                transaction && transaction.driverAmount
                    ? Number((transaction.driverAmount / 100).toFixed(2))
                    : null;

            // ✅ Activity card + Trip Details screen ka data
            // ✅ tip (dollars) — user ne payment ke time tipAmount bheja ho to
            const tipAmount = Number(ride.tipAmount || (transaction?.tipAmount ? transaction.tipAmount / 100 : 0) || 0);
            const totalAmount = Number(((fare.total || 0) + tipAmount).toFixed(2));

            const item = {
                rideId: ride.id,
                status: ride.status,
                rideStatus: ride.rideStatus,

                tripDate,                                   // ISO (UTC) — app apne local time me convert kar sakta hai
                completedAt: ride.completedAt || null,
                date: dateKey,
                dateTitle: dateKey === todayKey
                    ? 'Today'
                    : `${ACT_DAYS[p.wd]}, ${ACT_MONTHS[p.mo]} ${p.d}`,
                tripTime: actTime(p), // "12:14 pm" (purana format)
                time12: actTimeFigma(p),                                        // ✅ "03:00 PM"
                dateTime: `${ACT_DAYS[p.wd]}, ${ACT_MONTHS[p.mo]} ${p.d}, ${actTimeFigma(p)}`, // ✅ "Thu, Jun 15, 03:00 PM" (Figma card heading)
                vehicleType: ride.type?.en?.name || null,                       // ✅ "Prime" / "Economy"
                isScheduled: !!ride.isSchedule,
                badge: ride.isSchedule ? 'Scheduled' : null,                    // ✅ Figma ka "Scheduled" tag
                section: (['Completed', 'Cancelled', 'Expired'].includes(ride.status)) ? 'Past' : 'Upcoming',

                total: fare.total,
                tipAmount,                                   // ✅ tip alag
                totalAmount,                                 // ✅ amount + tip
                paymentSummary: { amount: fare.total, tip: tipAmount, total: totalAmount },
                earn: fare.total,
                driverEarning,
                driverEarningWithTip: driverEarning !== null ? Number((driverEarning + tipAmount).toFixed(2)) : null,
                currency: process.env.CURRENCY_SYMBOL || fare.currency,

                duration: actFormatDuration(durationSeconds), // "33 min 45 sec"
                durationSeconds,
                durationType,                                 // 'actual' | 'estimated'
                distance: distanceKm !== null && distanceKm !== undefined ? `${distanceKm.toFixed(1)} km` : null, // "6.4 km"
                distanceKm,

                pickup: {
                    address: ride.pickupAddress,
                    latitude: Number(ride.pickupLat),
                    longitude: Number(ride.pickupLng),
                },
                drop: {
                    address: ride.endAddress,
                    latitude: Number(ride.endLat),
                    longitude: Number(ride.endLng),
                },

                user: ride.user
                    ? {
                        id: ride.user.id,
                        name: ride.user.name,
                        profile: ride.user.profile,
                        phone: ride.user.phone,
                    }
                    : null,

                paymentMethod: actCapitalize(paymentMethodRaw), // "Cash"
                paymentStatus: transaction?.status || null,

                // Fare Details
                baseFare: fare.baseFare,
                distanceCharge: fare.distanceCharge,
                platformFee: fare.platformFee,
                surgeCharge: fare.surgeCharge,
                tripType: fare.tripType,
                fareDetails: {
                    baseFare: fare.baseFare,
                    distanceCharge: fare.distanceCharge,
                    platformFee: fare.platformFee,
                    surgeCharge: fare.surgeCharge,
                    total: fare.total,
                },
            };

            items.push({ item, ride, transaction, tripDate });
        }

        // Naya trip upar (design jaisa)
        items.sort((a, b) => b.tripDate - a.tripDate);

        // ✅ Date-wise groups: Today, Tue Aug 9, ...
        const groups = [];
        const groupIndex = {};
        items.forEach(({ item }) => {
            if (groupIndex[item.date] === undefined) {
                groupIndex[item.date] = groups.length;
                groups.push({ date: item.date, title: item.dateTitle, rides: [] });
            }
            groups[groupIndex[item.date]].rides.push(item);
        });

        // ✅ Purani flat list (backward compatible) + naye fields
        // ✅ Figma: "Upcoming" aur "Past" sections (Upcoming me jo jaldi hai wo pehle; Past me nayi ride pehle)
        const sections = ['Upcoming', 'Past'].map((title) => {
            const list = items.filter(({ item }) => item.section === title).map(({ item }) => item);
            list.sort((x, y) => (title === 'Upcoming' ? new Date(x.tripDate) - new Date(y.tripDate) : new Date(y.tripDate) - new Date(x.tripDate)));
            return { title, count: list.length, rides: list };
        });

        const updatedRides = items.map(({ item, ride, transaction }) => ({
            ...ride.toObject(),
            type: ride.type?._id || ride.type,          // type id pehle jaisa (populate ke baad object ban jata)
            ...item,

            driverId: req.driver.id,

            // purane fields jaise the
            paymentMethod: item.paymentMethod,
            paymentStatus: transaction?.status || null,
            amount: transaction?.amount || null,

            scheduledTime:
                ride.status?.toLowerCase() === 'upcoming' ? ride.scheduleTime : null,
        }));

        res.json({
            code: '1',
            message: req.t('success'),
            activity: groups,
            sections,                                   // ✅ [{ title: 'Upcoming', rides }, { title: 'Past', rides }]
            rides: updatedRides,
        });
    } catch (error) {
        next(error);
    }
};


// ====================== VERIFY RIDE OTP (4 digit) ======================
// POST /api/driver/verify_ride_otp     body: { rideId, otp }
exports.verifyRideOTP = async (req, res, next) => {
    try {
        const { rideId } = req.body;
        const otpInput = String(req.body.otp ?? '').trim();

        console.log('\n========== 🔐 VERIFY RIDE OTP ==========');
        console.log('   rideId :', rideId);
        console.log('   otp    :', otpInput);

        if (!rideId) return next(createError.BadRequest('rideId is required.'));

        // ✅ ab OTP sirf 4 digit valid hai
        if (!/^\d{4}$/.test(otpInput)) {
            console.log('   ❌ OTP 4 digit ka nahi hai');
            return next(createError.BadRequest('OTP must be 4 digits.'));
        }

        const ride = await Ride.findById(rideId)
            .populate('user', 'name profile phone fcmToken')
            .select('-driver -__v')
            .sort('-_id');

        if (!ride) return next(createError.NotFound('Ride not found.'));

        if (otpInput !== String(ride.otp)) {
            console.log('   ❌ Invalid OTP');
            return next(createError.BadRequest('Invalid OTP.'));
        }

        // Driver "arrived" ke baad OTP verify hua = trip start. Pehle jaisa flow (arrived ke bina) 'start' hi rehta hai.
        const cameFromArrived = ride.rideStatus === 'arrived';
        ride.rideStatus = cameFromArrived ? 'tripStarted' : 'start';
        if (cameFromArrived) ride.tripStartedAt = new Date();   // ✅ trip start time (duration ke liye)
        await ride.save();
        console.log(`   ✅ OTP verified | rideStatus → ${ride.rideStatus}`);

        // Notify user
        const notificationData = {
            code: '1',
            title: 'Ride Status',
            body: cameFromArrived ? 'OTP verified. Your trip has started.' : 'Your ride is on the way.',
            rideId: ride._id.toString(),
            rideStatus: ride.rideStatus,
        };

        await sendRideNotification(ride.user?.fcmToken, notificationData);

        io.to(ride.user.id).emit('rideStatusNotify', {
            rideId: ride.id,
            rideStatus: ride.rideStatus,
        });

        res.json({ code: '1', message: req.t('success'), ride });
    } catch (error) {
        console.error('❌ verifyRideOTP Error:', error);
        next(error);
    }
};

// exports.driverResponse = async (req, res, next) => {
//     try {
//         const { driverId, rideId, response, time, distance, userId } = req.body;
//         const isSchedule = req.body.isSchedule === 'true';

//         if (!driverId || !rideId || !response)
//             return next(createError.BadRequest('Invalid request data.'));

//         const driver = await Driver.findById(driverId);
//         if (!driver) return next(createError.BadRequest('Driver not found.'));

//         const ride = await RideReq.findById(rideId);
//         if (!ride) return next(createError.BadRequest('Ride not found.'));

//         const isScheduledRide = isSchedule || !!ride.scheduleTime || !!ride.scheduledDate || !!ride.isSchedule;

//         // ======================= ACCEPT =======================
//         if (response === 'accept') {

//             let rideResponse = await Ride.create({
//                 ...ride._doc,
//                 driver: driverId,
//                 time,
//                 distance,
//                 otp: generateRideOtp(), // ✅ 4 digit
//                 status: 'Upcoming',
//                 rideStatus: 'start',
//                 isSchedule: isScheduledRide,
//             });

//             if (!isSchedule)
//                 await Driver.findByIdAndUpdate(driverId, { status: 'busy' });

//             await rideResponse.populate({
//                 path: 'driver',
//                 populate: {
//                     path: 'type',
//                     select: '-__v -distanceRate -typeFor -capacity',
//                 },
//                 select: 'name profile phone plateNumber', // ✅ plateNumber add
//             });

//             await rideResponse.populate({
//                 path: 'user',
//                 select: 'name phone',
//             });

//             rideResponse = rideResponse._doc;
//             rideResponse.type = multilingual(rideResponse.driver.type, req);
//             rideResponse.driver.type = undefined;
//             rideResponse.__v = undefined;

//             // ✅ Vehicle plate number (driver ne vehicle_info me jo diya)
//             const vehiclePlateNumber = driver.plateNumber || null;

//             // User: body ka userId, nahi mila to ride me jo user he wahi
//             const user = await User.findById(userId || ride.user);

//             if (user?.fcmToken) {
//                 const notificationData = {
//                     code: '1',
//                     message: req.t('success'),
//                     title: 'Ride Accepted',
//                     body: vehiclePlateNumber
//                         ? `Your ride has been successfully booked. Vehicle: ${vehiclePlateNumber}`
//                         : 'Your ride has been successfully booked.',
//                     ride: rideResponse,                 // ride.driver.plateNumber bhi isme jayega
//                     vehiclePlateNumber,                 // ✅ top level par bhi
//                     user: userId || String(ride.user),
//                 };
//                 await sendRideNotification(user.fcmToken, notificationData);
//             } else {
//                 console.warn('[driverResponse] user ka fcmToken nahi mila, notification skip');
//             }

//             return res.json({
//                 code: '1',
//                 message: req.t('success'),
//                 distance: distance,
//                 time: time,
//                 vehiclePlateNumber,
//             });
//         }

//         // ======================= REJECT =======================
//         else if (response === 'reject') {

//             const user = await User.findById(userId || ride.user);

//             if (!user || !user.fcmToken) {
//                 return res.json({
//                     code: '0',
//                     message: 'User or FCM token not found'
//                 });
//             }

//             const notificationData = {
//                 code: '0',
//                 title: 'Ride Rejected',
//                 body: req.t('ride.fail'),
//                 user: userId || String(ride.user),
//             };

//             await sendRideNotification(user.fcmToken, notificationData);

//             return res.json({ code: '0', message: req.t('ride.rejected') });
//         }

//         else {
//             return res.json({ code: '0', message: 'Invalid response.' });
//         }
//     } catch (error) {
//         next(error);
//     }
// };

exports.driverResponse = async (req, res, next) => {
    try {
        const { driverId, rideId, response, time, distance } = req.body;
        const isSchedule = req.body.isSchedule === 'true';

        console.log('\n🚖 [driverResponse] REQUEST BODY:', JSON.stringify(req.body));

        if (!driverId || !rideId || !response)
            return next(createError.BadRequest('Invalid request data.'));

        const driver = await Driver.findById(driverId);
        if (!driver) return next(createError.BadRequest('Driver not found.'));

        const ride = await RideReq.findById(rideId);
        if (!ride) return next(createError.BadRequest('Ride not found.'));

        // ✅ Notification hamesha ride ke asli user ko jayegi.
        // body ka userId galat / khali / driver ka id aa jaye to bhi notification kisi aur ko na chali jaye.
        const rideUserId = String(ride.user);
        console.log(`   response: ${response} | driverId: ${driverId} | body.userId: ${req.body.userId} | ride.user: ${rideUserId}`);
        if (req.body.userId && String(req.body.userId) !== rideUserId) {
            console.warn(`   ⚠️ body.userId (${req.body.userId}) ride.user (${rideUserId}) se alag he -> ride.user use ho raha he`);
        }

        const isScheduledRide = isSchedule || !!ride.scheduleTime || !!ride.scheduledDate || !!ride.isSchedule;

        // ======================= ACCEPT =======================
        if (response === 'accept') {

            let rideResponse = await Ride.create({
                ...ride._doc,
                driver: driverId,
                time,
                distance,
                otp: generateRideOtp(), // ✅ 4 digit
                status: 'Upcoming',
                rideStatus: 'start',
                isSchedule: isScheduledRide,
            });
            console.log(`   ✅ Ride create hui | newRideId: ${rideResponse._id}`);

            if (!isSchedule)
                await Driver.findByIdAndUpdate(driverId, { status: 'busy' });

            await rideResponse.populate({
                path: 'driver',
                populate: {
                    path: 'type',
                    select: '-__v -distanceRate -typeFor -capacity',
                },
                select: 'name profile phone plateNumber', // ✅ plateNumber add
            });

            await rideResponse.populate({
                path: 'user',
                select: 'name phone',
            });

            rideResponse = rideResponse._doc;
            rideResponse.type = multilingual(rideResponse.driver.type, req);
            rideResponse.driver.type = undefined;
            rideResponse.__v = undefined;

            // ✅ Vehicle plate number (driver ne vehicle_info me jo diya)
            const vehiclePlateNumber = driver.plateNumber || null;

            const notificationData = {
                code: '1',
                message: req.t('success'),
                type: 'ride_accepted',               // ✅ app is type se screen / handler pehchane
                title: 'Ride Accepted',
                body: vehiclePlateNumber
                    ? `Your ride has been successfully booked. Vehicle: ${vehiclePlateNumber}`
                    : 'Your ride has been successfully booked.',
                rideId: String(rideResponse._id),
                ride: rideResponse,                  // ride.driver.plateNumber bhi isme jayega
                vehiclePlateNumber,                  // ✅ top level par bhi
                user: rideUserId,
            };

            const notified = { socket: false, push: false };

            // payload size (FCM data limit 4096 bytes)
            const payloadBytes = Buffer.byteLength(JSON.stringify({ ...notificationData, title: undefined, body: undefined }));
            console.log(`   📦 notification payload | type: ${notificationData.type} | size: ${payloadBytes} bytes${payloadBytes > 3800 ? ' ⚠️ FCM limit (4096) ke paas' : ''}`);

            // 1) Socket — user app open ho to turant mile (user ne 'join' me apna userId room join kiya hota he)
            try {
                if (global.io) {
                    const rooms = global.io.sockets && global.io.sockets.adapter && global.io.sockets.adapter.rooms;
                    const room = rooms && rooms.get ? rooms.get(rideUserId) : null;
                    const connected = room ? room.size : 0;

                    global.io.to(rideUserId).emit('rideAccepted', notificationData);
                    notified.socket = true;
                    console.log(`   📡 SOCKET "rideAccepted" emit -> room ${rideUserId} | connected sockets: ${connected}${connected === 0 ? ' ⚠️ user app socket se connected nahi / join nahi kiya' : ''}`);
                } else {
                    console.log('   📡 SOCKET: global.io nahi he -> skip');
                }
            } catch (e) {
                console.error('   ❌ SOCKET failed:', e.message);
            }

            // 2) Push (FCM) — fail ho (token expire etc.) to bhi API fail na ho, ride to ban chuki he
            try {
                const user = await User.findById(rideUserId).select('fcmToken name');
                if (!user) {
                    console.log(`   🔔 PUSH: user ${rideUserId} DB me nahi mila -> skip`);
                } else if (!user.fcmToken) {
                    console.log(`   🔔 PUSH: user "${user.name}" ka fcmToken khali he -> push skip ⚠️`);
                } else {
                    console.log(`   🔔 PUSH: user "${user.name}" | fcmToken: ${user.fcmToken.slice(0, 10)}...${user.fcmToken.slice(-6)}`);
                    await sendRideNotification(user.fcmToken, notificationData);
                    notified.push = true;
                    console.log('   ✅ PUSH: FCM ne accept kar liya');
                }
            } catch (e) {
                console.error(`   ❌ PUSH FAILED | code: ${e.code || '-'} | message: ${e.message}`);
            }

            console.log(`   🏁 RESULT -> socket: ${notified.socket} | push: ${notified.push}`);

            return res.json({
                code: '1',
                message: req.t('success'),
                distance: distance,
                time: time,
                vehiclePlateNumber,
                notified, // { socket, push } — kaunsa channel chala
            });
        }

        // ======================= REJECT =======================
        else if (response === 'reject') {

            const notificationData = {
                code: '0',
                type: 'ride_rejected',
                title: 'Ride Rejected',
                body: req.t('ride.fail'),
                rideId: String(rideId),
                user: rideUserId,
            };

            const notified = { socket: false, push: false };

            try {
                if (global.io) {
                    const rooms = global.io.sockets && global.io.sockets.adapter && global.io.sockets.adapter.rooms;
                    const room = rooms && rooms.get ? rooms.get(rideUserId) : null;
                    const connected = room ? room.size : 0;

                    global.io.to(rideUserId).emit('rideRejected', notificationData);
                    notified.socket = true;
                    console.log(`   📡 SOCKET "rideRejected" emit -> room ${rideUserId} | connected sockets: ${connected}${connected === 0 ? ' ⚠️ user app socket se connected nahi / join nahi kiya' : ''}`);
                } else {
                    console.log('   📡 SOCKET: global.io nahi he -> skip');
                }
            } catch (e) {
                console.error('   ❌ SOCKET failed:', e.message);
            }

            try {
                const user = await User.findById(rideUserId).select('fcmToken name');
                if (!user) {
                    console.log(`   🔔 PUSH: user ${rideUserId} DB me nahi mila -> skip`);
                } else if (!user.fcmToken) {
                    console.log(`   🔔 PUSH: user "${user.name}" ka fcmToken khali he -> push skip ⚠️`);
                } else {
                    console.log(`   🔔 PUSH: user "${user.name}" | fcmToken: ${user.fcmToken.slice(0, 10)}...${user.fcmToken.slice(-6)}`);
                    await sendRideNotification(user.fcmToken, notificationData);
                    notified.push = true;
                    console.log('   ✅ PUSH: FCM ne accept kar liya');
                }
            } catch (e) {
                console.error(`   ❌ PUSH FAILED | code: ${e.code || '-'} | message: ${e.message}`);
            }

            console.log(`   🏁 RESULT (reject) -> socket: ${notified.socket} | push: ${notified.push}`);

            return res.json({ code: '0', message: req.t('ride.rejected'), notified });
        }

        else {
            console.log(`   ⚠️ Invalid response value: ${response}`);
            return res.json({ code: '0', message: 'Invalid response.' });
        }
    } catch (error) {
        console.error('❌ [driverResponse] ERROR:', error.message);
        next(error);
    }
};
// ==================== START JOURNEY ====================
// exports.startJourney = async (req, res, next) => {
//     try {
//         const { rideId } = req.body;

//         // Get driverId safely
//         let driverId = req.driver?._id || req.driver?.id;

//         if (!driverId && req.headers.authorization) {
//             try {
//                 const token = req.headers.authorization.split(' ')[1];
//                 const decoded = jwt.verify(token, process.env.JWT_SECRET);
//                 driverId = decoded._id;
//             } catch (e) {
//                 console.log('Token decode failed');
//             }
//         }

//         console.log('========== START JOURNEY API CALLED ==========');
//         console.log('Ride ID:', rideId);
//         console.log('Driver ID found:', driverId);

//         if (!rideId) {
//             return next(createError.BadRequest('rideId is required'));
//         }

//         if (!driverId) {
//             return next(createError.Unauthorized('Driver authentication failed. Please login again.'));
//         }

//         // Find the ride with populated driver
//         const ride = await Ride.findById(rideId)
//             .populate('user', 'name phone fcmToken')
//             // .populate('driver', 'name _id');   // _id bhi populate kar rahe hain
//             .populate('driver', 'name _id profile rating');

//         if (!ride) {
//             console.log('❌ Ride not found');
//             return next(createError.NotFound('Ride not found'));
//         }

//         // ✅ Fixed Comparison: Both sides ko string mein convert kar rahe hain
//         const rideDriverId = ride.driver?._id ? ride.driver._id.toString() : ride.driver?.toString();

//         console.log('Ride.driver ID (string):', rideDriverId);
//         console.log('Request driverId (string):', driverId.toString());

//         let etaText = "Arriving soon";

//         if (ride.driver?.location && ride.pickupLocation?.coordinates) {

//             const [driverLng, driverLat] = ride.driver.location.coordinates;
//             const [pickupLng, pickupLat] = ride.pickupLocation.coordinates;

//             const distanceKm = getDistanceInKm(driverLat, driverLng, pickupLat, pickupLng);

//             // Assume avg speed = 30 km/h (city traffic)
//             const timeMinutes = Math.ceil((distanceKm / 30) * 60);

//             if (timeMinutes <= 1) {
//                 etaText = "1 minute away";
//             } else {
//                 etaText = `${timeMinutes} minutes away`;
//             }
//         }

//         const driverData = {
//             driverId: ride.driver?._id,
//             driverName: ride.driver?.name || '',

//             // ✅ direct DB value (NO base URL)
//             imageUrl: ride.driver?.profile || '',

//             rating: ride.driver?.rating || 0,

//             time: etaText   // 🔥 dynamic
//         };

//         if (rideDriverId !== driverId.toString()) {
//             console.log('❌ Unauthorized: Driver is not assigned to this ride');
//             return next(createError.Forbidden('You are not authorized for this ride'));
//         }

//         // Check current status
//         if (!['start', 'Upcoming'].includes(ride.rideStatus)) {
//             console.log('⚠️ Ride cannot be started from current status:', ride.rideStatus);
//             return next(createError.BadRequest('Ride cannot be started at this stage. Current status: ' + ride.rideStatus));
//         }

//         console.log('✅ Starting journey...');

//         // Update ride status
//         ride.rideStatus = 'wayToPickup';
//         ride.status = 'Ongoing';
//         await ride.save();

//         console.log('✅ Ride status updated to wayToPickup');

//         // Notification for User
//         const notificationData = {
//             code: '1',
//             title: 'Journey Started',
//             body: 'Your journey has started. Driver is on the way to pickup.',
//             rideId: ride._id.toString(),
//             rideStatus: 'wayToPickup'
//         };

//         if (ride.user?.fcmToken) {
//             // await sendRideNotification(ride.user.fcmToken, notificationData);
//             // console.log('✅ FCM notification sent to user');

//             await sendRideNotification(ride.user.fcmToken, {
//                 title: 'Journey Started',
//                 body: 'Your journey has started. Driver is on the way to pickup.',
//                 rideId: ride._id.toString(),
//                 rideStatus: 'wayToPickup',
//                 user: ride.user._id,
//                 driver: driverId,
//             });
//         }

//         if (global.io) {
//             global.io.to(ride.user._id.toString()).emit('rideStatusNotify', {
//                 rideId: ride._id.toString(),
//                 rideStatus: 'wayToPickup',
//                 message: 'Your journey has started',
//                 driver: driverData
//             });
//             console.log('✅ Socket notification sent to user');
//         }

//         if (global.io) {
//             global.io.to(driverId.toString()).emit('journeyStarted', {
//                 rideId: ride._id.toString(),
//                 message: 'Journey started successfully'
//             });
//         }

//         console.log('========== JOURNEY STARTED SUCCESSFULLY ==========\n');

//         return res.json({
//             code: '1',
//             message: 'Journey started successfully',
//             rideId: ride._id.toString(),
//             rideStatus: 'wayToPickup',
//             driver: driverData
//         });

//     } catch (error) {
//         console.error('❌ startJourney Error:', error);
//         next(error);
//     }
// };

// ==================== START JOURNEY ====================
// ==================== START JOURNEY ====================
exports.startJourney = async (req, res, next) => {
    try {
        const { rideId } = req.body;

        // Get driverId safely
        let driverId = req.driver?._id || req.driver?.id;

        if (!driverId && req.headers.authorization) {
            try {
                const token = req.headers.authorization.split(' ')[1];
                const decoded = jwt.verify(token, process.env.JWT_SECRET);
                driverId = decoded._id;
            } catch (e) {
                console.log('Token decode failed');
            }
        }

        console.log('========== START JOURNEY API CALLED ==========');
        console.log('Ride ID:', rideId);
        console.log('Driver ID found:', driverId);

        if (!rideId) {
            return next(createError.BadRequest('rideId is required'));
        }

        if (!driverId) {
            return next(createError.Unauthorized('Driver authentication failed. Please login again.'));
        }

        // Find the ride with populated driver + the vehicle TYPE the USER
        // selected while booking (Ride.type) — Type is multilingual
        // (en/fr/ar.name), so we populate it and resolve via multilingual().
        const ride = await Ride.findById(rideId)
            .populate('user', 'name phone fcmToken')
            .populate('driver', 'name _id profile rating')
            .populate('type', 'en fr ar typeFor');

        if (!ride) {
            console.log('❌ Ride not found');
            return next(createError.NotFound('Ride not found'));
        }

        // ✅ Fixed Comparison: Both sides ko string mein convert kar rahe hain
        const rideDriverId = ride.driver?._id ? ride.driver._id.toString() : ride.driver?.toString();

        console.log('Ride.driver ID (string):', rideDriverId);
        console.log('Request driverId (string):', driverId.toString());

        let etaText = "Arriving soon";

        if (ride.driver?.location && ride.pickupLocation?.coordinates) {

            const [driverLng, driverLat] = ride.driver.location.coordinates;
            const [pickupLng, pickupLat] = ride.pickupLocation.coordinates;

            const distanceKm = getDistanceInKm(driverLat, driverLng, pickupLat, pickupLng);

            const timeMinutes = Math.ceil((distanceKm / 30) * 60);

            if (timeMinutes <= 1) {
                etaText = "1 minute away";
            } else {
                etaText = `${timeMinutes} minutes away`;
            }
        }

        // ✅ Dynamic carType — the vehicle type the USER selected while
        // booking (ride.type), resolved via multilingual() using the
        // Accept-Language header. NOT ride.driver.type (driver's own
        // registered type — a different thing entirely).
        const carTypeName = ride.type ? (multilingual(ride.type, req).name || '') : '';

        const driverData = {
            driverId: ride.driver?._id,
            driverName: ride.driver?.name || '',
            imageUrl: ride.driver?.profile || '',
            rating: ride.driver?.rating || 0,
            carType: carTypeName,   // ✅ user-selected type, dynamic
            time: etaText
        };

        if (rideDriverId !== driverId.toString()) {
            console.log('❌ Unauthorized: Driver is not assigned to this ride');
            return next(createError.Forbidden('You are not authorized for this ride'));
        }

        // Check current status
        if (!['start', 'Upcoming'].includes(ride.rideStatus)) {
            console.log('⚠️ Ride cannot be started from current status:', ride.rideStatus);
            return next(createError.BadRequest('Ride cannot be started at this stage. Current status: ' + ride.rideStatus));
        }

        console.log('✅ Starting journey...');

        ride.rideStatus = 'wayToPickup';
        ride.status = 'Ongoing';
        await ride.save();

        console.log('✅ Ride status updated to wayToPickup');

        if (ride.user?.fcmToken) {
            await sendRideNotification(ride.user.fcmToken, {
                title: 'Journey Started',
                body: 'Your journey has started. Driver is on the way to pickup.',
                rideId: ride._id.toString(),
                rideStatus: 'wayToPickup',
                user: ride.user._id,
                driver: driverId,
            });
        }

        if (global.io) {
            global.io.to(ride.user._id.toString()).emit('rideStatusNotify', {
                rideId: ride._id.toString(),
                rideStatus: 'wayToPickup',
                message: 'Your journey has started',
                driver: driverData
            });
            console.log('✅ Socket notification sent to user');
        }

        if (global.io) {
            global.io.to(driverId.toString()).emit('journeyStarted', {
                rideId: ride._id.toString(),
                message: 'Journey started successfully'
            });
        }

        console.log('========== JOURNEY STARTED SUCCESSFULLY ==========\n');

        return res.json({
            code: '1',
            message: 'Journey started successfully',
            rideId: ride._id.toString(),
            rideStatus: 'wayToPickup',
            driver: driverData
        });

    } catch (error) {
        console.error('❌ startJourney Error:', error);
        next(error);
    }
};

// ---------------------------------------------------------------------
// STEP 2 — NEW: helper + getFareDetails API
// (kahin bhi rakh sakti ho, bas completeRide se UPAR rakhna)
// ---------------------------------------------------------------------

// Ride / RideReq ka fare breakup. Booking time par save hui values use hoti hain.
// Agar purani ride me breakup save nahi hai to pickup/drop coordinates se
// fare engine se dobara calculate hota hai. Last fallback: ride.price


// GET /api/driver/fare-details            -> driver ki last completed ride ("Your last trip")
// GET /api/driver/fare-details?rideId=ID  -> specific ride
// ====================== DRIVER ARRIVED AT PICKUP ======================
// POST /api/driver/arrived      body: { rideId }
// Driver pickup location par pahunch kar "Arrived" button dabata hai →
// user ko notification (FCM + socket): "Driver has arrived. Please share this OTP {otp}"
exports.arrivedAtPickup = async (req, res, next) => {
    try {
        const { rideId } = req.body;
        const driverId = String(req.driver?._id || req.driver?.id || '');

        console.log('\n========== 📍 DRIVER ARRIVED API CALLED ==========');
        console.log('   rideId  :', rideId);
        console.log('   driverId:', driverId);

        if (!rideId) return next(createError.BadRequest('rideId is required'));
        if (!driverId) return next(createError.Unauthorized('Driver authentication failed. Please login again.'));

        const ride = await Ride.findById(rideId)
            .populate('user', 'name phone fcmToken')
            .populate('driver', 'name profile rating');

        if (!ride) {
            console.log('   ❌ Ride not found');
            return next(createError.NotFound('Ride not found'));
        }

        const rideDriverId = ride.driver?._id ? ride.driver._id.toString() : String(ride.driver || '');
        if (rideDriverId !== driverId) {
            console.log('   ❌ Driver is not assigned to this ride');
            return next(createError.Forbidden('You are not authorized for this ride'));
        }

        if (['Completed', 'Cancelled', 'Expired'].includes(ride.status)) {
            return next(createError.BadRequest(`Ride is already ${ride.status.toLowerCase()}`));
        }
        // Ongoing (instant ride) ya Upcoming (scheduled ride jo driver ne accept kar li hai) — dono me arrived allowed
        if (!['Ongoing', 'Upcoming'].includes(ride.status)) {
            return next(createError.BadRequest('Ride is not active yet. Current status: ' + ride.status));
        }

        // Dobara button dabane par duplicate notification nahi bhejte
        if (ride.rideStatus === 'arrived') {
            console.log('   ℹ️  Already marked as arrived — notification dobara nahi bheji');
            return res.json({
                code: '1',
                message: 'Already marked as arrived',
                alreadyArrived: true,
                rideId: ride._id.toString(),
                rideStatus: 'arrived',
                arrivedAt: ride.arrivedAt || null,
            });
        }

        if (!['start', 'wayToPickup'].includes(ride.rideStatus)) {
            console.log('   ⚠️ Cannot mark arrived from status:', ride.rideStatus);
            return next(createError.BadRequest('Cannot mark arrived at this stage. Current status: ' + ride.rideStatus));
        }

        // ---- OTP 4 digit hona chahiye (purani rides ka 6 digit OTP yahin 4 digit ban jata hai) ----
        if (!/^\d{4}$/.test(String(ride.otp))) {
            console.log(`   🔁 OTP ${ride.otp} 4 digit ka nahi tha → naya 4 digit OTP bana`);
            ride.otp = generateRideOtp();
        }

        // ---- Update ride ----
        if (ride.status === 'Upcoming') {
            console.log('   ℹ️  Scheduled ride (Upcoming) → status Ongoing kiya (startJourney jaisa)');
            ride.status = 'Ongoing';
        }
        ride.rideStatus = 'arrived';
        ride.arrivedAt = new Date();
        await ride.save();
        console.log('   ✅ rideStatus updated → arrived | otp:', ride.otp);

        const otp = String(ride.otp);
        const title = 'Driver Arrived';
        const body = `Your driver has arrived. Please share this OTP ${otp} with your driver.`;

        const driverInfo = {
            driverId: ride.driver?._id,
            driverName: ride.driver?.name || '',
            imageUrl: ride.driver?.profile || '',
            rating: ride.driver?.rating || 0,
        };

        // ---- FCM to user ----
        // `driver` key jaan-boojh kar nahi bheja: warna ye notification (OTP ke saath) driver ki list me bhi save hoti
        let fcmSent = false;
        if (ride.user?.fcmToken) {
            try {
                await sendRideNotification(ride.user.fcmToken, {
                    title,
                    body,
                    rideId: ride._id.toString(),
                    rideStatus: 'arrived',
                    otp,
                    driverId: driverInfo.driverId,
                    driverName: driverInfo.driverName,
                    user: ride.user._id,
                });
                fcmSent = true;
                console.log('   ✅ FCM sent to user:', ride.user._id.toString());
            } catch (e) {
                console.error('   ❌ FCM to user failed:', e.code || '', e.message);
            }
        } else {
            console.log('   ⏭️  FCM skip → user ka fcmToken nahi hai');
        }

        // ---- Socket to user (+ confirmation to driver) ----
        let socketSent = false;
        if (global.io) {
            global.io.to(ride.user._id.toString()).emit('rideStatusNotify', {
                rideId: ride._id.toString(),
                rideStatus: 'arrived',
                title,
                message: body,
                otp,
                driver: driverInfo,
                arrivedAt: ride.arrivedAt.toISOString(),
            });
            socketSent = true;
            console.log('   ✅ Socket rideStatusNotify sent to user room:', ride.user._id.toString());

            // driver ko OTP nahi bhejte — wo user se leta hai
            global.io.to(driverId).emit('rideStatusNotify', {
                rideId: ride._id.toString(),
                rideStatus: 'arrived',
                message: 'You have arrived. Ask the rider for the OTP to start the trip.',
            });
        }

        console.log(`========== ✅ ARRIVED DONE | fcm: ${fcmSent} | socket: ${socketSent} ==========\n`);

        return res.json({
            code: '1',
            message: 'Arrival notified to user',
            rideId: ride._id.toString(),
            rideStatus: 'arrived',
            arrivedAt: ride.arrivedAt,
            notified: { fcm: fcmSent, socket: socketSent },
        });
    } catch (error) {
        console.error('❌ arrivedAtPickup Error:', error);
        next(error);
    }
};


exports.getFareDetails = async (req, res, next) => {
    try {
        const rideId = req.query.rideId || req.body?.rideId;

        let ride;
        if (rideId) {
            ride = await Ride.findOne({ _id: rideId, driver: req.driver.id });
        } else {
            ride = await Ride.findOne({
                driver: req.driver.id,
                status: 'Completed',
            }).sort('-_id');
        }

        if (!ride) {
            return next(
                createError.NotFound(rideId ? 'Ride not found.' : 'No completed trip found.')
            );
        }

        const fareDetails = await getRideFareDetails(ride);

        res.json({
            code: '1',
            message: req.t('success'),
            data: { rideId: ride.id, ...fareDetails },
        });
    } catch (error) {
        if (error.name === 'CastError')
            return next(createError.BadRequest('Invalid rideId.'));
        next(error);
    }
};

// exports.completeRide = async (req, res, next) => {
//     try {
//         const { rideId } = req.body;
//         const driverId = req.driver.id;

//         console.log('========== COMPLETE RIDE API CALLED ==========');
//         console.log('Ride ID:', rideId);
//         console.log('Driver ID:', driverId);

//         if (!rideId) {
//             return next(createError.BadRequest('rideId is required'));
//         }

//         // 1. Find the ride
//         const ride = await Ride.findById(rideId)
//             .populate('user', 'name phone fcmToken')
//             .populate({
//                 path: 'driver',
//                 select: 'name phone'
//             });

//         if (!ride) {
//             console.log('❌ Ride not found');
//             return next(createError.NotFound('Ride not found'));
//         }

//         // 2. Check if this driver is assigned to this ride
//         if (ride.driver._id.toString() !== driverId.toString()) {
//             console.log('❌ Unauthorized: Driver is not assigned to this ride');
//             return next(createError.Forbidden('You are not authorized to complete this ride'));
//         }

//         // 3. Check current status
//         if (ride.status === 'Completed') {
//             console.log('⚠️ Ride is already completed');
//             return res.json({
//                 code: '0',
//                 message: 'Ride is already completed'
//             });
//         }

//         if (!['Ongoing', 'wayToPickup', 'tripStarted', 'start'].includes(ride.rideStatus)) {
//             console.log('⚠️ Ride cannot be completed in current state:', ride.rideStatus);
//             return next(createError.BadRequest('Ride cannot be completed at this stage'));
//         }

//         console.log('✅ Ride validation passed. Completing ride...');

//         // 4. Update Ride
//         ride.status = 'Completed';
//         ride.rideStatus = 'wayToDone';
//         ride.completedAt = new Date();

//         await ride.save();

//         console.log('✅ Ride status updated to Completed');

//         // ★★★ PROGRESS OFFERS UPDATE ★★★
//         try {
//             await updateOfferProgress(ride.user._id, ride);
//             console.log('✅ Offer progress updated');
//         } catch (progressErr) {
//             console.error('❌ updateOfferProgress error (ride still completed):', progressErr);
//             // error ignore karo taaki ride complete na ruke
//         }

//         // ★★★ DRIVER INCENTIVES — milestone reach hua to wallet me reward credit ★★★   👈 YAHAN PASTE
//         try {
//             await processRideCompletion(driverId, ride);
//             console.log('✅ Driver incentives processed');
//         } catch (incentiveErr) {
//             console.error('❌ processRideCompletion error (ride still completed):', incentiveErr);
//         }

//         await Driver.findByIdAndUpdate(driverId, { status: 'online' });

//         // ★★★ FARE DETAILS ("Your last trip" screen) ★★★
//         let fareDetails;
//         try {
//             fareDetails = await getRideFareDetails(ride);
//         } catch (fareErr) {
//             console.error('❌ fare details error (ride still completed):', fareErr);
//             fareDetails = {
//                 tripType: null,
//                 distanceKm: null,
//                 baseFare: 0,
//                 distanceCharge: 0,
//                 platformFee: 0,
//                 surgeCharge: 0,
//                 total: Number(ride.price) || 0,
//                 currency: '$',
//             };
//         }

//         // 5. Change Driver Status to Online
//         await Driver.findByIdAndUpdate(driverId, {
//             status: 'online'
//         });

//         console.log('✅ Driver status changed to online');

//         // 6. Send Notification via FCM
//         if (ride.user?.fcmToken) {
//             await sendRideNotification(ride.user.fcmToken, {
//                 title: 'Ride Completed',
//                 body: `Your ride has been completed. Total fare: $${fareDetails.total}. Thank you for riding with us!`,
//                 rideId: ride._id.toString(),
//                 rideStatus: 'wayToDone',
//                 status: 'Completed',
//                 price: ride.price,
//                 user: ride.user._id,
//             });
//             console.log('✅ FCM notification sent to user');
//         } else {
//             console.warn('⚠️ User FCM token not found');
//         }

//         // 7. Send Real-time Socket Notification to User (with fare details)
//         if (global.io) {
//             global.io.to(ride.user._id.toString()).emit('rideCompleted', {
//                 rideId: ride._id.toString(),
//                 status: 'Completed',
//                 rideStatus: 'wayToDone',
//                 message: 'Ride has been completed successfully',
//                 price: ride.price,
//                 fare: `$${fareDetails.total}`,
//                 fareDetails,
//             });
//             console.log('✅ Socket event rideCompleted sent to user');
//         }

//         // 8. Send Socket to Driver (confirmation with fare details)
//         if (global.io) {
//             global.io.to(driverId.toString()).emit('rideCompleteSuccess', {
//                 rideId: ride._id.toString(),
//                 message: 'Ride completed successfully',
//                 price: ride.price,
//                 fare: `$${fareDetails.total}`,
//                 fareDetails,
//             });
//         }

//         console.log('========== RIDE COMPLETED SUCCESSFULLY ==========\n');

//         // 9. Return response with fare details
//         return res.json({
//             code: '1',
//             message: 'Ride completed successfully',
//             rideId: ride._id.toString(),
//             fare: {
//                 price: ride.price,
//                 currency: '$',
//                 message: `Total fare for this ride is $${fareDetails.total}`
//             },
//             fareDetails,
//         });

//     } catch (error) {
//         console.error('❌ completeRide Error:', error);
//         next(error);
//     }
// };

exports.completeRide = async (req, res, next) => {
    try {
        const { rideId } = req.body;
        const driverId = req.driver.id;
 
        console.log('========== COMPLETE RIDE API CALLED ==========');
        console.log('Ride ID:', rideId);
        console.log('Driver ID:', driverId);
 
        if (!rideId) {
            return next(createError.BadRequest('rideId is required'));
        }
 
        // 1. Find the ride
        const ride = await Ride.findById(rideId)
            .populate('user', 'name phone fcmToken')
            .populate({
                path: 'driver',
                select: 'name phone'
            });
 
        if (!ride) {
            console.log('❌ Ride not found');
            return next(createError.NotFound('Ride not found'));
        }
 
        // 2. Check if this driver is assigned to this ride
        if (ride.driver._id.toString() !== driverId.toString()) {
            console.log('❌ Unauthorized: Driver is not assigned to this ride');
            return next(createError.Forbidden('You are not authorized to complete this ride'));
        }
 
        // 3. Check current status
        if (ride.status === 'Completed') {
            console.log('⚠️ Ride is already completed');
            return res.json({
                code: '0',
                message: 'Ride is already completed'
            });
        }
 
        if (!['Ongoing', 'wayToPickup', 'arrived', 'tripStarted', 'start'].includes(ride.rideStatus)) {
            console.log('⚠️ Ride cannot be completed in current state:', ride.rideStatus);
            return next(createError.BadRequest('Ride cannot be completed at this stage'));
        }
 
        console.log('✅ Ride validation passed. Completing ride...');
 
        // 4. Update Ride
        ride.status = 'Completed';
        ride.rideStatus = 'wayToDone';
        ride.completedAt = new Date(); // rideModel.js me `completedAt: Date` field hona zaroori hai
 
        await ride.save();
 
        console.log('✅ Ride status updated to Completed');
 
        // ★★★ USER PROGRESS OFFERS + REWARD AUTO APPLY ★★★
        try {
            await updateOfferProgress(ride.user._id, ride);
            console.log('✅ Offer progress updated');
 
            // Target pura hua to reward user ke wallet me apne aap credit + history entry
            await autoApplyProgressRewards(ride.user._id);
            console.log('✅ Rewards auto applied');
        } catch (progressErr) {
            console.error('❌ offer progress / auto apply error (ride still completed):', progressErr);
            // error ignore karo taaki ride complete na ruke
        }

        // ★★★ REFERRAL BONUS — alag try me, taaki upar ke offer logic ka error isse na roke ★★★
        try {
            const referral = await applyReferralReward(ride.user._id, ride);
            if (referral) {
                console.log(`✅ Referral bonus credited to referrer: $${referral.amount}`);
            }
        } catch (referralErr) {
            console.error('❌ referral bonus error (ride still completed):', referralErr);
        }
 
        // ★★★ DRIVER INCENTIVES & BONUS — milestone reach hua to driver wallet me reward ★★★
        try {
            await processRideCompletion(driverId, ride);
            console.log('✅ Driver incentives processed');
        } catch (incentiveErr) {
            console.error('❌ processRideCompletion error (ride still completed):', incentiveErr);
        }
 
        // ★★★ FARE DETAILS ("Your last trip" screen) ★★★
        let fareDetails;
        try {
            fareDetails = await getRideFareDetails(ride);
        } catch (fareErr) {
            console.error('❌ fare details error (ride still completed):', fareErr);
            fareDetails = {
                tripType: null,
                distanceKm: null,
                baseFare: 0,
                distanceCharge: 0,
                platformFee: 0,
                surgeCharge: 0,
                total: Number(ride.price) || 0,
                currency: '₹',
            };
        }
 
        // 5. Change Driver Status to Online
        await Driver.findByIdAndUpdate(driverId, {
            status: 'online'
        });
 
        console.log('✅ Driver status changed to online');
 
        // 6. Send Notification via FCM
        if (ride.user?.fcmToken) {
            await sendRideNotification(ride.user.fcmToken, {
                title: 'Ride Completed',
                body: `Your ride has been completed. Total fare: ₹${fareDetails.total}. Thank you for riding with us!`,
                rideId: ride._id.toString(),
                rideStatus: 'wayToDone',
                status: 'Completed',
                price: ride.price,
                user: ride.user._id,
            });
            console.log('✅ FCM notification sent to user');
        } else {
            console.warn('⚠️ User FCM token not found');
        }
 
        // 6b. ✅ NEW — Driver ko bhi "Ride Completed" notification (FCM)
        try {
            const driverDoc = await Driver.findById(driverId).select('fcmToken');
            let earningText = '';
            let earning = null;
            try {
                earning = await getEstimatedEarnings(fareDetails.total);
                earningText = ` Your earning: ₹${earning.amount.toFixed(2)}.`;
            } catch (e) { /* earning optional */ }

            if (driverDoc?.fcmToken) {
                await sendRideNotification(driverDoc.fcmToken, {
                    title: 'Ride Completed',
                    body: `You have completed the ride. Total fare: ₹${fareDetails.total}.${earningText}`,
                    rideId: ride._id.toString(),
                    rideStatus: 'wayToDone',
                    status: 'Completed',
                    price: ride.price,
                    fare: fareDetails.total,
                    earning: earning ? earning.amount : null,
                    driver: driverId,   // driver ki notification list me save hoga
                });
                console.log('✅ FCM notification sent to driver (ride complete)');
            } else {
                console.warn('⚠️ Driver FCM token not found');
            }
        } catch (e) {
            console.error('❌ Driver complete notification failed:', e.code || '', e.message);
        }

        // 7. Send Real-time Socket Notification to User (with fare details)
        if (global.io) {
            global.io.to(ride.user._id.toString()).emit('rideCompleted', {
                rideId: ride._id.toString(),
                status: 'Completed',
                rideStatus: 'wayToDone',
                message: 'Ride has been completed successfully',
                price: ride.price,
                fare: `₹${fareDetails.total}`,
                fareDetails,
            });
            console.log('✅ Socket event rideCompleted sent to user');
        }
 
        // 8. Send Socket to Driver (confirmation with fare details)
        if (global.io) {
            global.io.to(driverId.toString()).emit('rideCompleteSuccess', {
                rideId: ride._id.toString(),
                message: 'Ride completed successfully',
                price: ride.price,
                fare: `₹${fareDetails.total}`,
                fareDetails,
            });
        }
 
        console.log('========== RIDE COMPLETED SUCCESSFULLY ==========\n');
 
        // 9. Return response with fare details
        return res.json({
            code: '1',
            message: 'Ride completed successfully',
            rideId: ride._id.toString(),
            fare: {
                price: ride.price,
                currency: '₹',
                message: `Total fare for this ride is ₹${fareDetails.total}`
            },
            fareDetails,
        });
 
    } catch (error) {
        console.error('❌ completeRide Error:', error);
        next(error);
    }
};
 

const updateOfferProgress = async (userId, ride) => {
    const now = new Date();

    const progressOffers = await Offer.find({
        offerType: 'progress',
        isActive: true,
        isDeleted: false,
        validFrom: { $lte: now },
        validTo: { $gte: now },
    });

    for (const offer of progressOffers) {
        let progress = await UserOfferProgress.findOne({ userId, offerId: offer._id });

        if (!progress) {
            progress = new UserOfferProgress({ userId, offerId: offer._id });
        }

        if (progress.isCompleted) continue;

        if (offer.progressType === 'rides_in_period') {
            // getOffers mein real-time count hota hai, yahan kuch nahi karna
        }
        else if (offer.progressType === 'consecutive_days') {
            const rideDate = new Date(ride.completedAt || ride.createdAt).setHours(0, 0, 0, 0);
            const lastDate = progress.lastRideDate
                ? new Date(progress.lastRideDate).setHours(0, 0, 0, 0)
                : null;

            if (!lastDate) {
                progress.consecutiveDays = 1;
            } else {
                const diffDays = Math.round((rideDate - lastDate) / (1000 * 60 * 60 * 24));
                if (diffDays === 1) {
                    progress.consecutiveDays += 1;
                } else if (diffDays > 1) {
                    progress.consecutiveDays = 1; // streak toot gaya
                }
                // same day → kuch mat karo
            }
            progress.lastRideDate = ride.completedAt || ride.createdAt;
        }
        else if (offer.progressType === 'rides_in_time_window') {
            const rideTimeObj = new Date(ride.completedAt || ride.createdAt);
            const rideTime = rideTimeObj.getHours() * 60 + rideTimeObj.getMinutes();

            const [sH, sM] = (offer.timeWindowStart || '00:00').split(':').map(Number);
            const [eH, eM] = (offer.timeWindowEnd || '23:59').split(':').map(Number);
            const startMin = sH * 60 + sM;
            const endMin = eH * 60 + eM;

            if (rideTime >= startMin && rideTime <= endMin) {
                progress.currentCount = (progress.currentCount || 0) + 1;
            }
        }

        // Completion check
        const current = offer.progressType === 'consecutive_days'
            ? (progress.consecutiveDays || 0)
            : (progress.currentCount || 0);

        if (current >= offer.targetCount) {
            progress.isCompleted = true;
            progress.completedAt = now;

            // TODO: yahan wallet credit karo
            // await creditWallet(userId, offer.rewardValue, `Reward: ${offer.title}`);
        }

        await progress.save();
    }
};

// ===================== RIDE HISTORY =====================
const HISTORY_STATUS = {
    completed: 'Completed',
    cancelled: 'Cancelled',
    upcoming: 'Upcoming',
    ongoing: 'Ongoing',
    expired: 'Expired',
};

const histEscape = s => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const histTz = raw =>
    raw !== undefined && raw !== '' && Number.isFinite(Number(raw)) ? Number(raw) : null;

// filter = today | yesterday | week | month | custom (startDate, endDate = YYYY-MM-DD)
// Kuch na do to saari history. Return: { ok, start, end }
const histRange = ({ filter, startDate, endDate }, tz) => {
    const toStart = (y, mo, d) =>
        tz !== null ? new Date(Date.UTC(y, mo - 1, d) - tz * 60000) : new Date(y, mo - 1, d, 0, 0, 0, 0);
    const toEnd = (y, mo, d) => new Date(toStart(y, mo, d).getTime() + 86400000 - 1);

    const t = actParts(new Date(), tz); // t.mo 0-based
    const type = String(filter || '').toLowerCase().replace(/[\s_-]/g, '');
    const DAY = 86400000;

    if (type === 'today') return { ok: true, start: toStart(t.y, t.mo + 1, t.d), end: toEnd(t.y, t.mo + 1, t.d) };
    if (type === 'yesterday') {
        return {
            ok: true,
            start: new Date(toStart(t.y, t.mo + 1, t.d).getTime() - DAY),
            end: new Date(toEnd(t.y, t.mo + 1, t.d).getTime() - DAY),
        };
    }
    if (type === 'week' || type === 'thisweek') {
        return { ok: true, start: new Date(toStart(t.y, t.mo + 1, t.d).getTime() - 6 * DAY), end: toEnd(t.y, t.mo + 1, t.d) };
    }
    if (type === 'month' || type === 'thismonth') {
        return { ok: true, start: toStart(t.y, t.mo + 1, 1), end: toEnd(t.y, t.mo + 1, t.d) };
    }

    if (type === 'custom' || startDate || endDate) {
        const parse = s => {
            const m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(String(s || '').trim());
            return m ? { y: +m[1], mo: +m[2], d: +m[3] } : null;
        };
        const from = parse(startDate || endDate);
        const to = parse(endDate || startDate);
        if (!from || !to) return { ok: false };
        const start = toStart(from.y, from.mo, from.d);
        const end = toEnd(to.y, to.mo, to.d);
        if (start > end) return { ok: false };
        return { ok: true, start, end };
    }

    if (type) return { ok: false }; // unknown filter
    return { ok: true, start: null, end: null }; // koi date filter nahi
};

// ✅ Trip ka asli distance + duration (ride-history list / detail / summary teeno me yahi)
//    - distance : pickup → drop (coordinates se). ride.distance driver app ne accept ke time bheja tha (driver → pickup).
//    - duration : asli (tripStartedAt / arrivedAt → completedAt); na ho to distance se estimate (30 km/h).
//      ride.time bhi driver → pickup ka text hota hai ("less than a minute away"), usse parse karne par null aata tha.
const actTripMetrics = (ride) => {
    const c = [ride.pickupLat, ride.pickupLng, ride.endLat, ride.endLng].map(Number);
    const hasCoords = c.every(n => Number.isFinite(n) && n !== 0);
    const km = hasCoords
        ? Number((geolib.getDistance({ latitude: c[0], longitude: c[1] }, { latitude: c[2], longitude: c[3] }) / 1000).toFixed(2))
        : null;

    let seconds = km ? Math.max(60, Math.round((km / 30) * 3600)) : null;
    let type = seconds ? 'estimated' : null;
    const startedFrom = ride.tripStartedAt || ride.arrivedAt;
    if (startedFrom && ride.completedAt) {
        const actual = Math.round((new Date(ride.completedAt) - new Date(startedFrom)) / 1000);
        if (actual >= 60 && actual <= 12 * 3600) { seconds = actual; type = 'actual'; }
    }
    return { km, seconds, type };
};

// Ek ride ka card / detail ka common data
const buildHistoryItem = ({ ride, transaction, fare, tz, todayKey, req }) => {
    const tripDate = new Date(
        ride.completedAt || (ride.isSchedule && ride.scheduleTime) || ride.createdAt || Date.now()
    );
    const p = actParts(tripDate, tz);
    const dateKey = actDateKey(p);

    const metrics = actTripMetrics(ride);
    const durationSeconds = metrics.seconds;
    const durationType = metrics.type;
    const distanceKm = metrics.km !== null
        ? Number(metrics.km.toFixed(1))
        : (fare.distanceKm !== null && fare.distanceKm !== undefined ? Number(Number(fare.distanceKm).toFixed(1)) : null);

    const isCompleted = ride.status === 'Completed';

    // Driver ki earning: commission ke baad (Transaction.driverAmount, cents). Nahi mili to fare total.
    // Cancelled / adhoori ride ki earning 0.
    let earning = 0;
    if (isCompleted) {
        earning =
            transaction && transaction.driverAmount
                ? Number((transaction.driverAmount / 100).toFixed(2))
                : fare.total;
    }

    const paymentRaw =
        transaction?.source || transaction?.paymentMethod || transaction?.method || ride.paymentMethod || null;

    return {
        rideId: ride.id || String(ride._id),
        status: ride.status,                 // Completed | Cancelled | Upcoming | Ongoing | Expired
        rideStatus: ride.rideStatus,
        isSchedule: !!ride.isSchedule,

        // Date / time
        tripDate,
        date: dateKey,
        dateTitle: dateKey === todayKey ? 'Today' : `${ACT_DAYS[p.wd]}, ${ACT_MONTHS[p.mo]} ${p.d}`,
        tripTime: actTime(p), // "2:05 pm"

        // Earn
        earn: earning,
        earning,
        total: fare.total,                   // customer ne jitna diya (fare)
        currency: fare.currency,

        // Duration / distance
        duration: actFormatDuration(durationSeconds), // "33 min 45 sec"
        durationSeconds,
        durationType,                                 // 'actual' | 'estimated'
        distance: distanceKm !== null && distanceKm !== undefined ? `${Number(distanceKm).toFixed(1)} km` : null,
        distanceKm,

        // Locations
        pickup: {
            address: ride.pickupAddress,
            latitude: Number(ride.pickupLat),
            longitude: Number(ride.pickupLng),
        },
        drop: {
            address: ride.endAddress,
            latitude: Number(ride.endLat),
            longitude: Number(ride.endLng),
        },

        // Client (user) ki detail
        client: ride.user
            ? {
                  id: ride.user.id || String(ride.user._id),
                  name: ride.user.name || null,
                  profile: ride.user.profile || null,
                  phone: ride.user.phone || null,
                  countryCode: ride.user.country_code || null,
              }
            : null,

        // Vehicle type jo user ne book kiya
        carType: ride.type ? multilingual(ride.type, req).name || null : null,

        // Payment
        paymentMethod: actCapitalize(paymentRaw),
        paymentStatus: transaction?.status || ride.paymentStatus || null,

        // Fare Details
        tripType: fare.tripType,
        fareDetails: {
            baseFare: fare.baseFare,
            distanceCharge: fare.distanceCharge,
            platformFee: fare.platformFee,
            surgeCharge: fare.surgeCharge,
            total: fare.total,
        },

        // Cancel hui ho to wajah
        cancellationReason: ride.status === 'Cancelled' ? ride.cancellationReason || null : null,
    };
};

// ---------------------------------------------------------------------
// GET /api/driver/ride-history
// query: page, limit, status (history | all | completed | cancelled | upcoming | ongoing | expired)
//        filter (today | yesterday | week | month | custom), startDate, endDate (YYYY-MM-DD)
//        search (pickup/drop address, client ka naam, ride id), tzOffset (minutes, India = 330)
// ---------------------------------------------------------------------
exports.getRideHistory = async (req, res, next) => {
    try {
        const tz = histTz(req.query.tzOffset);
        const page = Math.max(parseInt(req.query.page) || 1, 1);
        const limit = Math.min(Math.max(parseInt(req.query.limit) || 20, 1), 100);
        const skip = (page - 1) * limit;
        const search = String(req.query.search || '').trim();

        // Status: default "history" = Completed + Cancelled
        const statusParam = String(req.query.status || 'history').toLowerCase().trim();
        let statuses;
        if (statusParam === 'history') statuses = ['Completed', 'Cancelled'];
        else if (statusParam === 'all') statuses = null;
        else if (HISTORY_STATUS[statusParam]) statuses = [HISTORY_STATUS[statusParam]];
        else {
            return next(
                createError.BadRequest('status must be one of: history, all, ' + Object.keys(HISTORY_STATUS).join(', '))
            );
        }

        const range = histRange(req.query, tz);
        if (!range.ok) {
            return next(
                createError.BadRequest(
                    'Invalid date filter. filter = today | yesterday | week | month | custom ' +
                        '(custom needs startDate & endDate as YYYY-MM-DD).'
                )
            );
        }

        const query = { driver: req.driver.id };
        if (statuses) query.status = { $in: statuses };
        if (range.start) query.createdAt = { $gte: range.start, $lte: range.end };

        // Search: address, client ka naam, ya ride id
        if (search) {
            const rx = new RegExp(histEscape(search), 'i');
            const matchedUsers = await User.find({ name: rx }).select('_id').limit(200).lean();

            const or = [
                { pickupAddress: rx },
                { endAddress: rx },
                { user: { $in: matchedUsers.map(u => u._id) } },
            ];
            if (mongoose.Types.ObjectId.isValid(search)) or.push({ _id: search });
            query.$or = or;
        }

        const [rides, total, matched] = await Promise.all([
            Ride.find(query)
                .populate('user', 'name profile phone country_code')
                .populate('type', 'en fr ar typeFor')
                .select('-driver -__v -otp')
                .sort('-_id')
                .skip(skip)
                .limit(limit),
            Ride.countDocuments(query),
            // Summary ke liye saari matching rides (sirf zaroori fields)
            Ride.find(query).select('_id status distance time price estimatedTotal').lean(),
        ]);

        // Transactions: summary + page, dono ke liye ek hi query
        const transactions = await Transaction.find({ rideId: { $in: matched.map(r => r._id) } })
            .sort({ createdAt: -1 })
            .lean();

        const txByRide = {};
        transactions.forEach(t => {
            const key = String(t.rideId);
            if (!txByRide[key]) txByRide[key] = t; // latest
        });

        // ✅ Summary (poore filter ki, sirf page ki nahi)
        const summary = { totalRides: 0, completedRides: 0, cancelledRides: 0, totalEarning: 0, totalKm: 0, totalMinutes: 0 };
        matched.forEach(r => {
            summary.totalRides++;
            if (r.status === 'Cancelled') summary.cancelledRides++;
            if (r.status !== 'Completed') return;

            summary.completedRides++;
            const tx = txByRide[String(r._id)];
            summary.totalEarning += tx?.driverAmount
                ? tx.driverAmount / 100
                : Number(r.estimatedTotal) || Number(r.price) || 0;
            const tm = actTripMetrics(r);          // ✅ coordinates + timestamps se
            summary.totalKm += tm.km || 0;
            summary.totalMinutes += (tm.seconds || 0) / 60;
        });

        const totalMinutes = Math.round(summary.totalMinutes);

        const fareConfig = await getActiveFareConfig(FareConfig);
        const todayKey = actDateKey(actParts(new Date(), tz));

        const items = [];
        for (const ride of rides) {
            const fare = await getRideFareDetails(ride, fareConfig);
            items.push(
                buildHistoryItem({ ride, transaction: txByRide[String(ride._id)], fare, tz, todayKey, req })
            );
        }

        // Date-wise groups (Today, Tue Aug 9, ...)
        const groups = [];
        const groupIndex = {};
        items.forEach(item => {
            if (groupIndex[item.date] === undefined) {
                groupIndex[item.date] = groups.length;
                groups.push({ date: item.date, title: item.dateTitle, rides: [] });
            }
            groups[groupIndex[item.date]].rides.push(item);
        });

        res.json({
            code: '1',
            message: req.t('success'),
            summary: {
                totalRides: summary.totalRides,
                completedRides: summary.completedRides,
                cancelledRides: summary.cancelledRides,
                totalEarning: Number(summary.totalEarning.toFixed(2)),
                totalKm: Number(summary.totalKm.toFixed(1)),
                totalMinutes,
                totalHoursText: `${Math.floor(totalMinutes / 60)}h ${String(totalMinutes % 60).padStart(2, '0')}m`,
            },
            filter: {
                status: statusParam,
                filter: req.query.filter || null,
                from: range.start,
                to: range.end,
                search: search || null,
            },
            history: groups, // date-wise
            rides: items,    // flat list
            pagination: {
                currentPage: page,
                limit,
                totalPages: Math.ceil(total / limit),
                totalRides: total,
                hasMore: skip + rides.length < total,
            },
        });
    } catch (error) {
        console.error('getRideHistory error:', error);
        next(error);
    }
};

// ---------------------------------------------------------------------
// GET /api/driver/ride-history/:rideId   (Trip Details screen)
// ---------------------------------------------------------------------
exports.getRideHistoryDetail = async (req, res, next) => {
    try {
        const tz = histTz(req.query.tzOffset);

        const ride = await Ride.findOne({ _id: req.params.rideId, driver: req.driver.id })
            .populate('user', 'name profile phone country_code')
            .populate('type', 'en fr ar typeFor')
            .select('-driver -__v -otp');

        if (!ride) return next(createError.NotFound('Ride not found.'));

        const [transaction, fareConfig] = await Promise.all([
            Transaction.findOne({ rideId: ride._id }).sort({ createdAt: -1 }).lean(),
            getActiveFareConfig(FareConfig),
        ]);

        const fare = await getRideFareDetails(ride, fareConfig);
        const todayKey = actDateKey(actParts(new Date(), tz));
        const item = buildHistoryItem({ ride, transaction, fare, tz, todayKey, req });

        const cents = v => (v !== undefined && v !== null ? Number((v / 100).toFixed(2)) : null);

        res.json({
            code: '1',
            message: req.t('success'),
            data: {
                ...item,

                // Payment ki poori detail
                payment: {
                    method: item.paymentMethod,
                    status: item.paymentStatus,
                    amountPaid: cents(transaction?.amount),
                    adminCommission: cents(transaction?.adminCommission),
                    driverAmount: cents(transaction?.driverAmount),
                    commissionRate: transaction?.commissionRate ?? null,
                    couponCode: transaction?.couponCode || null,
                    discount: cents(transaction?.discountAmount),
                    paidAt: transaction?.createdAt || null,
                },

                // Timeline
                timeline: {
                    requestedAt: ride.createdAt || null,
                    scheduledFor: ride.isSchedule ? ride.scheduleTime || null : null,
                    completedAt: ride.completedAt || null,
                },
            },
        });
    } catch (error) {
        if (error.name === 'CastError') return next(createError.BadRequest('Invalid rideId.'));
        console.error('getRideHistoryDetail error:', error);
        next(error);
    }
};