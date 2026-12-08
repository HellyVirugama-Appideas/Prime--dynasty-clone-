// const geolib = require('geolib');
// const createError = require('http-errors');
// const { sendOnlyNotification } = require('../../utils/sendNotification');
// const multilingual = require('../../utils/multilingual');
// const notifyDriversFirebase = require('../../utils/notifyDriversFirebase');
// const { buildRideRequestData, getEstimatedEarnings, buildNewRideRequestPayload } = require('../../utils/rideRequestPayload'); // ✅ NEW
// const notifyDrivers = require('../../utils/notifyDrivers');
// const generateCode = require('../../utils/generateCode');

// const Type = require('../../models/typeModel');
// const Charges = require('../../models/chargesModel');
// const FareConfig = require('../../models/fareConfigModel');
// const RideReq = require('../../models/rideReqModel');
// const Ride = require('../../models/rideModel');
// const Driver = require('../../models/driverModel');
// const Rating = require('../../models/driverRatingModel');
// const Transaction = require("../../models/transaction")
// const { calculateFare, getActiveFareConfig } = require('../../utils/fareEngine');
// const UserOfferProgress = require('../../models/userOfferProgressModel');
// const CancelReason = require('../../models/cancelReasonModel'); 


// // ✅ Single getVehicleTypes — useFor based matching
// exports.getVehicleTypes = async (req, res, next) => {
//     try {
//         const { type, pickupLat, pickupLng, endLat, endLng } = req.body;

//         console.log('\n========== GET VEHICLE TYPES ==========');
//         console.log('type:', type, '| pickup:', pickupLat, pickupLng, '| end:', endLat, endLng);

//         // 1. Validation
//         if (!['taxi', 'bike'].includes(type?.toLowerCase())) {
//             return next(createError.BadRequest('Invalid type. Must be "taxi" or "bike".'));
//         }
//         if (!pickupLat || !pickupLng || !endLat || !endLng) {
//             return next(createError.BadRequest('All four coordinates are required.'));
//         }

//         // 'taxi' or 'bike' — exactly as stored in DB useFor field
//         const requestedUseFor = type.toLowerCase();

//         // 'Taxi' or 'Bike' — for Type model typeFor field
//         const typeFor = requestedUseFor === 'bike' ? 'Bike' : 'Taxi';

//         const radiusInMeters = Number(process.env.RADIUS_IN_METERS) || 5000;

//         let nearbyDrivers = [];

//         // ==================== 1. SOCKET MAP ====================
//         if (global.io?.activeDrivers instanceof Map && global.io.activeDrivers.size > 0) {
//             console.log(`✅ [SOCKET] Map size: ${global.io.activeDrivers.size}`);

//             global.io.activeDrivers.forEach((driverData, driverId) => {
//                 console.log(`  Driver ${driverId}: status=${driverData.status} useFor=${driverData.useFor} type=${driverData.type} lat=${driverData.lat} lng=${driverData.lng}`);

//                 // ✅ useFor se match — DB se store hai, exact match karega
//                 if (driverData.status !== 'online') return;
//                 if (driverData.useFor !== requestedUseFor) return;
//                 if (driverData.lat == null || driverData.lng == null) return;
//                 if (isNaN(driverData.lat) || isNaN(driverData.lng)) return;

//                 const distance = geolib.getDistance(
//                     { latitude: Number(pickupLat), longitude: Number(pickupLng) },
//                     { latitude: driverData.lat, longitude: driverData.lng }
//                 );

//                 console.log(`  ✅ useFor matched | distance: ${distance}m`);

//                 if (distance <= radiusInMeters) {
//                     nearbyDrivers.push({
//                         driverId,
//                         type: driverData.type || null,   // ObjectId string
//                         lat: driverData.lat,
//                         lng: driverData.lng,
//                         distanceFromPickup: distance,
//                         distanceKm: (distance / 1000).toFixed(1) + ' km'
//                     });
//                 }
//             });

//             console.log(`✅ [SOCKET] Nearby ${requestedUseFor} drivers: ${nearbyDrivers.length}`);
//         } else {
//             console.warn('⚠️ [SOCKET] activeDrivers not available or empty');
//         }

//         // ==================== 2. DB FALLBACK ====================
//         if (nearbyDrivers.length === 0) {
//             console.log('[DB FALLBACK] Querying MongoDB...');

//             const dbDrivers = await Driver.find({
//                 location: {
//                     $near: {
//                         $geometry: { type: 'Point', coordinates: [Number(pickupLng), Number(pickupLat)] },
//                         $maxDistance: radiusInMeters,
//                     },
//                 },
//                 useFor: requestedUseFor,   // ✅ useFor se match
//                 status: 'online',
//                 isDeleted: false,
//             })
//                 .select('_id type location useFor')
//                 .populate('type', 'name typeFor _id');

//             nearbyDrivers = dbDrivers.map(d => {
//                 const lat = d.location?.coordinates?.[1];
//                 const lng = d.location?.coordinates?.[0];
//                 let distance = 0;
//                 if (lat && lng) {
//                     distance = geolib.getDistance(
//                         { latitude: Number(pickupLat), longitude: Number(pickupLng) },
//                         { latitude: lat, longitude: lng }
//                     );
//                 }
//                 return {
//                     driverId: d._id.toString(),
//                     type: d.type?._id?.toString() || null,
//                     lat, lng,
//                     distanceFromPickup: distance,
//                     distanceKm: (distance / 1000).toFixed(1) + ' km'
//                 };
//             });

//             console.log(`[DB] Found ${nearbyDrivers.length} nearby drivers`);
//         }

//         // ==================== 3. Types + Pricing (Phase 1 Fare Engine) ====================
//         let [types, fareConfig] = await Promise.all([
//             Type.find({ typeFor }).select('-__v -typeFor'),
//             getActiveFareConfig(FareConfig),
//         ]);

//         console.log(`Types in DB for ${typeFor}:`, types.map(t => t._id.toString()));
//         console.log(`Nearby driver types:`, nearbyDrivers.map(d => d.type));

//         // Filter types jinke liye nearby driver hai
//         let availableTypes = types.filter(t =>
//             nearbyDrivers.some(d => d.type?.toString() === t._id.toString())
//         );

//         // ✅ Agar type match nahi hua but nearby drivers hain — sab types dikhao
//         // (ye tab hota hai jab driver ka type DB se fetch nahi hua)
//         if (availableTypes.length === 0 && nearbyDrivers.length > 0) {
//             console.warn('⚠️ Type filter returned 0 — showing all types for this category');
//             availableTypes = types;
//         }

//         availableTypes = availableTypes.map(t => multilingual(t, req));

//         // Ride distance for pricing
//         const rideDistanceMeters = geolib.getDistance(
//             { latitude: Number(pickupLat), longitude: Number(pickupLng) },
//             { latitude: Number(endLat), longitude: Number(endLng) }
//         );
//         const rideDistanceKm = rideDistanceMeters / 1000;

//         // Phase 1 MVP Fare System — backend-driven, deterministic, same for
//         // every vehicle type (no per-vehicle multiplier in Phase 1 scope).
//         const fareResult = calculateFare({ distanceKm: rideDistanceKm, fareConfig });

//         // Enrich each type with price + ETA
//         availableTypes.forEach(vehicleType => {
//             const driversOfThisType = nearbyDrivers.filter(
//                 d => d.type?.toString() === vehicleType._id.toString()
//             );

//             // Agar type match nahi — sab drivers use karo ETA ke liye
//             const relevantDrivers = driversOfThisType.length > 0 ? driversOfThisType : nearbyDrivers;

//             vehicleType.availableDrivers = relevantDrivers.length;
//             vehicleType.nearbyDrivers = relevantDrivers;

//             // Price — same fare engine result across trip/vehicle types (Phase 1)
//             vehicleType.tripType = fareResult.tripType;
//             vehicleType.estimatedPrice = fareResult.estimatedTotal;
//             vehicleType.price = fareResult.estimatedTotal;
//             vehicleType.fareBreakup = {
//                 baseFare: fareResult.baseFare,
//                 distanceCharge: fareResult.distanceCharge,
//                 platformFee: fareResult.platformFee,
//                 estimatedTotal: fareResult.estimatedTotal,
//             };
//             vehicleType.distanceRate = undefined;

//             // ETA
//             if (relevantDrivers.length > 0) {
//                 let totalMinutes = 0;
//                 relevantDrivers.forEach(d => {
//                     if (d.lat != null && d.lng != null && !isNaN(d.lat) && !isNaN(d.lng)) {
//                         const dist = geolib.getDistance(
//                             { latitude: d.lat, longitude: d.lng },
//                             { latitude: Number(pickupLat), longitude: Number(pickupLng) }
//                         );
//                         totalMinutes += (dist / 1000 / 30) * 60;
//                     }
//                 });
//                 const avgMinutes = Math.max(1, Math.ceil(totalMinutes / relevantDrivers.length));
//                 vehicleType.estimatedArrivalMinutes = avgMinutes;
//                 vehicleType.time = avgMinutes;
//             } else {
//                 vehicleType.estimatedArrivalMinutes = 0;
//                 vehicleType.time = 0;
//             }
//         });

//         availableTypes.sort((a, b) => {
//             if (a.estimatedArrivalMinutes === 0) return 1;
//             if (b.estimatedArrivalMinutes === 0) return -1;
//             return a.estimatedArrivalMinutes - b.estimatedArrivalMinutes;
//         });

//         console.log(`✅ Final: ${availableTypes.length} types | ${nearbyDrivers.length} drivers`);
//         console.log('========== DONE ==========\n');

//         return res.json({
//             code: '1',
//             message: 'Vehicle types fetched successfully',
//             data: {
//                 types: availableTypes,
//                 nearbyVehicles: nearbyDrivers,
//                 ride: {
//                     distanceKm: Number(rideDistanceKm.toFixed(2)),
//                     tripType: fareResult.tripType,
//                     fareBreakup: {
//                         baseFare: fareResult.baseFare,
//                         distanceCharge: fareResult.distanceCharge,
//                         platformFee: fareResult.platformFee,
//                         estimatedTotal: fareResult.estimatedTotal,
//                     },
//                     pickup: { lat: Number(pickupLat), lng: Number(pickupLng) },
//                     dropoff: { lat: Number(endLat), lng: Number(endLng) }
//                 },
//                 search: {
//                     radiusKm: (radiusInMeters / 1000).toFixed(1),
//                     totalNearbyDrivers: nearbyDrivers.length,
//                     source: (global.io?.activeDrivers?.size > 0) ? 'socket' : 'database'
//                 }
//             }
//         });

//     } catch (err) {
//         console.error('❌ getVehicleTypes Error:', err);
//         next(err);
//     }
// };

// // exports.bookRide = async (req, res, next) => {
// //     try {
// //         console.log('========== BOOK RIDE API CALLED ==========');
// //         console.log('Request Body:', {
// //             pickupAddress: req.body.pickupAddress,
// //             pickupLat: req.body.pickupLat,
// //             pickupLng: req.body.pickupLng,
// //             endAddress: req.body.endAddress,
// //             endLat: req.body.endLat,
// //             endLng: req.body.endLng,
// //             type: req.body.type,
// //             useFor: req.body.useFor,
// //             price: req.body.price,
// //             isSchedule: req.body.isSchedule
// //         });
// //         const user = req.user;

// //         const useFor = (req.body.useFor || '').toLowerCase().trim();
// //         if (!['taxi', 'bike'].includes(useFor)) {
// //             return next(createError.BadRequest('useFor is required and must be "taxi" or "bike"'));
// //         }
// //         console.log(`✅ Ride type: ${useFor} | Only ${useFor} drivers will be notified`);


// //         // ✅ FIXED isSchedule (handle all cases)
// //         const isSchedule =
// //             req.body.isSchedule == true ||
// //             req.body.isSchedule == 'true' ||
// //             req.body.isSchedule == 1 ||
// //             req.body.isSchedule == '1';

// //         let scheduleTime = null;

// //         // ✅ Proper validation and date parsing for scheduled ride
// //         if (isSchedule) {
// //             if (!req.body.scheduleTime) {
// //                 return next(createError.BadRequest('scheduleTime is required for scheduled ride'));
// //             }

// //             scheduleTime = new Date(req.body.scheduleTime);

// //             // Check if date is valid
// //             if (isNaN(scheduleTime.getTime())) {
// //                 return next(createError.BadRequest('Invalid scheduleTime format. Please send valid date'));
// //             }

// //             // Check if schedule time is in future
// //             if (scheduleTime <= new Date()) {
// //                 return next(createError.BadRequest('Schedule time must be in the future'));
// //             }
// //         }

// //         // Find nearby drivers
// //         const nearbyDrivers = await Driver.find({
// //             location: {
// //                 $near: {
// //                     $geometry: { type: 'Point', coordinates: [req.body.pickupLng, req.body.pickupLat] },
// //                     $maxDistance: process.env.RADIUS_IN_METERS || 5000,
// //                 },
// //             },
// //             useFor: useFor,
// //             // type: req.body.type,
// //             status: 'online',
// //             isDeleted: false,
// //         }).limit(5);

// //         if (nearbyDrivers.length === 0) {
// //             return next(createError.BadRequest('No drivers available nearby'));
// //         }

// //         // ✅ Create Ride Request (FIXED isSchedule force)
// //         const rideData = {
// //             user: req.user.id,
// //             pickupAddress: req.body.pickupAddress,
// //             pickupLat: req.body.pickupLat,
// //             pickupLng: req.body.pickupLng,
// //             endAddress: req.body.endAddress,
// //             endLat: req.body.endLat,
// //             endLng: req.body.endLng,
// //             type: req.body.type,
// //             price: req.body.price,
// //             isSchedule: isSchedule ? true : false
// //         };

// //         // ✅ Only add scheduleTime if scheduled
// //         if (isSchedule && scheduleTime) {
// //             rideData.scheduleTime = scheduleTime;
// //         }

// //         const ride = await RideReq.create(rideData);

// //         await ride.populate('user', 'name phone');

// //         console.log(`✅ Ride Request Created | ID: ${ride._id} | Scheduled: ${isSchedule}`);
// //         console.log("DEBUG -> isSchedule:", isSchedule, "scheduleTime:", scheduleTime);

// //         // ==================== SCHEDULED RIDE LOGIC ====================
// //         if (isSchedule) {
// //             const schedule = require('node-schedule');

// //             schedule.scheduleJob(scheduleTime, async () => {
// //                 try {
// //                     console.log(`🔔 Scheduled Ride Time Reached! Sending notification for Ride: ${ride._id}`);

// //                     const drivers = nearbyDrivers.map(driver => ({
// //                         id: driver._id,
// //                         distance: 'N/A',
// //                         time: 'N/A'
// //                     }));

// //                     await notifyDriversFirebase(drivers, ride.toObject(), user);

// //                     if (global.io) {
// //                         global.io.emit('newScheduledRideRequest', {
// //                             rideId: ride._id.toString(),
// //                             message: `You have a scheduled ride at ${scheduleTime.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}`,
// //                             pickup: { address: ride.pickupAddress },
// //                             dropoff: { address: ride.endAddress },
// //                             price: ride.price,
// //                             scheduleTime: scheduleTime.toISOString(),
// //                             useFor: useFor
// //                         });
// //                     }
// //                 } catch (err) {
// //                     console.error('Scheduled notification error:', err);
// //                 }
// //             });

// //             console.log(`⏰ Ride scheduled for ${scheduleTime.toLocaleString()}`);

// //             return res.json({
// //                 code: '1',
// //                 message: 'Scheduled ride booked successfully! Drivers will be notified at the scheduled time.',
// //                 data: {
// //                     rideId: ride._id,
// //                     scheduleTime: scheduleTime.toISOString(),
// //                     isSchedule: true,
// //                     useFor
// //                 }
// //             });
// //         }

// //         // ==================== NORMAL (Instant) RIDE ====================
// //         const drivers = nearbyDrivers.map((driver, index) => {
// //             const driverLocation = {
// //                 latitude: driver.location.coordinates[1],
// //                 longitude: driver.location.coordinates[0],
// //             };
// //             const pickupLocation = {
// //                 latitude: Number(ride.pickupLat),
// //                 longitude: Number(ride.pickupLng),
// //             };

// //             const distanceInMeters = geolib.getDistance(driverLocation, pickupLocation);
// //             const distanceInKm = (distanceInMeters / 1000).toFixed(1);
// //             const timeInMinutes = Math.round((distanceInKm / 30) * 60);

// //             const distanceText = distanceInMeters < 100
// //                 ? `${distanceInMeters} meter away`
// //                 : `${distanceInKm} km away`;

// //             const timeText = timeInMinutes < 1
// //                 ? 'less than a minute away'
// //                 : `${timeInMinutes} minutes away`;

// //             return {
// //                 id: driver.id,
// //                 distance: distanceText,
// //                 time: timeText,
// //                 distanceInKm: parseFloat(distanceInKm)
// //             };
// //         });

// //         console.log('📤 Sending immediate notifications for instant ride...');
// //         await notifyDriversFirebase(drivers, ride.toObject(), user);

// //         // Socket emit for instant ride
// //         // if (global.io) {
// //         //     const rideObject = ride.toObject();
// //         //     const rideDataForSocket = {
// //         //         // rideId: ride._id.toString(),
// //         //         // user: { name: ride.user?.name || 'Customer', phone: ride.user?.phone || '' },
// //         //         // pickup: { address: ride.pickupAddress, lat: ride.pickupLat, lng: ride.pickupLng },
// //         //         // dropoff: { address: ride.endAddress, lat: ride.endLat, lng: ride.endLng },
// //         //         // price: ride.price || 0,
// //         //         // distance: drivers[0]?.distance || 'N/A',
// //         //         // estimatedTime: drivers[0]?.time || 'N/A',
// //         //         // 
// //         //         driverId: drivers[0]?.id || null,
// //         //         userId: user.id,

// //         //         ride: rideObject,

// //         //         rideId: ride._id.toString(),

// //         //         distance: drivers[0]?.distance || 'N/A',
// //         //         time: drivers[0]?.time || 'N/A',
// //         //         useFor: useFor,


// //         //     };

// //         //     global.io.emit('newRideRequest', rideDataForSocket);
// //         // }

// //         if (global.io) {
// //             let socketNotified = 0;

// //             global.io.activeDrivers?.forEach((driverData, driverId) => {
// //                 if (driverData.useFor !== useFor) {
// //                     console.log(`  ⛔ Skip driver ${driverId} (useFor: ${driverData.useFor})`);
// //                     return;
// //                 }
// //                 const isNearby = nearbyDrivers.some(d => d._id.toString() === driverId);
// //                 if (!isNearby) {
// //                     console.log(`  ⛔ Skip driver ${driverId} — not in nearby list`);
// //                     return;
// //                 }
// //                 const matchedDriver = drivers.find(d => d.id.toString() === driverId);

// //                 global.io.to(driverData.socketId).emit('newRideRequest', {
// //                     driverId: driverId,
// //                     userId: user.id,
// //                     ride: ride.toObject(),
// //                     rideId: ride._id.toString(),
// //                     distance: matchedDriver?.distance || 'N/A',
// //                     time: matchedDriver?.time || 'N/A',
// //                     useFor: useFor,
// //                 });

// //                 socketNotified++;
// //                 console.log(`  ✅ Socket sent to ${useFor} driver: ${driverId}`);
// //             });

// //             console.log(`✅ activeDrivers map size: ${global.io.activeDrivers?.size || 0}`);
// //             console.log(`✅ Socket notifications sent to ${socketNotified} "${useFor}" drivers`);

// //             if (socketNotified === 0) {
// //                 console.log(`⚠️ Socket map empty — FCM already sent to ${drivers.length} drivers`);
// //             }
// //         }

// //         // return res.json({ code: '1', message: req.t('success'), });
// //         return res.json({
// //             code: '1',
// //             message: req.t('success'),
// //             price: ride.price || 0,
// //             rideId: ride._id,
// //             useFor
// //         });

// //     } catch (error) {
// //         console.error('❌ bookRide Error:', error);
// //         next(error);
// //     }
// // };

// exports.bookRide = async (req, res, next) => {
//     try {
//         console.log('========== BOOK RIDE API CALLED ==========');
//         console.log('Request Body:', {
//             pickupAddress: req.body.pickupAddress,
//             pickupLat: req.body.pickupLat,
//             pickupLng: req.body.pickupLng,
//             endAddress: req.body.endAddress,
//             endLat: req.body.endLat,
//             endLng: req.body.endLng,
//             type: req.body.type,
//             useFor: req.body.useFor,
//             price: req.body.price,
//             baseFare: req.body.baseFare,
//             distanceCharge: req.body.distanceCharge,
//             platformFee: req.body.platformFee,
//             surgeCharge: req.body.surgeCharge,
//             estimatedTotal: req.body.estimatedTotal,
//             isSchedule: req.body.isSchedule
//         });
//         const user = req.user;

//         const useFor = (req.body.useFor || '').toLowerCase().trim();
//         if (!['taxi', 'bike'].includes(useFor)) {
//             return next(createError.BadRequest('useFor is required and must be "taxi" or "bike"'));
//         }
//         console.log(`✅ Ride type: ${useFor} | Only ${useFor} drivers will be notified`);


//         // ✅ FIXED isSchedule (handle all cases)
//         const isSchedule =
//             req.body.isSchedule == true ||
//             req.body.isSchedule == 'true' ||
//             req.body.isSchedule == 1 ||
//             req.body.isSchedule == '1';

//         let scheduleTime = null;

//         // ✅ Proper validation and date parsing for scheduled ride
//         if (isSchedule) {
//             if (!req.body.scheduleTime) {
//                 return next(createError.BadRequest('scheduleTime is required for scheduled ride'));
//             }

//             scheduleTime = new Date(req.body.scheduleTime);

//             // Check if date is valid
//             if (isNaN(scheduleTime.getTime())) {
//                 return next(createError.BadRequest('Invalid scheduleTime format. Please send valid date'));
//             }

//             // Check if schedule time is in future
//             if (scheduleTime <= new Date()) {
//                 return next(createError.BadRequest('Schedule time must be in the future'));
//             }
//         }

//         // Find nearby drivers
//         const nearbyDrivers = await Driver.find({
//             location: {
//                 $near: {
//                     $geometry: { type: 'Point', coordinates: [req.body.pickupLng, req.body.pickupLat] },
//                     $maxDistance: process.env.RADIUS_IN_METERS || 5000,
//                 },
//             },
//             useFor: useFor,
//             // type: req.body.type,
//             status: 'online',
//             isDeleted: false,
//         }).limit(5);

//         if (nearbyDrivers.length === 0) {
//             return next(createError.BadRequest('No drivers available nearby'));
//         }

//         // ✅ Phase 1 Fare System — fare is ALWAYS recomputed on the backend
//         // (never trusted from the client) so User, Driver & Admin always see
//         // the exact same, tamper-proof number.
//         const fareConfig = await getActiveFareConfig(FareConfig);
//         const bookRideDistanceKm = geolib.getDistance(
//             { latitude: Number(req.body.pickupLat), longitude: Number(req.body.pickupLng) },
//             { latitude: Number(req.body.endLat), longitude: Number(req.body.endLng) }
//         ) / 1000;
//         const fareResult = calculateFare({ distanceKm: bookRideDistanceKm, fareConfig });

//         const { tripType, baseFare, distanceCharge, platformFee, surgeCharge, estimatedTotal } = fareResult;

//         // ✅ NEW — driver ka estimated earning (admin commission ke baad)
//         const earnings = await getEstimatedEarnings(estimatedTotal);

//         // ✅ NEW — vehicle type (name / capacity) driver ko dikhane ke liye
//         let vehicleType = null;
//         try {
//             const Type = require('../../models/typeModel');
//             const t = await Type.findById(req.body.type).select('en.name capacity').lean();
//             if (t) vehicleType = { id: String(t._id), name: t.en?.name || null, capacity: t.capacity || null };
//         } catch (e) { /* optional */ }

//         console.log('DEBUG -> Client sent price:', req.body.price, req.body.estimatedTotal,
//             '| Backend authoritative fare:', estimatedTotal, '| tripType:', tripType);

//         // ✅ Create Ride Request (FIXED isSchedule force)
//         const rideData = {
//             user: req.user.id,
//             pickupAddress: req.body.pickupAddress,
//             pickupLat: req.body.pickupLat,
//             pickupLng: req.body.pickupLng,
//             endAddress: req.body.endAddress,
//             endLat: req.body.endLat,
//             endLng: req.body.endLng,
//             type: req.body.type,
//             price: estimatedTotal,
//             isSchedule: isSchedule ? true : false,

//             // ✅ Backend-computed fare breakdown snapshot (Phase 1)
//             tripType,
//             baseFare,
//             distanceCharge,
//             platformFee,
//             surgeCharge,
//             estimatedTotal,
//         };

//         // ✅ Only add scheduleTime if scheduled
//         if (isSchedule && scheduleTime) {
//             rideData.scheduleTime = scheduleTime;
//         }

//         const ride = await RideReq.create(rideData);

//         await ride.populate('user', 'name phone');

//         console.log(`✅ Ride Request Created | ID: ${ride._id} | Scheduled: ${isSchedule}`);
//         console.log("DEBUG -> isSchedule:", isSchedule, "scheduleTime:", scheduleTime);
//         console.log("DEBUG -> Fare breakdown:", { baseFare, distanceCharge, platformFee, surgeCharge, estimatedTotal });

//         // ==================== SCHEDULED RIDE LOGIC ====================
//         if (isSchedule) {
//             const schedule = require('node-schedule');

//             schedule.scheduleJob(scheduleTime, async () => {
//                 try {
//                     console.log(`🔔 Scheduled Ride Time Reached! Sending notification for Ride: ${ride._id}`);

//                     const drivers = nearbyDrivers.map(driver => {
//                         const request = buildRideRequestData({
//                             ride, user, useFor, tripDistanceKm: bookRideDistanceKm, earnings,
//                             vehicleType, driverId: driver._id,
//                         });
//                         return {
//                             id: driver._id,
//                             distance: 'N/A',
//                             time: 'N/A',
//                             request,
//                             // ✅ FCM + socket + response — teeno me yahi same payload
//                             payload: buildNewRideRequestPayload({ driverId: driver._id, user, ride, useFor, request }),
//                         };
//                     });
//                     const request = drivers[0]?.request;

//                     await notifyDriversFirebase(drivers, ride.toObject(), user);

//                     if (global.io) {
//                         global.io.emit('newScheduledRideRequest', {
//                             rideId: ride._id.toString(),
//                             message: `You have a scheduled ride at ${scheduleTime.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}`,
//                             pickup: { address: ride.pickupAddress },
//                             dropoff: { address: ride.endAddress },
//                             price: ride.price,
//                             scheduleTime: scheduleTime.toISOString(),
//                             useFor: useFor,
//                             request, // ✅ NEW — trip + estimatedEarnings
//                         });
//                     }
//                 } catch (err) {
//                     console.error('Scheduled notification error:', err);
//                 }
//             });

//             console.log(`⏰ Ride scheduled for ${scheduleTime.toLocaleString()}`);

//             return res.json({
//                 code: '1',
//                 message: 'Scheduled ride booked successfully! Drivers will be notified at the scheduled time.',
//                 data: {
//                     rideId: ride._id,
//                     scheduleTime: scheduleTime.toISOString(),
//                     isSchedule: true,
//                     useFor,
//                     driverRequest: nearbyDrivers[0] ? buildNewRideRequestPayload({
//                         driverId: nearbyDrivers[0]._id, user, ride, useFor,
//                         request: buildRideRequestData({
//                             ride, user, useFor, tripDistanceKm: bookRideDistanceKm, earnings,
//                             vehicleType, driverId: nearbyDrivers[0]._id,
//                         }),
//                     }) : null, // ✅ driver ko jo payload jayega uska preview (same payload)

//                     // ✅ Phase 1 — backend-computed fare breakup
//                     tripType,
//                     fareDetails: {
//                         baseFare,
//                         distanceCharge,
//                         platformFee,
//                         surgeCharge,
//                         estimatedTotal,
//                     },
//                 }
//             });
//         }

//         // ==================== NORMAL (Instant) RIDE ====================
//         const drivers = nearbyDrivers.map((driver, index) => {
//             const driverLocation = {
//                 latitude: driver.location.coordinates[1],
//                 longitude: driver.location.coordinates[0],
//             };
//             const pickupLocation = {
//                 latitude: Number(ride.pickupLat),
//                 longitude: Number(ride.pickupLng),
//             };

//             const distanceInMeters = geolib.getDistance(driverLocation, pickupLocation);
//             const distanceInKm = (distanceInMeters / 1000).toFixed(1);
//             const timeInMinutes = Math.round((distanceInKm / 30) * 60);

//             const distanceText = distanceInMeters < 100
//                 ? `${distanceInMeters} meter away`
//                 : `${distanceInKm} km away`;

//             const timeText = timeInMinutes < 1
//                 ? 'less than a minute away'
//                 : `${timeInMinutes} minutes away`;

//             const request = buildRideRequestData({
//                 ride, user, useFor,
//                 tripDistanceKm: bookRideDistanceKm,
//                 earnings,
//                 vehicleType,
//                 driverId: driver.id,
//                 pickupInfo: { distanceText, timeText, distanceKm: parseFloat(distanceInKm) },
//             });

//             return {
//                 id: driver.id,
//                 distance: distanceText,
//                 time: timeText,
//                 distanceInKm: parseFloat(distanceInKm),
//                 // ✅ NEW — FCM + socket dono ke liye structured data (trip & estimated earnings)
//                 request,
//                 // ✅ FCM + socket + response — teeno me yahi same payload
//                 payload: buildNewRideRequestPayload({ driverId: driver.id, user, ride, useFor, distance: distanceText, time: timeText, request }),
//             };
//         });

//         console.log('📤 Sending immediate notifications for instant ride...');
//         await notifyDriversFirebase(drivers, ride.toObject(), user);

//         // Socket emit for instant ride
//         let socketNotified = 0;
//         if (global.io) {

//             global.io.activeDrivers?.forEach((driverData, driverId) => {
//                 if (driverData.useFor !== useFor) {
//                     console.log(`  ⛔ Skip driver ${driverId} (useFor: ${driverData.useFor})`);
//                     return;
//                 }
//                 const isNearby = nearbyDrivers.some(d => d._id.toString() === driverId);
//                 if (!isNearby) {
//                     console.log(`  ⛔ Skip driver ${driverId} — not in nearby list`);
//                     return;
//                 }
//                 const matchedDriver = drivers.find(d => d.id.toString() === driverId);

//                 // ✅ Socket payload = FCM notification payload (same payload)
//                 if (!matchedDriver?.payload) return;
//                 global.io.to(driverData.socketId).emit('newRideRequest', matchedDriver.payload);

//                 socketNotified++;
//                 console.log(`  ✅ Socket sent to ${useFor} driver: ${driverId}`);
//             });

//             console.log(`✅ activeDrivers map size: ${global.io.activeDrivers?.size || 0}`);
//             console.log(`✅ Socket notifications sent to ${socketNotified} "${useFor}" drivers`);

//             if (socketNotified === 0) {
//                 console.log(`⚠️ Socket map empty — FCM already sent to ${drivers.length} drivers`);
//             }
//         }

//         return res.json({
//             code: '1',
//             message: req.t('success'),
//             price: ride.price || 0,
//             rideId: ride._id,
//             useFor,

//             // ✅ Phase 1 — backend-computed fare breakup
//             tripType,
//             fareDetails: {
//                 baseFare,
//                 distanceCharge,
//                 platformFee,
//                 surgeCharge,
//                 estimatedTotal,
//             },

//             // ✅ NEW — driver side kya gaya (nearest driver ka preview) + notify count
//             driversFound: drivers.length,
//             socketNotified,
//             driverRequest: drivers[0]?.payload || null,
//         });

//     } catch (error) {
//         console.error('❌ bookRide Error:', error);
//         next(error);
//     }
// };

// exports.tempPayment = async (req, res, next) => {
//     try {
//         let request = await Ride.findById(req.body.requestId)
//             .populate({
//                 path: 'driver',
//                 populate: { path: 'type', select: '-__v -typeFor -distanceRate -capacity' },
//                 select: 'name profile phone',
//             })
//             .lean();

//         if (!request) return next(createError.BadRequest('Invalid requestId.'));

//         if (request.driver?.type)
//             request.type = multilingual(request.driver?.type, req);

//         request.driver.type = undefined;
//         request.otp = undefined;
//         request.__v = undefined;
//         request.status = undefined;
//         request.rideStatus = undefined;
//         request.isSchedule = undefined;
//         request.time = undefined;
//         request.distance = undefined;

//         await Ride.findByIdAndUpdate(request._id, {
//             status: 'Completed',
//             rideStatus: 'complete',
//         }).catch(error => console.log('Error updating ride:', error));

//         sendOnlyNotification(req.user.fcmToken, {
//             title: 'Ride has been completed.',
//             body: 'Your ride has been successfully completed. Thank you for using our service!',
//         });

//         res.json({ code: '1', message: req.t('success'), data: request });
//     } catch (error) {
//         console.log('error:', error);
//         next(error);
//     }
// };

// // exports.cancelRide = async (req, res, next) => {
// //     try {
// //         const ride = await Ride.findById(req.body.rideId).populate('user driver', 'name fcmToken');

// //         if (
// //             !ride ||
// //             ['Completed', 'Cancelled', 'Expired'].includes(ride.status) ||
// //             ride.rideStatus === 'wayToDone'
// //         )
// //             return next(createError.NotFound('Ride not found with given id.'));

// //         ride.status = 'Cancelled';
// //         ride.cancellationReason = req.body.cancellationReason || 'No reason provided';

// //         await Promise.all([
// //             ride.save(),
// //             Driver.findByIdAndUpdate(ride.driver, { status: 'online' }),
// //         ]);

// //         sendOnlyNotification(ride.driver.fcmToken, {
// //             title: 'Ride has been cancelled.',
// //             body: `Your ride has been cancelled by ${ride.user.name}. Reason - ${ride.cancellationReason}.`,
// //         });

// //         global.io.to(ride.driver.toString()).emit('cancelRide', { ride });

// //         res.json({ code: '1', message: req.t('ride.cancel') });
// //     } catch (error) {
// //         next(error);
// //     }
// // };

// exports.cancelRide = async (req, res, next) => {
//     try {
//         const { rideId, cancelReasonId, customReason } = req.body;

//         if (!rideId) {
//             return next(createError.BadRequest('rideId is required.'));
//         }
//         if (!cancelReasonId) {
//             return next(createError.BadRequest('cancelReasonId is required.'));
//         }

//         const ride = await Ride.findById(rideId).populate('user driver', 'name fcmToken');

//         if (
//             !ride ||
//             ['Completed', 'Cancelled', 'Expired'].includes(ride.status) ||
//             ride.rideStatus === 'wayToDone'
//         )
//             return next(createError.NotFound('Ride not found with given id.'));

//         // ✅ Resolve cancellation reason from the dynamic Cancellation Policy
//         const reasonDoc = await CancelReason.findOne({
//             _id: cancelReasonId,
//             isActive: true,
//             appliesTo: { $in: ['ride', 'both'] },
//         });

//         if (!reasonDoc) {
//             return next(createError.BadRequest('Invalid cancelReasonId.'));
//         }

//         let reasonText;

//         if (reasonDoc.isOther) {
//             // ✅ "Other" select kiya hai — customReason ab COMPULSORY hai
//             if (!customReason || !customReason.trim()) {
//                 return next(createError.BadRequest('Please specify a reason for "Other".'));
//             }
//             reasonText = customReason.trim();
//         } else {
//             // ✅ Koi normal reason select kiya hai — customReason bheja bhi ho to IGNORE karo
//             reasonText = reasonDoc.reason;
//         }

//         ride.status = 'Cancelled';
//         ride.cancellationReason = reasonText;
//         ride.cancelReasonId = reasonDoc._id;

//         await Promise.all([
//             ride.save(),
//             Driver.findByIdAndUpdate(ride.driver, { status: 'online' }),
//         ]);

//         sendOnlyNotification(ride.driver.fcmToken, {
//             title: 'Ride has been cancelled.',
//             body: `Your ride has been cancelled by ${ride.user.name}. Reason - ${ride.cancellationReason}.`,
//         });

//         global.io.to(ride.driver.toString()).emit('cancelRide', { ride });

//         res.json({ code: '1', message: req.t('ride.cancel') });
//     } catch (error) {
//         if (error.name === 'CastError') {
//             return next(createError.BadRequest('Invalid rideId or cancelReasonId.'));
//         }
//         next(error);
//     }
// };

// exports.getRides = async (req, res, next) => {
//     try {
//         const type = (req.query.type || 'all').toLowerCase();

//         if (!['upcoming', 'past', 'all'].includes(type)) {
//             return next(createError.BadRequest('type must be "upcoming", "past", or "all"'));
//         }

//         const now = new Date();
//         const baseFilter = { user: req.user.id };

//         // ================= COMMON POPULATE & PROCESS FUNCTION =================
//         const processRides = async (rides) => {
//             return Promise.all(
//                 rides.map(async (ride) => {
//                     const transaction = await Transaction.findOne({
//                         $or: [
//                             { rideId: ride._id },
//                             { rideId: ride._id.toString() },
//                             { referenceId: ride._id }
//                         ]
//                     }).sort({ createdAt: -1 }).lean();

//                     // ================= VEHICLE TYPE =================
//                     let vehicleType = null;
//                     let vehicleTypeImage = null;
//                     let rideMode = null;
//                     let vehicleImage = null;

//                     if (ride.driver?.type) {
//                         const lang = req.language ||
//                             req.headers['accept-language']?.slice(0, 2) ||
//                             'en';

//                         vehicleType = ride.driver.type[lang]?.name
//                             || ride.driver.type.en?.name
//                             || null;

//                         vehicleTypeImage = ride.driver.type.image || null;
//                     }

//                     if (ride.driver?.useFor) {
//                         rideMode = ride.driver.useFor.toLowerCase().trim();
//                     }
//                     if (!rideMode && ride.driver?.type?.typeFor) {
//                         rideMode = ride.driver.type.typeFor.toLowerCase();
//                     }

//                     if (rideMode === 'taxi' || rideMode === 'car') {
//                         vehicleImage = "/img/taxi.png";
//                     } else if (rideMode === 'bike') {
//                         vehicleImage = "/img/bike.png";
//                     }

//                     // ================= PAYMENT METHOD =================
//                     let paymentMethod = transaction?.paymentMethod || null;
//                     let paymentImage = null;

//                     if (paymentMethod) {
//                         const method = paymentMethod.toLowerCase().trim();
//                         paymentMethod = method.charAt(0).toUpperCase() + method.slice(1);

//                         if (method === 'cash') {
//                             paymentImage = "/img/cash.png";
//                         } else if (method === 'wallet') {
//                             paymentImage = "/img/wallet.png";
//                         } else if (['stripe', 'card', 'online'].includes(method)) {
//                             paymentImage = "/img/stripe.png";
//                         }
//                     }

//                     const tripDate = ride.isSchedule && ride.scheduleTime
//                         ? ride.scheduleTime
//                         : ride.createdAt;

//                     const isPastStatus = ['Completed', 'Cancelled', 'Expired'].includes(ride.status);
//                     const isFutureScheduled = ride.isSchedule && ride.scheduleTime && new Date(ride.scheduleTime) > now;

//                     const rideGroup = isPastStatus
//                         ? 'Past'
//                         : (isFutureScheduled || ['Ongoing', 'Upcoming'].includes(ride.status))
//                             ? 'Upcoming'
//                             : 'Past';

//                     return {
//                         ...ride,
//                         rideMode,
//                         vehicleType,
//                         vehicleTypeImage,
//                         vehicleImage,
//                         paymentMethod,
//                         paymentImage,
//                         paymentStatus: transaction?.status || null,
//                         amount: transaction?.amount || null,
//                         scheduledTime: ride.isSchedule ? ride.scheduleTime : null,
//                         tripDate,
//                         rideGroup,
//                         fareDetails: {
//                             baseFare: ride.baseFare || 0,
//                             distanceCharge: ride.distanceCharge || 0,
//                             platformFee: ride.platformFee || 0,
//                             surgeCharge: ride.surgeCharge || 0,
//                             estimatedTotal: ride.estimatedTotal || ride.price || 0,
//                         },
//                     };
//                 })
//             );
//         };

//         // ================= FILTER =================
//         let upcomingFilter = {
//             ...baseFilter,
//             $or: [
//                 { status: { $in: ['Ongoing', 'Upcoming'] } },
//                 {
//                     isSchedule: true,
//                     scheduleTime: { $gt: now },
//                     status: { $nin: ['Completed', 'Cancelled', 'Expired'] }
//                 }
//             ]
//         };

//         let pastFilter = {
//             ...baseFilter,
//             $or: [
//                 { status: { $in: ['Completed', 'Cancelled', 'Expired'] } },
//                 {
//                     isSchedule: true,
//                     scheduleTime: { $lte: now },
//                     status: { $nin: ['Ongoing', 'Upcoming'] }
//                 }
//             ]
//         };

//         // ================= FETCH =================
//         if (type === 'upcoming') {
//             let rides = await Ride.find(upcomingFilter)
//                 .populate('user', 'name phone')
//                 .populate({
//                     path: 'driver',
//                     match: { isDeleted: false },
//                     select: 'name profile phone rating useFor type',
//                     populate: {
//                         path: 'type',
//                         select: 'en fr ar typeFor image'
//                     }
//                 })
//                 .select('-__v')
//                 .sort('-_id')
//                 .lean();

//             rides = await processRides(rides);

//             return res.json({
//                 code: '1',
//                 message: req.t('success'),
//                 type: 'upcoming',
//                 count: rides.length,
//                 rides
//             });
//         }

//         if (type === 'past') {
//             let rides = await Ride.find(pastFilter)
//                 .populate('user', 'name phone')
//                 .populate({
//                     path: 'driver',
//                     match: { isDeleted: false },
//                     select: 'name profile phone rating useFor type',
//                     populate: {
//                         path: 'type',
//                         select: 'en fr ar typeFor image'
//                     }
//                 })
//                 .select('-__v')
//                 .sort('-_id')
//                 .lean();

//             rides = await processRides(rides);

//             return res.json({
//                 code: '1',
//                 message: req.t('success'),
//                 type: 'past',
//                 count: rides.length,
//                 rides
//             });
//         }

//         // ================= type = 'all' → Upcoming & Past ALAG-ALAG =================
//         const [upcomingRidesRaw, pastRidesRaw] = await Promise.all([
//             Ride.find(upcomingFilter)
//                 .populate('user', 'name phone')
//                 .populate({
//                     path: 'driver',
//                     match: { isDeleted: false },
//                     select: 'name profile phone rating useFor type',
//                     populate: {
//                         path: 'type',
//                         select: 'en fr ar typeFor image'
//                     }
//                 })
//                 .select('-__v')
//                 .sort('-_id')
//                 .lean(),

//             Ride.find(pastFilter)
//                 .populate('user', 'name phone')
//                 .populate({
//                     path: 'driver',
//                     match: { isDeleted: false },
//                     select: 'name profile phone rating useFor type',
//                     populate: {
//                         path: 'type',
//                         select: 'en fr ar typeFor image'
//                     }
//                 })
//                 .select('-__v')
//                 .sort('-_id')
//                 .lean()
//         ]);

//         const [upcoming, past] = await Promise.all([
//             processRides(upcomingRidesRaw),
//             processRides(pastRidesRaw)
//         ]);

//         res.json({
//             code: '1',
//             message: req.t('success'),
//             type: 'all',
//             upcomingCount: upcoming.length,
//             pastCount: past.length,
//             upcoming,   // ← Scheduled + Ongoing rides (payment bhi dikhega agar hua hai)
//             past        // ← Completed / Cancelled / Expired
//         });

//     } catch (error) {
//         console.log('❌ getRides Error:', error);
//         next(error);
//     }
// };

// exports.addRating = async (req, res, next) => {
//     try {
//         const { driverId, rating: newRating, comment } = req.body;

//         let updatedRating = await Rating.findOne({ driver: driverId, user: req.user.id });

//         if (updatedRating) {
//             updatedRating.rating = newRating;
//             updatedRating.comment = comment;
//         } else {
//             updatedRating = new Rating({ driver: driverId, user: req.user.id, rating: newRating, comment });
//         }
//         await updatedRating.save();

//         Rating.aggregate([
//             { $match: { driver: updatedRating.driver } },
//             { $group: { _id: '$driver', averageRating: { $avg: '$rating' } } },
//         ]).then(averageRatings => {
//             const averageRating = averageRatings[0].averageRating.toFixed(1);
//             Driver.findByIdAndUpdate(driverId, { rating: averageRating }).exec();
//         });

//         res.json({ code: '1', message: req.t('rating.added'), rating: updatedRating });
//     } catch (error) {
//         if (error.name == 'CastError')
//             return next(createError.BadRequest('Invalid driverId.'));
//         next(error);
//     }
// };

// // ✅ Fare Details — Choose Ride card tap karne par modal ke liye
// // Phase 1 MVP Fare System: backend-driven trip classification + fare breakup.
// exports.getFareDetails = async (req, res, next) => {
//     try {
//         const { type, pickupLat, pickupLng, endLat, endLng } = req.body;

//         if (!type) {
//             return next(createError.BadRequest('type (vehicle type id) is required.'));
//         }
//         if (!pickupLat || !pickupLng || !endLat || !endLng) {
//             return next(createError.BadRequest('All four coordinates are required.'));
//         }

//         const [vehicleType, fareConfig] = await Promise.all([
//             Type.findById(type),
//             getActiveFareConfig(FareConfig),
//         ]);

//         if (!vehicleType) {
//             return next(createError.BadRequest('Invalid vehicle type id.'));
//         }

//         const distanceMeters = geolib.getDistance(
//             { latitude: Number(pickupLat), longitude: Number(pickupLng) },
//             { latitude: Number(endLat), longitude: Number(endLng) }
//         );
//         const distanceKm = distanceMeters / 1000;

//         const fareResult = calculateFare({ distanceKm, fareConfig });

//         // ✅ UI-matching response — exactly matches Fare Details modal
//         res.json({
//             code: '1',
//             message: 'Fare details fetched successfully',
//             data: {
//                 tripType: fareResult.tripType,
//                 distanceKm: fareResult.distanceKm,
//                 baseFare: fareResult.baseFare,
//                 distanceCharge: fareResult.distanceCharge,
//                 distanceChargeBreakdown: fareResult.distanceChargeBreakdown, // dynamic per-mile-band detail
//                 effectiveRatePerMile: fareResult.perMileRate,
//                 platformFee: fareResult.platformFee,
//                 surgeCharge: fareResult.surgeCharge,
//                 estimatedTotal: fareResult.estimatedTotal,
//                 fees: fareResult.fees,
//             },
//         });
//     } catch (error) {
//         console.error('❌ getFareDetails Error:', error);
//         if (error.name === 'CastError') {
//             return next(createError.BadRequest('Invalid type id.'));
//         }
//         next(error);
//     }
// };

// // Call this inside your ride-completion controller
// exports.updateOfferProgress = async (userId, ride) => {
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
//             // We recalculate on the fly in getOffers, so nothing to store
//             // (or you can increment currentCount if you prefer)
//         }
//         else if (offer.progressType === 'consecutive_days') {
//             const rideDate = new Date(ride.createdAt).setHours(0, 0, 0, 0);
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
//                     progress.consecutiveDays = 1; // streak broken
//                 }
//                 // same day → do nothing
//             }
//             progress.lastRideDate = ride.createdAt;
//         }
//         else if (offer.progressType === 'rides_in_time_window') {
//             // check if ride time falls in window
//             const rideHour = new Date(ride.createdAt).getHours();
//             const rideMin = new Date(ride.createdAt).getMinutes();
//             const rideTime = rideHour * 60 + rideMin;

//             const [sH, sM] = offer.timeWindowStart.split(':').map(Number);
//             const [eH, eM] = offer.timeWindowEnd.split(':').map(Number);
//             const startMin = sH * 60 + sM;
//             const endMin = eH * 60 + eM;

//             if (rideTime >= startMin && rideTime <= endMin) {
//                 progress.currentCount += 1;
//             }
//         }

//         // check completion
//         const current = offer.progressType === 'consecutive_days'
//             ? progress.consecutiveDays
//             : progress.currentCount;

//         if (current >= offer.targetCount) {
//             progress.isCompleted = true;
//             progress.completedAt = now;
//             // credit wallet / create reward here
//             // await creditWallet(userId, offer.rewardValue);
//         }

//         await progress.save();
//     }
// };

// // ===================== USER RIDE HISTORY =====================
// const UH_CURRENCY = process.env.CURRENCY_SYMBOL || '$';
// const UH_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
// const UH_DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
// const UH_FINAL = ['Completed', 'Cancelled', 'Expired'];

// const uhPad = n => String(n).padStart(2, '0');
// const uhEscape = s => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// const uhIsId = id => /^[a-f\d]{24}$/i.test(String(id));
// const uhCap = s => (s ? String(s).charAt(0).toUpperCase() + String(s).slice(1) : null);
// const uhMoney = cents => (cents !== undefined && cents !== null ? Number((cents / 100).toFixed(2)) : null);

// const uhTz = raw =>
//     raw !== undefined && raw !== '' && Number.isFinite(Number(raw)) ? Number(raw) : null;

// // Date -> { y, mo (0-based), d, h, mi, wd }  (tz minutes ho to us timezone me, warna server local)
// const uhParts = (date, tz) => {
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
// const uhDateKey = p => `${p.y}-${uhPad(p.mo + 1)}-${uhPad(p.d)}`;
// const uhTime = p => `${p.h % 12 === 0 ? 12 : p.h % 12}:${uhPad(p.mi)} ${p.h >= 12 ? 'pm' : 'am'}`;

// // "33 min 45 sec" / "1 hr 5 mins" / "00:45:10" / "45" (minutes) -> seconds
// const uhDurationSeconds = value => {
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
//         return Math.round((h ? parseFloat(h[1]) * 3600 : 0) + (m ? parseFloat(m[1]) * 60 : 0) + (s ? parseFloat(s[1]) : 0));
//     }
//     const plain = parseFloat(str);
//     return Number.isFinite(plain) ? Math.round(plain * 60) : 0;
// };

// const uhFormatDuration = sec => {
//     if (!sec) return null;
//     const h = Math.floor(sec / 3600);
//     const m = Math.floor((sec % 3600) / 60);
//     const s = sec % 60;
//     return h > 0 ? `${h} hr ${uhPad(m)} min` : `${uhPad(m)} min ${uhPad(s)} sec`;
// };

// // "6.4 km" / "3 mi" / "850 m" / "6.4" -> km
// const uhDistanceKm = value => {
//     if (value === undefined || value === null) return null;
//     const str = String(value).toLowerCase().replace(/,/g, '');
//     const num = parseFloat(str);
//     if (!Number.isFinite(num)) return null;
//     if (/\b(mi|mile|miles)\b/.test(str)) return num * 1.609344;
//     if (/\d\s*m(?!i)\b/.test(str) && !/km/.test(str)) return num / 1000;
//     return num;
// };

// // Vehicle type ka naam (en/fr/ar), plain (lean) object se
// const uhTypeName = (type, req) => {
//     if (!type) return null;
//     const lang = req.language || String(req.headers['accept-language'] || '').slice(0, 2) || 'en';
//     return type[lang]?.name || type.en?.name || null;
// };

// // Ride status ka user ko dikhne wala text
// const uhStatusText = ride => {
//     if (ride.status === 'Completed') return 'Completed';
//     if (ride.status === 'Cancelled') return 'Cancelled';
//     if (ride.status === 'Expired') return 'Expired';
//     const map = {
//         start: 'Driver assigned',
//         wayToPickup: 'Driver is on the way',
//         arrived: 'Driver has arrived',
//         tripStarted: 'Trip in progress',
//         wayToDone: 'Reaching destination',
//         complete: 'Completed',
//     };
//     return map[ride.rideStatus] || ride.status;
// };

// // Fare breakup: booking time par save hui values; purani ride me nahi ho to engine se; last me price
// const uhFare = async (ride, fareConfig) => {
//     let baseFare = Number(ride.baseFare) || 0;
//     let distanceCharge = Number(ride.distanceCharge) || 0;
//     let platformFee = Number(ride.platformFee) || 0;
//     let surgeCharge = Number(ride.surgeCharge) || 0;
//     let total = Number(ride.estimatedTotal) || 0;
//     let tripType = ride.tripType || null;
//     let distanceKm = null;

//     const c = [ride.pickupLat, ride.pickupLng, ride.endLat, ride.endLng].map(Number);
//     const hasCoords = c.every(n => Number.isFinite(n) && n !== 0);

//     if (hasCoords) {
//         distanceKm = Number(
//             (geolib.getDistance({ latitude: c[0], longitude: c[1] }, { latitude: c[2], longitude: c[3] }) / 1000).toFixed(2)
//         );
//     }

//     if (!total && hasCoords) {
//         const cfg = fareConfig || (await getActiveFareConfig(FareConfig));
//         const f = calculateFare({ distanceKm, fareConfig: cfg });
//         ({ baseFare, distanceCharge, platformFee, surgeCharge } = f);
//         total = f.estimatedTotal;
//         tripType = tripType || f.tripType;
//     }

//     if (!total) total = Number(ride.price) || 0;

//     return { tripType, distanceKm, baseFare, distanceCharge, platformFee, surgeCharge, total };
// };

// // filter = today | yesterday | week | month | custom (startDate, endDate = YYYY-MM-DD)
// const uhRange = ({ dateFilter, startDate, endDate }, tz) => {
//     const toStart = (y, mo, d) =>
//         tz !== null ? new Date(Date.UTC(y, mo - 1, d) - tz * 60000) : new Date(y, mo - 1, d, 0, 0, 0, 0);
//     const toEnd = (y, mo, d) => new Date(toStart(y, mo, d).getTime() + 86400000 - 1);
//     const DAY = 86400000;

//     const t = uhParts(new Date(), tz);
//     const type = String(dateFilter || '').toLowerCase().replace(/[\s_-]/g, '');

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
//         const to = parse(endDate || startDate); // sirf ek date di ho to wahi ek din
//         if (!from || !to) return { ok: false };
//         const start = toStart(from.y, from.mo, from.d);
//         const end = toEnd(to.y, to.mo, to.d);
//         return start > end ? { ok: false } : { ok: true, start, end };
//     }
//     if (type) return { ok: false };
//     return { ok: true, start: null, end: null };
// };

// // Tab ke hisaab se mongo filter
// const uhTypeFilter = (type, now) => {
//     if (type === 'completed') return { status: 'Completed' };
//     if (type === 'cancelled') return { status: { $in: ['Cancelled', 'Expired'] } };
//     if (type === 'upcoming') {
//         return {
//             $or: [
//                 { status: { $in: ['Upcoming', 'Ongoing'] } },
//                 { isSchedule: true, scheduleTime: { $gt: now }, status: { $nin: UH_FINAL } },
//             ],
//         };
//     }
//     return {}; // all
// };

// // Ride ka card / detail ka common data
// const uhBuildItem = ({ ride, tx, fare, myRating, tz, todayKey, req }) => {
//     const isActive = ['Upcoming', 'Ongoing'].includes(ride.status);

//     const tripDate = new Date(
//         ride.status === 'Completed'
//             ? ride.completedAt || ride.createdAt
//             : ride.isSchedule && ride.scheduleTime
//             ? ride.scheduleTime
//             : ride.createdAt || Date.now()
//     );
//     const p = uhParts(tripDate, tz);
//     const dateKey = uhDateKey(p);

//     const durationSeconds = uhDurationSeconds(ride.time);
//     const km = uhDistanceKm(ride.distance);
//     const distanceKm = km !== null ? Number(km.toFixed(1)) : fare.distanceKm;

//     const paymentRaw = tx?.paymentMethod || tx?.source || tx?.method || ride.paymentMethod || null;
//     const amountPaid = uhMoney(tx?.amount);

//     const driver = ride.driver
//         ? {
//               id: String(ride.driver._id),
//               name: ride.driver.name || null,
//               profile: ride.driver.profile || null,
//               phone: ride.driver.phone || null,
//               countryCode: ride.driver.country_code || null,
//               rating: ride.driver.rating || 0,
//               vehiclePlateNumber: ride.driver.plateNumber || null,
//               vehiclePhoto: ride.driver.vehiclePhoto || null,
//               vehicleType: uhTypeName(ride.driver.type, req),
//           }
//         : null;

//     return {
//         rideId: String(ride._id),
//         status: ride.status,                 // Upcoming | Ongoing | Completed | Cancelled | Expired
//         statusText: uhStatusText(ride),
//         rideStatus: ride.rideStatus,
//         isSchedule: !!ride.isSchedule,
//         scheduleTime: ride.isSchedule ? ride.scheduleTime || null : null,

//         // Date / time
//         tripDate,
//         date: dateKey,
//         dateTitle: dateKey === todayKey ? 'Today' : `${UH_DAYS[p.wd]}, ${UH_MONTHS[p.mo]} ${p.d}`,
//         tripTime: uhTime(p),
//         bookedAt: ride.createdAt || null,
//         completedAt: ride.completedAt || null,

//         // Locations
//         pickup: { address: ride.pickupAddress, latitude: Number(ride.pickupLat), longitude: Number(ride.pickupLng) },
//         drop: { address: ride.endAddress, latitude: Number(ride.endLat), longitude: Number(ride.endLng) },

//         // Trip
//         duration: uhFormatDuration(durationSeconds),
//         durationSeconds,
//         distance: distanceKm !== null && distanceKm !== undefined ? `${Number(distanceKm).toFixed(1)} km` : null,
//         distanceKm,

//         // Driver + vehicle
//         driver,
//         vehicleType: uhTypeName(ride.type, req),   // jo type user ne book kiya
//         vehicleTypeImage: ride.type?.image || null,

//         // Fare
//         currency: UH_CURRENCY,
//         total: fare.total,
//         amountPaid: amountPaid !== null ? amountPaid : isActive ? null : fare.total,
//         tripType: fare.tripType,
//         fareDetails: {
//             baseFare: fare.baseFare,
//             distanceCharge: fare.distanceCharge,
//             platformFee: fare.platformFee,
//             surgeCharge: fare.surgeCharge,
//             discount: uhMoney(tx?.discountAmount) || 0,
//             total: fare.total,
//         },

//         // Payment
//         paymentMethod: uhCap(paymentRaw),
//         paymentStatus: tx?.status || ride.paymentStatus || null,

//         // Ride ka OTP sirf chalti/aane wali ride me (driver ko batane ke liye)
//         otp: isActive ? ride.otp : null,

//         // Cancel
//         cancellationReason: ['Cancelled', 'Expired'].includes(ride.status) ? ride.cancellationReason || null : null,

//         // Rating (user ne is driver ko di ho to)
//         myRating: myRating ? { rating: myRating.rating, comment: myRating.comment || null } : null,

//         // App ke buttons ke liye
//         canCancel: isActive && ride.rideStatus !== 'wayToDone',
//         canRate: ride.status === 'Completed' && !myRating,
//     };
// };

// const UH_DRIVER_POPULATE = {
//     path: 'driver',
//     select: 'name profile phone country_code rating plateNumber vehiclePhoto type',
//     populate: { path: 'type', select: 'en fr ar typeFor image' },
// };

// // ---------------------------------------------------------------------
// // GET /api/user/ride-history
// // query: type = completed (default) | upcoming | cancelled | all
// //        dateFilter = today | yesterday | week | month | custom, startDate, endDate (YYYY-MM-DD)
// //        search (pickup/drop address, driver ka naam, ride id), page, limit, tzOffset (India = 330)
// // ---------------------------------------------------------------------
// exports.getRideHistory = async (req, res, next) => {
//     try {
//         const type = String(req.query.type || 'completed').toLowerCase().trim();
//         if (!['completed', 'upcoming', 'cancelled', 'all'].includes(type)) {
//             return next(createError.BadRequest('type must be one of: completed, upcoming, cancelled, all'));
//         }

//         const tz = uhTz(req.query.tzOffset);
//         const page = Math.max(parseInt(req.query.page) || 1, 1);
//         const limit = Math.min(Math.max(parseInt(req.query.limit) || 20, 1), 100);
//         const skip = (page - 1) * limit;
//         const search = String(req.query.search || '').trim();
//         const now = new Date();

//         const range = uhRange(req.query, tz);
//         if (!range.ok) {
//             return next(
//                 createError.BadRequest(
//                     'Invalid date filter. dateFilter = today | yesterday | week | month | custom ' +
//                         '(custom needs startDate as YYYY-MM-DD, endDate optional).'
//                 )
//             );
//         }

//         const and = [{ user: req.user.id }, uhTypeFilter(type, now)];

//         // Date: scheduled ride me scheduleTime, baaki me createdAt
//         if (range.start) {
//             and.push({
//                 $or: [
//                     { isSchedule: true, scheduleTime: { $gte: range.start, $lte: range.end } },
//                     { isSchedule: { $ne: true }, createdAt: { $gte: range.start, $lte: range.end } },
//                 ],
//             });
//         }

//         // Search
//         if (search) {
//             const rx = new RegExp(uhEscape(search), 'i');
//             const matchedDrivers = await Driver.find({ name: rx }).select('_id').limit(200).lean();

//             const or = [{ pickupAddress: rx }, { endAddress: rx }, { driver: { $in: matchedDrivers.map(d => d._id) } }];
//             if (uhIsId(search)) or.push({ _id: search });
//             and.push({ $or: or });
//         }

//         const query = { $and: and };

//         // Upcoming me jaldi wali pehle, baaki me nayi pehle
//         const sort = type === 'upcoming' ? { scheduleTime: 1, _id: 1 } : { _id: -1 };

//         const [rides, total, matched, completedCount, upcomingCount, cancelledCount] = await Promise.all([
//             Ride.find(query)
//                 .populate(UH_DRIVER_POPULATE)
//                 .populate('type', 'en fr ar typeFor image')
//                 .select('-user -__v')
//                 .sort(sort)
//                 .skip(skip)
//                 .limit(limit)
//                 .lean(),
//             Ride.countDocuments(query),
//             // Summary ke liye poore filter ki rides
//             Ride.find(query).select('_id status distance estimatedTotal price').lean(),
//             // Tab counts (date/search se independent)
//             Ride.countDocuments({ user: req.user.id, ...uhTypeFilter('completed', now) }),
//             Ride.countDocuments({ user: req.user.id, ...uhTypeFilter('upcoming', now) }),
//             Ride.countDocuments({ user: req.user.id, ...uhTypeFilter('cancelled', now) }),
//         ]);

//         // Transactions + user ki ratings, batch me (N+1 se bachne ke liye)
//         const driverIds = [...new Set(rides.map(r => r.driver && String(r.driver._id)).filter(Boolean))];

//         const [transactions, ratings, fareConfig] = await Promise.all([
//             Transaction.find({ rideId: { $in: matched.map(r => r._id) } }).sort({ createdAt: -1 }).lean(),
//             Rating.find({ user: req.user.id, driver: { $in: driverIds } }).lean(),
//             getActiveFareConfig(FareConfig),
//         ]);

//         const txByRide = {};
//         transactions.forEach(t => {
//             const key = String(t.rideId);
//             if (!txByRide[key]) txByRide[key] = t; // latest
//         });
//         const ratingByDriver = {};
//         ratings.forEach(r => (ratingByDriver[String(r.driver)] = r));

//         // Summary (poore filter ki, sirf page ki nahi)
//         const summary = { totalRides: matched.length, completedRides: 0, totalSpent: 0, totalKm: 0 };
//         matched.forEach(r => {
//             if (r.status !== 'Completed') return;
//             summary.completedRides++;
//             const tx = txByRide[String(r._id)];
//             summary.totalSpent += tx?.amount ? tx.amount / 100 : Number(r.estimatedTotal) || Number(r.price) || 0;
//             summary.totalKm += uhDistanceKm(r.distance) || 0;
//         });

//         const todayKey = uhDateKey(uhParts(now, tz));
//         const items = [];
//         for (const ride of rides) {
//             const fare = await uhFare(ride, fareConfig);
//             items.push(
//                 uhBuildItem({
//                     ride,
//                     tx: txByRide[String(ride._id)],
//                     fare,
//                     myRating: ride.driver ? ratingByDriver[String(ride.driver._id)] : null,
//                     tz,
//                     todayKey,
//                     req,
//                 })
//             );
//         }

//         // Date-wise groups (Today, Tue, Aug 9, ...)
//         const groups = [];
//         const index = {};
//         items.forEach(item => {
//             if (index[item.date] === undefined) {
//                 index[item.date] = groups.length;
//                 groups.push({ date: item.date, title: item.dateTitle, rides: [] });
//             }
//             groups[index[item.date]].rides.push(item);
//         });

//         res.json({
//             code: '1',
//             message: req.t('success'),
//             type,
//             counts: { completed: completedCount, upcoming: upcomingCount, cancelled: cancelledCount },
//             summary: {
//                 totalRides: summary.totalRides,
//                 completedRides: summary.completedRides,
//                 totalSpent: Number(summary.totalSpent.toFixed(2)),
//                 totalKm: Number(summary.totalKm.toFixed(1)),
//                 currency: UH_CURRENCY,
//             },
//             filter: { dateFilter: req.query.dateFilter || null, from: range.start, to: range.end, search: search || null },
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
// // GET /api/user/ride-history/:rideId   (Ride Details screen)
// // ---------------------------------------------------------------------
// exports.getRideHistoryDetail = async (req, res, next) => {
//     try {
//         const { rideId } = req.params;
//         if (!uhIsId(rideId)) return next(createError.BadRequest('Invalid rideId.'));

//         const tz = uhTz(req.query.tzOffset);

//         const ride = await Ride.findOne({ _id: rideId, user: req.user.id })
//             .populate(UH_DRIVER_POPULATE)
//             .populate('type', 'en fr ar typeFor image')
//             .select('-user -__v')
//             .lean();

//         if (!ride) return next(createError.NotFound('Ride not found.'));

//         const [tx, myRating, fareConfig] = await Promise.all([
//             Transaction.findOne({ rideId: ride._id }).sort({ createdAt: -1 }).lean(),
//             ride.driver ? Rating.findOne({ user: req.user.id, driver: ride.driver._id }).lean() : null,
//             getActiveFareConfig(FareConfig),
//         ]);

//         const fare = await uhFare(ride, fareConfig);
//         const todayKey = uhDateKey(uhParts(new Date(), tz));
//         const item = uhBuildItem({ ride, tx, fare, myRating, tz, todayKey, req });

//         res.json({
//             code: '1',
//             message: req.t('success'),
//             data: {
//                 ...item,

//                 // Payment ki poori detail
//                 payment: {
//                     method: item.paymentMethod,
//                     status: item.paymentStatus,
//                     amountPaid: item.amountPaid,
//                     couponCode: tx?.couponCode || null,
//                     discount: uhMoney(tx?.discountAmount) || 0,
//                     paidAt: tx?.createdAt || null,
//                     transactionId: tx ? String(tx._id) : null,
//                 },

//                 // Timeline
//                 timeline: {
//                     bookedAt: ride.createdAt || null,
//                     scheduledFor: ride.isSchedule ? ride.scheduleTime || null : null,
//                     completedAt: ride.completedAt || null,
//                 },
//             },
//         });
//     } catch (error) {
//         console.error('getRideHistoryDetail error:', error);
//         next(error);
//     }
// };


const geolib = require('geolib');
const createError = require('http-errors');
const { sendOnlyNotification } = require('../../utils/sendNotification');
const multilingual = require('../../utils/multilingual');
const notifyDriversFirebase = require('../../utils/notifyDriversFirebase');
const { buildRideRequestData, getEstimatedEarnings, buildNewRideRequestPayload } = require('../../utils/rideRequestPayload'); // ✅ NEW
const notifyDrivers = require('../../utils/notifyDrivers');
const generateCode = require('../../utils/generateCode');

const Type = require('../../models/typeModel');
const Charges = require('../../models/chargesModel');
const FareConfig = require('../../models/fareConfigModel');
const RideReq = require('../../models/rideReqModel');
const Ride = require('../../models/rideModel');
const Driver = require('../../models/driverModel');
const Rating = require('../../models/driverRatingModel');
const Transaction = require("../../models/transaction")
const { calculateFare, getActiveFareConfig } = require('../../utils/fareEngine');
const UserOfferProgress = require('../../models/userOfferProgressModel');
const CancelReason = require('../../models/cancelReasonModel'); 


// ✅ Single getVehicleTypes — useFor based matching
exports.getVehicleTypes = async (req, res, next) => {
    try {
        const { type, pickupLat, pickupLng, endLat, endLng } = req.body;

        console.log('\n========== GET VEHICLE TYPES ==========');
        console.log('type:', type, '| pickup:', pickupLat, pickupLng, '| end:', endLat, endLng);

        // 1. Validation
        if (!['taxi', 'bike'].includes(type?.toLowerCase())) {
            return next(createError.BadRequest('Invalid type. Must be "taxi" or "bike".'));
        }
        if (!pickupLat || !pickupLng || !endLat || !endLng) {
            return next(createError.BadRequest('All four coordinates are required.'));
        }

        // 'taxi' or 'bike' — exactly as stored in DB useFor field
        const requestedUseFor = type.toLowerCase();

        // 'Taxi' or 'Bike' — for Type model typeFor field
        const typeFor = requestedUseFor === 'bike' ? 'Bike' : 'Taxi';

        const radiusInMeters = Number(process.env.RADIUS_IN_METERS) || 5000;

        let nearbyDrivers = [];

        // ==================== 1. SOCKET MAP ====================
        if (global.io?.activeDrivers instanceof Map && global.io.activeDrivers.size > 0) {
            console.log(`✅ [SOCKET] Map size: ${global.io.activeDrivers.size}`);

            global.io.activeDrivers.forEach((driverData, driverId) => {
                console.log(`  Driver ${driverId}: status=${driverData.status} useFor=${driverData.useFor} type=${driverData.type} lat=${driverData.lat} lng=${driverData.lng}`);

                // ✅ useFor se match — DB se store hai, exact match karega
                if (driverData.status !== 'online') return;
                if (driverData.useFor !== requestedUseFor) return;
                if (driverData.lat == null || driverData.lng == null) return;
                if (isNaN(driverData.lat) || isNaN(driverData.lng)) return;

                const distance = geolib.getDistance(
                    { latitude: Number(pickupLat), longitude: Number(pickupLng) },
                    { latitude: driverData.lat, longitude: driverData.lng }
                );

                console.log(`  ✅ useFor matched | distance: ${distance}m`);

                if (distance <= radiusInMeters) {
                    nearbyDrivers.push({
                        driverId,
                        type: driverData.type || null,   // ObjectId string
                        lat: driverData.lat,
                        lng: driverData.lng,
                        distanceFromPickup: distance,
                        distanceKm: (distance / 1000).toFixed(1) + ' km'
                    });
                }
            });

            console.log(`✅ [SOCKET] Nearby ${requestedUseFor} drivers: ${nearbyDrivers.length}`);
        } else {
            console.warn('⚠️ [SOCKET] activeDrivers not available or empty');
        }

        // ==================== 2. DB FALLBACK ====================
        if (nearbyDrivers.length === 0) {
            console.log('[DB FALLBACK] Querying MongoDB...');

            const dbDrivers = await Driver.find({
                location: {
                    $near: {
                        $geometry: { type: 'Point', coordinates: [Number(pickupLng), Number(pickupLat)] },
                        $maxDistance: radiusInMeters,
                    },
                },
                useFor: requestedUseFor,   // ✅ useFor se match
                status: 'online',
                isDeleted: false,
            })
                .select('_id type location useFor')
                .populate('type', 'name typeFor _id');

            nearbyDrivers = dbDrivers.map(d => {
                const lat = d.location?.coordinates?.[1];
                const lng = d.location?.coordinates?.[0];
                let distance = 0;
                if (lat && lng) {
                    distance = geolib.getDistance(
                        { latitude: Number(pickupLat), longitude: Number(pickupLng) },
                        { latitude: lat, longitude: lng }
                    );
                }
                return {
                    driverId: d._id.toString(),
                    type: d.type?._id?.toString() || null,
                    lat, lng,
                    distanceFromPickup: distance,
                    distanceKm: (distance / 1000).toFixed(1) + ' km'
                };
            });

            console.log(`[DB] Found ${nearbyDrivers.length} nearby drivers`);
        }

        // ==================== 3. Types + Pricing (Phase 1 Fare Engine) ====================
        let [types, fareConfig] = await Promise.all([
            Type.find({ typeFor }).select('-__v -typeFor'),
            getActiveFareConfig(FareConfig),
        ]);

        console.log(`Types in DB for ${typeFor}:`, types.map(t => t._id.toString()));
        console.log(`Nearby driver types:`, nearbyDrivers.map(d => d.type));

        // Filter types jinke liye nearby driver hai
        let availableTypes = types.filter(t =>
            nearbyDrivers.some(d => d.type?.toString() === t._id.toString())
        );

        // ✅ Agar type match nahi hua but nearby drivers hain — sab types dikhao
        // (ye tab hota hai jab driver ka type DB se fetch nahi hua)
        if (availableTypes.length === 0 && nearbyDrivers.length > 0) {
            console.warn('⚠️ Type filter returned 0 — showing all types for this category');
            availableTypes = types;
        }

        availableTypes = availableTypes.map(t => multilingual(t, req));

        // Ride distance for pricing
        const rideDistanceMeters = geolib.getDistance(
            { latitude: Number(pickupLat), longitude: Number(pickupLng) },
            { latitude: Number(endLat), longitude: Number(endLng) }
        );
        const rideDistanceKm = rideDistanceMeters / 1000;

        // Phase 1 MVP Fare System — backend-driven, deterministic, same for
        // every vehicle type (no per-vehicle multiplier in Phase 1 scope).
        const fareResult = calculateFare({ distanceKm: rideDistanceKm, fareConfig });

        // Enrich each type with price + ETA
        availableTypes.forEach(vehicleType => {
            const driversOfThisType = nearbyDrivers.filter(
                d => d.type?.toString() === vehicleType._id.toString()
            );

            // Agar type match nahi — sab drivers use karo ETA ke liye
            const relevantDrivers = driversOfThisType.length > 0 ? driversOfThisType : nearbyDrivers;

            vehicleType.availableDrivers = relevantDrivers.length;
            vehicleType.nearbyDrivers = relevantDrivers;

            // Price — same fare engine result across trip/vehicle types (Phase 1)
            vehicleType.tripType = fareResult.tripType;
            vehicleType.estimatedPrice = fareResult.estimatedTotal;
            vehicleType.price = fareResult.estimatedTotal;
            vehicleType.fareBreakup = {
                baseFare: fareResult.baseFare,
                distanceCharge: fareResult.distanceCharge,
                platformFee: fareResult.platformFee,
                estimatedTotal: fareResult.estimatedTotal,
            };
            vehicleType.distanceRate = undefined;

            // ETA
            if (relevantDrivers.length > 0) {
                let totalMinutes = 0;
                relevantDrivers.forEach(d => {
                    if (d.lat != null && d.lng != null && !isNaN(d.lat) && !isNaN(d.lng)) {
                        const dist = geolib.getDistance(
                            { latitude: d.lat, longitude: d.lng },
                            { latitude: Number(pickupLat), longitude: Number(pickupLng) }
                        );
                        totalMinutes += (dist / 1000 / 30) * 60;
                    }
                });
                const avgMinutes = Math.max(1, Math.ceil(totalMinutes / relevantDrivers.length));
                vehicleType.estimatedArrivalMinutes = avgMinutes;
                vehicleType.time = avgMinutes;
            } else {
                vehicleType.estimatedArrivalMinutes = 0;
                vehicleType.time = 0;
            }
        });

        availableTypes.sort((a, b) => {
            if (a.estimatedArrivalMinutes === 0) return 1;
            if (b.estimatedArrivalMinutes === 0) return -1;
            return a.estimatedArrivalMinutes - b.estimatedArrivalMinutes;
        });

        console.log(`✅ Final: ${availableTypes.length} types | ${nearbyDrivers.length} drivers`);
        console.log('========== DONE ==========\n');

        return res.json({
            code: '1',
            message: 'Vehicle types fetched successfully',
            data: {
                types: availableTypes,
                nearbyVehicles: nearbyDrivers,
                ride: {
                    distanceKm: Number(rideDistanceKm.toFixed(2)),
                    tripType: fareResult.tripType,
                    fareBreakup: {
                        baseFare: fareResult.baseFare,
                        distanceCharge: fareResult.distanceCharge,
                        platformFee: fareResult.platformFee,
                        estimatedTotal: fareResult.estimatedTotal,
                    },
                    pickup: { lat: Number(pickupLat), lng: Number(pickupLng) },
                    dropoff: { lat: Number(endLat), lng: Number(endLng) }
                },
                search: {
                    radiusKm: (radiusInMeters / 1000).toFixed(1),
                    totalNearbyDrivers: nearbyDrivers.length,
                    source: (global.io?.activeDrivers?.size > 0) ? 'socket' : 'database'
                }
            }
        });

    } catch (err) {
        console.error('❌ getVehicleTypes Error:', err);
        next(err);
    }
};

// exports.bookRide = async (req, res, next) => {
//     try {
//         console.log('========== BOOK RIDE API CALLED ==========');
//         console.log('Request Body:', {
//             pickupAddress: req.body.pickupAddress,
//             pickupLat: req.body.pickupLat,
//             pickupLng: req.body.pickupLng,
//             endAddress: req.body.endAddress,
//             endLat: req.body.endLat,
//             endLng: req.body.endLng,
//             type: req.body.type,
//             useFor: req.body.useFor,
//             price: req.body.price,
//             isSchedule: req.body.isSchedule
//         });
//         const user = req.user;

//         const useFor = (req.body.useFor || '').toLowerCase().trim();
//         if (!['taxi', 'bike'].includes(useFor)) {
//             return next(createError.BadRequest('useFor is required and must be "taxi" or "bike"'));
//         }
//         console.log(`✅ Ride type: ${useFor} | Only ${useFor} drivers will be notified`);


//         // ✅ FIXED isSchedule (handle all cases)
//         const isSchedule =
//             req.body.isSchedule == true ||
//             req.body.isSchedule == 'true' ||
//             req.body.isSchedule == 1 ||
//             req.body.isSchedule == '1';

//         let scheduleTime = null;

//         // ✅ Proper validation and date parsing for scheduled ride
//         if (isSchedule) {
//             if (!req.body.scheduleTime) {
//                 return next(createError.BadRequest('scheduleTime is required for scheduled ride'));
//             }

//             scheduleTime = new Date(req.body.scheduleTime);

//             // Check if date is valid
//             if (isNaN(scheduleTime.getTime())) {
//                 return next(createError.BadRequest('Invalid scheduleTime format. Please send valid date'));
//             }

//             // Check if schedule time is in future
//             if (scheduleTime <= new Date()) {
//                 return next(createError.BadRequest('Schedule time must be in the future'));
//             }
//         }

//         // Find nearby drivers
//         const nearbyDrivers = await Driver.find({
//             location: {
//                 $near: {
//                     $geometry: { type: 'Point', coordinates: [req.body.pickupLng, req.body.pickupLat] },
//                     $maxDistance: process.env.RADIUS_IN_METERS || 5000,
//                 },
//             },
//             useFor: useFor,
//             // type: req.body.type,
//             status: 'online',
//             isDeleted: false,
//         }).limit(5);

//         if (nearbyDrivers.length === 0) {
//             return next(createError.BadRequest('No drivers available nearby'));
//         }

//         // ✅ Create Ride Request (FIXED isSchedule force)
//         const rideData = {
//             user: req.user.id,
//             pickupAddress: req.body.pickupAddress,
//             pickupLat: req.body.pickupLat,
//             pickupLng: req.body.pickupLng,
//             endAddress: req.body.endAddress,
//             endLat: req.body.endLat,
//             endLng: req.body.endLng,
//             type: req.body.type,
//             price: req.body.price,
//             isSchedule: isSchedule ? true : false
//         };

//         // ✅ Only add scheduleTime if scheduled
//         if (isSchedule && scheduleTime) {
//             rideData.scheduleTime = scheduleTime;
//         }

//         const ride = await RideReq.create(rideData);

//         await ride.populate('user', 'name phone');

//         console.log(`✅ Ride Request Created | ID: ${ride._id} | Scheduled: ${isSchedule}`);
//         console.log("DEBUG -> isSchedule:", isSchedule, "scheduleTime:", scheduleTime);

//         // ==================== SCHEDULED RIDE LOGIC ====================
//         if (isSchedule) {
//             const schedule = require('node-schedule');

//             schedule.scheduleJob(scheduleTime, async () => {
//                 try {
//                     console.log(`🔔 Scheduled Ride Time Reached! Sending notification for Ride: ${ride._id}`);

//                     const drivers = nearbyDrivers.map(driver => ({
//                         id: driver._id,
//                         distance: 'N/A',
//                         time: 'N/A'
//                     }));

//                     await notifyDriversFirebase(drivers, ride.toObject(), user);

//                     if (global.io) {
//                         global.io.emit('newScheduledRideRequest', {
//                             rideId: ride._id.toString(),
//                             message: `You have a scheduled ride at ${scheduleTime.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}`,
//                             pickup: { address: ride.pickupAddress },
//                             dropoff: { address: ride.endAddress },
//                             price: ride.price,
//                             scheduleTime: scheduleTime.toISOString(),
//                             useFor: useFor
//                         });
//                     }
//                 } catch (err) {
//                     console.error('Scheduled notification error:', err);
//                 }
//             });

//             console.log(`⏰ Ride scheduled for ${scheduleTime.toLocaleString()}`);

//             return res.json({
//                 code: '1',
//                 message: 'Scheduled ride booked successfully! Drivers will be notified at the scheduled time.',
//                 data: {
//                     rideId: ride._id,
//                     scheduleTime: scheduleTime.toISOString(),
//                     isSchedule: true,
//                     useFor
//                 }
//             });
//         }

//         // ==================== NORMAL (Instant) RIDE ====================
//         const drivers = nearbyDrivers.map((driver, index) => {
//             const driverLocation = {
//                 latitude: driver.location.coordinates[1],
//                 longitude: driver.location.coordinates[0],
//             };
//             const pickupLocation = {
//                 latitude: Number(ride.pickupLat),
//                 longitude: Number(ride.pickupLng),
//             };

//             const distanceInMeters = geolib.getDistance(driverLocation, pickupLocation);
//             const distanceInKm = (distanceInMeters / 1000).toFixed(1);
//             const timeInMinutes = Math.round((distanceInKm / 30) * 60);

//             const distanceText = distanceInMeters < 100
//                 ? `${distanceInMeters} meter away`
//                 : `${distanceInKm} km away`;

//             const timeText = timeInMinutes < 1
//                 ? 'less than a minute away'
//                 : `${timeInMinutes} minutes away`;

//             return {
//                 id: driver.id,
//                 distance: distanceText,
//                 time: timeText,
//                 distanceInKm: parseFloat(distanceInKm)
//             };
//         });

//         console.log('📤 Sending immediate notifications for instant ride...');
//         await notifyDriversFirebase(drivers, ride.toObject(), user);

//         // Socket emit for instant ride
//         // if (global.io) {
//         //     const rideObject = ride.toObject();
//         //     const rideDataForSocket = {
//         //         // rideId: ride._id.toString(),
//         //         // user: { name: ride.user?.name || 'Customer', phone: ride.user?.phone || '' },
//         //         // pickup: { address: ride.pickupAddress, lat: ride.pickupLat, lng: ride.pickupLng },
//         //         // dropoff: { address: ride.endAddress, lat: ride.endLat, lng: ride.endLng },
//         //         // price: ride.price || 0,
//         //         // distance: drivers[0]?.distance || 'N/A',
//         //         // estimatedTime: drivers[0]?.time || 'N/A',
//         //         // 
//         //         driverId: drivers[0]?.id || null,
//         //         userId: user.id,

//         //         ride: rideObject,

//         //         rideId: ride._id.toString(),

//         //         distance: drivers[0]?.distance || 'N/A',
//         //         time: drivers[0]?.time || 'N/A',
//         //         useFor: useFor,


//         //     };

//         //     global.io.emit('newRideRequest', rideDataForSocket);
//         // }

//         if (global.io) {
//             let socketNotified = 0;

//             global.io.activeDrivers?.forEach((driverData, driverId) => {
//                 if (driverData.useFor !== useFor) {
//                     console.log(`  ⛔ Skip driver ${driverId} (useFor: ${driverData.useFor})`);
//                     return;
//                 }
//                 const isNearby = nearbyDrivers.some(d => d._id.toString() === driverId);
//                 if (!isNearby) {
//                     console.log(`  ⛔ Skip driver ${driverId} — not in nearby list`);
//                     return;
//                 }
//                 const matchedDriver = drivers.find(d => d.id.toString() === driverId);

//                 global.io.to(driverData.socketId).emit('newRideRequest', {
//                     driverId: driverId,
//                     userId: user.id,
//                     ride: ride.toObject(),
//                     rideId: ride._id.toString(),
//                     distance: matchedDriver?.distance || 'N/A',
//                     time: matchedDriver?.time || 'N/A',
//                     useFor: useFor,
//                 });

//                 socketNotified++;
//                 console.log(`  ✅ Socket sent to ${useFor} driver: ${driverId}`);
//             });

//             console.log(`✅ activeDrivers map size: ${global.io.activeDrivers?.size || 0}`);
//             console.log(`✅ Socket notifications sent to ${socketNotified} "${useFor}" drivers`);

//             if (socketNotified === 0) {
//                 console.log(`⚠️ Socket map empty — FCM already sent to ${drivers.length} drivers`);
//             }
//         }

//         // return res.json({ code: '1', message: req.t('success'), });
//         return res.json({
//             code: '1',
//             message: req.t('success'),
//             price: ride.price || 0,
//             rideId: ride._id,
//             useFor
//         });

//     } catch (error) {
//         console.error('❌ bookRide Error:', error);
//         next(error);
//     }
// };

exports.bookRide = async (req, res, next) => {
    try {
        console.log('========== BOOK RIDE API CALLED ==========');
        console.log('Request Body:', {
            pickupAddress: req.body.pickupAddress,
            pickupLat: req.body.pickupLat,
            pickupLng: req.body.pickupLng,
            endAddress: req.body.endAddress,
            endLat: req.body.endLat,
            endLng: req.body.endLng,
            type: req.body.type,
            useFor: req.body.useFor,
            price: req.body.price,
            baseFare: req.body.baseFare,
            distanceCharge: req.body.distanceCharge,
            platformFee: req.body.platformFee,
            surgeCharge: req.body.surgeCharge,
            estimatedTotal: req.body.estimatedTotal,
            isSchedule: req.body.isSchedule
        });
        const user = req.user;

        const useFor = (req.body.useFor || '').toLowerCase().trim();
        if (!['taxi', 'bike'].includes(useFor)) {
            return next(createError.BadRequest('useFor is required and must be "taxi" or "bike"'));
        }
        console.log(`✅ Ride type: ${useFor} | Only ${useFor} drivers will be notified`);


        // ✅ FIXED isSchedule (handle all cases)
        const isSchedule =
            req.body.isSchedule == true ||
            req.body.isSchedule == 'true' ||
            req.body.isSchedule == 1 ||
            req.body.isSchedule == '1';

        let scheduleTime = null;

        // ✅ Proper validation and date parsing for scheduled ride
        if (isSchedule) {
            if (!req.body.scheduleTime) {
                return next(createError.BadRequest('scheduleTime is required for scheduled ride'));
            }

            scheduleTime = new Date(req.body.scheduleTime);

            // Check if date is valid
            if (isNaN(scheduleTime.getTime())) {
                return next(createError.BadRequest('Invalid scheduleTime format. Please send valid date'));
            }

            // Check if schedule time is in future
            if (scheduleTime <= new Date()) {
                return next(createError.BadRequest('Schedule time must be in the future'));
            }
        }

        // Find nearby drivers
        const nearbyDrivers = await Driver.find({
            location: {
                $near: {
                    $geometry: { type: 'Point', coordinates: [req.body.pickupLng, req.body.pickupLat] },
                    $maxDistance: process.env.RADIUS_IN_METERS || 5000,
                },
            },
            useFor: useFor,
            // type: req.body.type,
            status: 'online',
            isDeleted: false,
        }).limit(5);

        if (nearbyDrivers.length === 0) {
            return next(createError.BadRequest('No drivers available nearby'));
        }

        // ✅ Phase 1 Fare System — fare is ALWAYS recomputed on the backend
        // (never trusted from the client) so User, Driver & Admin always see
        // the exact same, tamper-proof number.
        const fareConfig = await getActiveFareConfig(FareConfig);
        const bookRideDistanceKm = geolib.getDistance(
            { latitude: Number(req.body.pickupLat), longitude: Number(req.body.pickupLng) },
            { latitude: Number(req.body.endLat), longitude: Number(req.body.endLng) }
        ) / 1000;
        const fareResult = calculateFare({ distanceKm: bookRideDistanceKm, fareConfig });

        const { tripType, baseFare, distanceCharge, platformFee, surgeCharge, estimatedTotal } = fareResult;

        // ✅ NEW — driver ka estimated earning (admin commission ke baad)
        const earnings = await getEstimatedEarnings(estimatedTotal);

        // ✅ NEW — vehicle type (name / capacity) driver ko dikhane ke liye
        let vehicleType = null;
        try {
            const Type = require('../../models/typeModel');
            const t = await Type.findById(req.body.type).select('en.name capacity').lean();
            if (t) vehicleType = { id: String(t._id), name: t.en?.name || null, capacity: t.capacity || null };
        } catch (e) { /* optional */ }

        console.log('DEBUG -> Client sent price:', req.body.price, req.body.estimatedTotal,
            '| Backend authoritative fare:', estimatedTotal, '| tripType:', tripType);

        // ✅ Create Ride Request (FIXED isSchedule force)
        const rideData = {
            user: req.user.id,
            pickupAddress: req.body.pickupAddress,
            pickupLat: req.body.pickupLat,
            pickupLng: req.body.pickupLng,
            endAddress: req.body.endAddress,
            endLat: req.body.endLat,
            endLng: req.body.endLng,
            type: req.body.type,
            price: estimatedTotal,
            isSchedule: isSchedule ? true : false,

            // ✅ Backend-computed fare breakdown snapshot (Phase 1)
            tripType,
            baseFare,
            distanceCharge,
            platformFee,
            surgeCharge,
            estimatedTotal,
        };

        // ✅ Only add scheduleTime if scheduled
        if (isSchedule && scheduleTime) {
            rideData.scheduleTime = scheduleTime;
        }

        const ride = await RideReq.create(rideData);

        await ride.populate('user', 'name phone');

        console.log(`✅ Ride Request Created | ID: ${ride._id} | Scheduled: ${isSchedule}`);
        console.log("DEBUG -> isSchedule:", isSchedule, "scheduleTime:", scheduleTime);
        console.log("DEBUG -> Fare breakdown:", { baseFare, distanceCharge, platformFee, surgeCharge, estimatedTotal });

        // ==================== SCHEDULED RIDE LOGIC ====================
        if (isSchedule) {
            const schedule = require('node-schedule');

            schedule.scheduleJob(scheduleTime, async () => {
                try {
                    console.log(`🔔 Scheduled Ride Time Reached! Sending notification for Ride: ${ride._id}`);

                    const drivers = nearbyDrivers.map(driver => {
                        const request = buildRideRequestData({
                            ride, user, useFor, tripDistanceKm: bookRideDistanceKm, earnings,
                            vehicleType, driverId: driver._id,
                        });
                        return {
                            id: driver._id,
                            distance: 'N/A',
                            time: 'N/A',
                            request,
                            // ✅ FCM + socket + response — teeno me yahi same payload
                            payload: buildNewRideRequestPayload({ driverId: driver._id, user, ride, useFor, request }),
                        };
                    });
                    const request = drivers[0]?.request;

                    await notifyDriversFirebase(drivers, ride.toObject(), user);

                    if (global.io) {
                        global.io.emit('newScheduledRideRequest', {
                            rideId: ride._id.toString(),
                            message: `You have a scheduled ride at ${scheduleTime.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}`,
                            pickup: { address: ride.pickupAddress },
                            dropoff: { address: ride.endAddress },
                            price: ride.price,
                            scheduleTime: scheduleTime.toISOString(),
                            useFor: useFor,
                            request, // ✅ NEW — trip + estimatedEarnings
                        });
                    }
                } catch (err) {
                    console.error('Scheduled notification error:', err);
                }
            });

            console.log(`⏰ Ride scheduled for ${scheduleTime.toLocaleString()}`);

            return res.json({
                code: '1',
                message: 'Scheduled ride booked successfully! Drivers will be notified at the scheduled time.',
                data: {
                    rideId: ride._id,
                    scheduleTime: scheduleTime.toISOString(),
                    isSchedule: true,
                    useFor,
                    driverRequest: nearbyDrivers[0] ? buildNewRideRequestPayload({
                        driverId: nearbyDrivers[0]._id, user, ride, useFor,
                        request: buildRideRequestData({
                            ride, user, useFor, tripDistanceKm: bookRideDistanceKm, earnings,
                            vehicleType, driverId: nearbyDrivers[0]._id,
                        }),
                    }) : null, // ✅ driver ko jo payload jayega uska preview (same payload)

                    // ✅ Phase 1 — backend-computed fare breakup
                    tripType,
                    fareDetails: {
                        baseFare,
                        distanceCharge,
                        platformFee,
                        surgeCharge,
                        estimatedTotal,
                    },
                }
            });
        }

        // ==================== NORMAL (Instant) RIDE ====================
        const drivers = nearbyDrivers.map((driver, index) => {
            const driverLocation = {
                latitude: driver.location.coordinates[1],
                longitude: driver.location.coordinates[0],
            };
            const pickupLocation = {
                latitude: Number(ride.pickupLat),
                longitude: Number(ride.pickupLng),
            };

            const distanceInMeters = geolib.getDistance(driverLocation, pickupLocation);
            const distanceInKm = (distanceInMeters / 1000).toFixed(1);
            const timeInMinutes = Math.round((distanceInKm / 30) * 60);

            const distanceText = distanceInMeters < 100
                ? `${distanceInMeters} meter away`
                : `${distanceInKm} km away`;

            const timeText = timeInMinutes < 1
                ? 'less than a minute away'
                : `${timeInMinutes} minutes away`;

            const request = buildRideRequestData({
                ride, user, useFor,
                tripDistanceKm: bookRideDistanceKm,
                earnings,
                vehicleType,
                driverId: driver.id,
                pickupInfo: { distanceText, timeText, distanceKm: parseFloat(distanceInKm) },
            });

            return {
                id: driver.id,
                distance: distanceText,
                time: timeText,
                distanceInKm: parseFloat(distanceInKm),
                // ✅ NEW — FCM + socket dono ke liye structured data (trip & estimated earnings)
                request,
                // ✅ FCM + socket + response — teeno me yahi same payload
                payload: buildNewRideRequestPayload({ driverId: driver.id, user, ride, useFor, distance: distanceText, time: timeText, request }),
            };
        });

        console.log('📤 Sending immediate notifications for instant ride...');
        await notifyDriversFirebase(drivers, ride.toObject(), user);

        // Socket emit for instant ride
        let socketNotified = 0;
        if (global.io) {

            global.io.activeDrivers?.forEach((driverData, driverId) => {
                if (driverData.useFor !== useFor) {
                    console.log(`  ⛔ Skip driver ${driverId} (useFor: ${driverData.useFor})`);
                    return;
                }
                const isNearby = nearbyDrivers.some(d => d._id.toString() === driverId);
                if (!isNearby) {
                    console.log(`  ⛔ Skip driver ${driverId} — not in nearby list`);
                    return;
                }
                const matchedDriver = drivers.find(d => d.id.toString() === driverId);

                // ✅ Socket payload = FCM notification payload (same payload)
                if (!matchedDriver?.payload) return;
                global.io.to(driverData.socketId).emit('newRideRequest', matchedDriver.payload);

                socketNotified++;
                console.log(`  ✅ Socket sent to ${useFor} driver: ${driverId}`);
            });

            console.log(`✅ activeDrivers map size: ${global.io.activeDrivers?.size || 0}`);
            console.log(`✅ Socket notifications sent to ${socketNotified} "${useFor}" drivers`);

            if (socketNotified === 0) {
                console.log(`⚠️ Socket map empty — FCM already sent to ${drivers.length} drivers`);
            }
        }

        return res.json({
            code: '1',
            message: req.t('success'),
            price: ride.price || 0,
            rideId: ride._id,
            useFor,

            // ✅ Phase 1 — backend-computed fare breakup
            tripType,
            fareDetails: {
                baseFare,
                distanceCharge,
                platformFee,
                surgeCharge,
                estimatedTotal,
            },

            // ✅ NEW — driver side kya gaya (nearest driver ka preview) + notify count
            driversFound: drivers.length,
            socketNotified,
            driverRequest: drivers[0]?.payload || null,
        });

    } catch (error) {
        console.error('❌ bookRide Error:', error);
        next(error);
    }
};

exports.tempPayment = async (req, res, next) => {
    try {
        let request = await Ride.findById(req.body.requestId)
            .populate({
                path: 'driver',
                populate: { path: 'type', select: '-__v -typeFor -distanceRate -capacity' },
                select: 'name profile phone',
            })
            .lean();

        if (!request) return next(createError.BadRequest('Invalid requestId.'));

        if (request.driver?.type)
            request.type = multilingual(request.driver?.type, req);

        request.driver.type = undefined;
        request.otp = undefined;
        request.__v = undefined;
        request.status = undefined;
        request.rideStatus = undefined;
        request.isSchedule = undefined;
        request.time = undefined;
        request.distance = undefined;

        await Ride.findByIdAndUpdate(request._id, {
            status: 'Completed',
            rideStatus: 'complete',
        }).catch(error => console.log('Error updating ride:', error));

        sendOnlyNotification(req.user.fcmToken, {
            title: 'Ride has been completed.',
            body: 'Your ride has been successfully completed. Thank you for using our service!',
        });

        res.json({ code: '1', message: req.t('success'), data: request });
    } catch (error) {
        console.log('error:', error);
        next(error);
    }
};

// exports.cancelRide = async (req, res, next) => {
//     try {
//         const ride = await Ride.findById(req.body.rideId).populate('user driver', 'name fcmToken');

//         if (
//             !ride ||
//             ['Completed', 'Cancelled', 'Expired'].includes(ride.status) ||
//             ride.rideStatus === 'wayToDone'
//         )
//             return next(createError.NotFound('Ride not found with given id.'));

//         ride.status = 'Cancelled';
//         ride.cancellationReason = req.body.cancellationReason || 'No reason provided';

//         await Promise.all([
//             ride.save(),
//             Driver.findByIdAndUpdate(ride.driver, { status: 'online' }),
//         ]);

//         sendOnlyNotification(ride.driver.fcmToken, {
//             title: 'Ride has been cancelled.',
//             body: `Your ride has been cancelled by ${ride.user.name}. Reason - ${ride.cancellationReason}.`,
//         });

//         global.io.to(ride.driver.toString()).emit('cancelRide', { ride });

//         res.json({ code: '1', message: req.t('ride.cancel') });
//     } catch (error) {
//         next(error);
//     }
// };

exports.cancelRide = async (req, res, next) => {
    try {
        const { rideId, cancelReasonId, customReason } = req.body;

        if (!rideId) {
            return next(createError.BadRequest('rideId is required.'));
        }
        if (!cancelReasonId) {
            return next(createError.BadRequest('cancelReasonId is required.'));
        }

        const ride = await Ride.findById(rideId).populate('user driver', 'name fcmToken');

        if (
            !ride ||
            ['Completed', 'Cancelled', 'Expired'].includes(ride.status) ||
            ride.rideStatus === 'wayToDone'
        )
            return next(createError.NotFound('Ride not found with given id.'));

        // ✅ Resolve cancellation reason from the dynamic Cancellation Policy
        const reasonDoc = await CancelReason.findOne({
            _id: cancelReasonId,
            isActive: true,
            appliesTo: { $in: ['ride', 'both'] },
        });

        if (!reasonDoc) {
            return next(createError.BadRequest('Invalid cancelReasonId.'));
        }

        let reasonText;

        if (reasonDoc.isOther) {
            // ✅ "Other" select kiya hai — customReason ab COMPULSORY hai
            if (!customReason || !customReason.trim()) {
                return next(createError.BadRequest('Please specify a reason for "Other".'));
            }
            reasonText = customReason.trim();
        } else {
            // ✅ Koi normal reason select kiya hai — customReason bheja bhi ho to IGNORE karo
            reasonText = reasonDoc.reason;
        }

        ride.status = 'Cancelled';
        ride.cancellationReason = reasonText;
        ride.cancelReasonId = reasonDoc._id;

        await Promise.all([
            ride.save(),
            Driver.findByIdAndUpdate(ride.driver, { status: 'online' }),
        ]);

        sendOnlyNotification(ride.driver.fcmToken, {
            title: 'Ride has been cancelled.',
            body: `Your ride has been cancelled by ${ride.user.name}. Reason - ${ride.cancellationReason}.`,
        });

        global.io.to(ride.driver.toString()).emit('cancelRide', { ride });

        res.json({ code: '1', message: req.t('ride.cancel') });
    } catch (error) {
        if (error.name === 'CastError') {
            return next(createError.BadRequest('Invalid rideId or cancelReasonId.'));
        }
        next(error);
    }
};

exports.getRides = async (req, res, next) => {
    try {
        const type = (req.query.type || 'all').toLowerCase();

        if (!['upcoming', 'past', 'all'].includes(type)) {
            return next(createError.BadRequest('type must be "upcoming", "past", or "all"'));
        }

        const now = new Date();
        const baseFilter = { user: req.user.id };

        // ================= COMMON POPULATE & PROCESS FUNCTION =================
        const processRides = async (rides) => {
            return Promise.all(
                rides.map(async (ride) => {
                    const transaction = await Transaction.findOne({
                        $or: [
                            { rideId: ride._id },
                            { rideId: ride._id.toString() },
                            { referenceId: ride._id }
                        ]
                    }).sort({ createdAt: -1 }).lean();

                    // ================= VEHICLE TYPE =================
                    let vehicleType = null;
                    let vehicleTypeImage = null;
                    let rideMode = null;
                    let vehicleImage = null;

                    if (ride.driver?.type) {
                        const lang = req.language ||
                            req.headers['accept-language']?.slice(0, 2) ||
                            'en';

                        vehicleType = ride.driver.type[lang]?.name
                            || ride.driver.type.en?.name
                            || null;

                        vehicleTypeImage = ride.driver.type.image || null;
                    }

                    if (ride.driver?.useFor) {
                        rideMode = ride.driver.useFor.toLowerCase().trim();
                    }
                    if (!rideMode && ride.driver?.type?.typeFor) {
                        rideMode = ride.driver.type.typeFor.toLowerCase();
                    }

                    if (rideMode === 'taxi' || rideMode === 'car') {
                        vehicleImage = "/img/taxi.png";
                    } else if (rideMode === 'bike') {
                        vehicleImage = "/img/bike.png";
                    }

                    // ================= PAYMENT METHOD =================
                    let paymentMethod = transaction?.paymentMethod || null;
                    let paymentImage = null;

                    if (paymentMethod) {
                        const method = paymentMethod.toLowerCase().trim();
                        paymentMethod = method.charAt(0).toUpperCase() + method.slice(1);

                        if (method === 'cash') {
                            paymentImage = "/img/cash.png";
                        } else if (method === 'wallet') {
                            paymentImage = "/img/wallet.png";
                        } else if (['stripe', 'card', 'online'].includes(method)) {
                            paymentImage = "/img/stripe.png";
                        }
                    }

                    const tripDate = ride.isSchedule && ride.scheduleTime
                        ? ride.scheduleTime
                        : ride.createdAt;

                    const isPastStatus = ['Completed', 'Cancelled', 'Expired'].includes(ride.status);
                    const isFutureScheduled = ride.isSchedule && ride.scheduleTime && new Date(ride.scheduleTime) > now;

                    const rideGroup = isPastStatus
                        ? 'Past'
                        : (isFutureScheduled || ['Ongoing', 'Upcoming'].includes(ride.status))
                            ? 'Upcoming'
                            : 'Past';

                    // ✅ amount / tip / total (dollars) — tip payment ke time (wallet / cash / card) body me tipAmount se aati hai
                    const fareAmount = transaction && transaction.amount !== undefined && transaction.amount !== null
                        ? Number((transaction.amount / 100).toFixed(2))
                        : Number(ride.estimatedTotal || ride.price || 0);
                    const tipAmount = Number(ride.tipAmount || (transaction?.tipAmount ? transaction.tipAmount / 100 : 0) || 0);
                    const totalAmount = Number((fareAmount + tipAmount).toFixed(2));

                    return {
                        ...ride,
                        rideMode,
                        vehicleType,
                        vehicleTypeImage,
                        vehicleImage,
                        paymentMethod,
                        paymentImage,
                        paymentStatus: transaction?.status || null,
                        amount: transaction?.amount || null,          // purana field (cents) — change nahi kiya
                        tipAmount,                                     // ✅ tip alag (dollars)
                        totalAmount,                                   // ✅ amount + tip (dollars)
                        paymentSummary: { amount: fareAmount, tip: tipAmount, total: totalAmount },
                        scheduledTime: ride.isSchedule ? ride.scheduleTime : null,
                        tripDate,
                        rideGroup,
                        fareDetails: {
                            baseFare: ride.baseFare || 0,
                            distanceCharge: ride.distanceCharge || 0,
                            platformFee: ride.platformFee || 0,
                            surgeCharge: ride.surgeCharge || 0,
                            estimatedTotal: ride.estimatedTotal || ride.price || 0,
                        },
                    };
                })
            );
        };

        // ================= FILTER =================
        let upcomingFilter = {
            ...baseFilter,
            $or: [
                { status: { $in: ['Ongoing', 'Upcoming'] } },
                {
                    isSchedule: true,
                    scheduleTime: { $gt: now },
                    status: { $nin: ['Completed', 'Cancelled', 'Expired'] }
                }
            ]
        };

        let pastFilter = {
            ...baseFilter,
            $or: [
                { status: { $in: ['Completed', 'Cancelled', 'Expired'] } },
                {
                    isSchedule: true,
                    scheduleTime: { $lte: now },
                    status: { $nin: ['Ongoing', 'Upcoming'] }
                }
            ]
        };

        // ================= FETCH =================
        if (type === 'upcoming') {
            let rides = await Ride.find(upcomingFilter)
                .populate('user', 'name phone')
                .populate({
                    path: 'driver',
                    match: { isDeleted: false },
                    select: 'name profile phone rating useFor type',
                    populate: {
                        path: 'type',
                        select: 'en fr ar typeFor image'
                    }
                })
                .select('-__v')
                .sort('-_id')
                .lean();

            rides = await processRides(rides);

            return res.json({
                code: '1',
                message: req.t('success'),
                type: 'upcoming',
                count: rides.length,
                rides
            });
        }

        if (type === 'past') {
            let rides = await Ride.find(pastFilter)
                .populate('user', 'name phone')
                .populate({
                    path: 'driver',
                    match: { isDeleted: false },
                    select: 'name profile phone rating useFor type',
                    populate: {
                        path: 'type',
                        select: 'en fr ar typeFor image'
                    }
                })
                .select('-__v')
                .sort('-_id')
                .lean();

            rides = await processRides(rides);

            return res.json({
                code: '1',
                message: req.t('success'),
                type: 'past',
                count: rides.length,
                rides
            });
        }

        // ================= type = 'all' → Upcoming & Past ALAG-ALAG =================
        const [upcomingRidesRaw, pastRidesRaw] = await Promise.all([
            Ride.find(upcomingFilter)
                .populate('user', 'name phone')
                .populate({
                    path: 'driver',
                    match: { isDeleted: false },
                    select: 'name profile phone rating useFor type',
                    populate: {
                        path: 'type',
                        select: 'en fr ar typeFor image'
                    }
                })
                .select('-__v')
                .sort('-_id')
                .lean(),

            Ride.find(pastFilter)
                .populate('user', 'name phone')
                .populate({
                    path: 'driver',
                    match: { isDeleted: false },
                    select: 'name profile phone rating useFor type',
                    populate: {
                        path: 'type',
                        select: 'en fr ar typeFor image'
                    }
                })
                .select('-__v')
                .sort('-_id')
                .lean()
        ]);

        const [upcoming, past] = await Promise.all([
            processRides(upcomingRidesRaw),
            processRides(pastRidesRaw)
        ]);

        res.json({
            code: '1',
            message: req.t('success'),
            type: 'all',
            upcomingCount: upcoming.length,
            pastCount: past.length,
            upcoming,   // ← Scheduled + Ongoing rides (payment bhi dikhega agar hua hai)
            past        // ← Completed / Cancelled / Expired
        });

    } catch (error) {
        console.log('❌ getRides Error:', error);
        next(error);
    }
};

exports.addRating = async (req, res, next) => {
    try {
        // ✅ rideId (optional): bheja to rating us ride ki hogi (Trip Completed screen).
        //    Nahi bheja to purana behaviour: user+driver ki ek rating update hoti hai.
        const { driverId, rideId, rating: newRating, comment } = req.body;

        let driverIdToUse = driverId;
        let updatedRating;

        if (rideId) {
            const rideDoc = await Ride.findOne({ _id: rideId, user: req.user.id }).select('driver status');
            if (!rideDoc) return next(createError.NotFound('Ride not found.'));
            if (rideDoc.status !== 'Completed') return next(createError.BadRequest('You can rate only after the trip is completed.'));
            if (!rideDoc.driver) return next(createError.BadRequest('No driver found for this ride.'));
            if (driverId && String(rideDoc.driver) !== String(driverId)) return next(createError.BadRequest('driverId does not match this ride.'));

            driverIdToUse = String(rideDoc.driver);
            updatedRating = await Rating.findOne({ ride: rideId, user: req.user.id });
            if (updatedRating) {
                updatedRating.rating = newRating;
                updatedRating.comment = comment;
            } else {
                updatedRating = new Rating({ driver: driverIdToUse, user: req.user.id, ride: rideId, rating: newRating, comment });
            }
        } else {
            updatedRating = await Rating.findOne({ driver: driverId, user: req.user.id, ride: { $exists: false } });
            if (updatedRating) {
                updatedRating.rating = newRating;
                updatedRating.comment = comment;
            } else {
                updatedRating = new Rating({ driver: driverId, user: req.user.id, rating: newRating, comment });
            }
        }
        await updatedRating.save();

        Rating.aggregate([
            { $match: { driver: updatedRating.driver } },
            { $group: { _id: '$driver', averageRating: { $avg: '$rating' } } },
        ]).then(averageRatings => {
            const averageRating = averageRatings[0].averageRating.toFixed(1);
            Driver.findByIdAndUpdate(driverIdToUse, { rating: averageRating }).exec();
        });

        res.json({ code: '1', message: req.t('rating.added'), rating: updatedRating });
    } catch (error) {
        if (error.name == 'CastError')
            return next(createError.BadRequest('Invalid driverId or rideId.'));
        next(error);
    }
};

// ✅ Fare Details — Choose Ride card tap karne par modal ke liye
// Phase 1 MVP Fare System: backend-driven trip classification + fare breakup.
exports.getFareDetails = async (req, res, next) => {
    try {
        const { type, pickupLat, pickupLng, endLat, endLng } = req.body;

        if (!type) {
            return next(createError.BadRequest('type (vehicle type id) is required.'));
        }
        if (!pickupLat || !pickupLng || !endLat || !endLng) {
            return next(createError.BadRequest('All four coordinates are required.'));
        }

        const [vehicleType, fareConfig] = await Promise.all([
            Type.findById(type),
            getActiveFareConfig(FareConfig),
        ]);

        if (!vehicleType) {
            return next(createError.BadRequest('Invalid vehicle type id.'));
        }

        const distanceMeters = geolib.getDistance(
            { latitude: Number(pickupLat), longitude: Number(pickupLng) },
            { latitude: Number(endLat), longitude: Number(endLng) }
        );
        const distanceKm = distanceMeters / 1000;

        const fareResult = calculateFare({ distanceKm, fareConfig });

        // ✅ UI-matching response — exactly matches Fare Details modal
        res.json({
            code: '1',
            message: 'Fare details fetched successfully',
            data: {
                tripType: fareResult.tripType,
                distanceKm: fareResult.distanceKm,
                baseFare: fareResult.baseFare,
                distanceCharge: fareResult.distanceCharge,
                distanceChargeBreakdown: fareResult.distanceChargeBreakdown, // dynamic per-mile-band detail
                effectiveRatePerMile: fareResult.perMileRate,
                platformFee: fareResult.platformFee,
                surgeCharge: fareResult.surgeCharge,
                estimatedTotal: fareResult.estimatedTotal,
                fees: fareResult.fees,
            },
        });
    } catch (error) {
        console.error('❌ getFareDetails Error:', error);
        if (error.name === 'CastError') {
            return next(createError.BadRequest('Invalid type id.'));
        }
        next(error);
    }
};

// Call this inside your ride-completion controller
exports.updateOfferProgress = async (userId, ride) => {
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
            // We recalculate on the fly in getOffers, so nothing to store
            // (or you can increment currentCount if you prefer)
        }
        else if (offer.progressType === 'consecutive_days') {
            const rideDate = new Date(ride.createdAt).setHours(0, 0, 0, 0);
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
                    progress.consecutiveDays = 1; // streak broken
                }
                // same day → do nothing
            }
            progress.lastRideDate = ride.createdAt;
        }
        else if (offer.progressType === 'rides_in_time_window') {
            // check if ride time falls in window
            const rideHour = new Date(ride.createdAt).getHours();
            const rideMin = new Date(ride.createdAt).getMinutes();
            const rideTime = rideHour * 60 + rideMin;

            const [sH, sM] = offer.timeWindowStart.split(':').map(Number);
            const [eH, eM] = offer.timeWindowEnd.split(':').map(Number);
            const startMin = sH * 60 + sM;
            const endMin = eH * 60 + eM;

            if (rideTime >= startMin && rideTime <= endMin) {
                progress.currentCount += 1;
            }
        }

        // check completion
        const current = offer.progressType === 'consecutive_days'
            ? progress.consecutiveDays
            : progress.currentCount;

        if (current >= offer.targetCount) {
            progress.isCompleted = true;
            progress.completedAt = now;
            // credit wallet / create reward here
            // await creditWallet(userId, offer.rewardValue);
        }

        await progress.save();
    }
};

// ===================== USER RIDE HISTORY =====================
const UH_CURRENCY = process.env.CURRENCY_SYMBOL || '$';
const UH_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const UH_DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const UH_FINAL = ['Completed', 'Cancelled', 'Expired'];

const uhPad = n => String(n).padStart(2, '0');
const uhEscape = s => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const uhIsId = id => /^[a-f\d]{24}$/i.test(String(id));
const uhCap = s => (s ? String(s).charAt(0).toUpperCase() + String(s).slice(1) : null);
const uhMoney = cents => (cents !== undefined && cents !== null ? Number((cents / 100).toFixed(2)) : null);

const uhTz = raw =>
    raw !== undefined && raw !== '' && Number.isFinite(Number(raw)) ? Number(raw) : null;

// Date -> { y, mo (0-based), d, h, mi, wd }  (tz minutes ho to us timezone me, warna server local)
const uhParts = (date, tz) => {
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
const uhDateKey = p => `${p.y}-${uhPad(p.mo + 1)}-${uhPad(p.d)}`;
const uhTime = p => `${p.h % 12 === 0 ? 12 : p.h % 12}:${uhPad(p.mi)} ${p.h >= 12 ? 'pm' : 'am'}`;

// "33 min 45 sec" / "1 hr 5 mins" / "00:45:10" / "45" (minutes) -> seconds
const uhDurationSeconds = value => {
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
        return Math.round((h ? parseFloat(h[1]) * 3600 : 0) + (m ? parseFloat(m[1]) * 60 : 0) + (s ? parseFloat(s[1]) : 0));
    }
    const plain = parseFloat(str);
    return Number.isFinite(plain) ? Math.round(plain * 60) : 0;
};

const uhFormatDuration = sec => {
    if (!sec) return null;
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    return h > 0 ? `${h} hr ${uhPad(m)} min` : `${uhPad(m)} min ${uhPad(s)} sec`;
};

// "6.4 km" / "3 mi" / "850 m" / "6.4" -> km
const uhDistanceKm = value => {
    if (value === undefined || value === null) return null;
    const str = String(value).toLowerCase().replace(/,/g, '');
    const num = parseFloat(str);
    if (!Number.isFinite(num)) return null;
    if (/\b(mi|mile|miles)\b/.test(str)) return num * 1.609344;
    if (/\d\s*m(?!i)\b/.test(str) && !/km/.test(str)) return num / 1000;
    return num;
};

// Vehicle type ka naam (en/fr/ar), plain (lean) object se
const uhTypeName = (type, req) => {
    if (!type) return null;
    const lang = req.language || String(req.headers['accept-language'] || '').slice(0, 2) || 'en';
    return type[lang]?.name || type.en?.name || null;
};

// Ride status ka user ko dikhne wala text
const uhStatusText = ride => {
    if (ride.status === 'Completed') return 'Completed';
    if (ride.status === 'Cancelled') return 'Cancelled';
    if (ride.status === 'Expired') return 'Expired';
    const map = {
        start: 'Driver assigned',
        wayToPickup: 'Driver is on the way',
        arrived: 'Driver has arrived',
        tripStarted: 'Trip in progress',
        wayToDone: 'Reaching destination',
        complete: 'Completed',
    };
    return map[ride.rideStatus] || ride.status;
};

// Fare breakup: booking time par save hui values; purani ride me nahi ho to engine se; last me price
const uhFare = async (ride, fareConfig) => {
    let baseFare = Number(ride.baseFare) || 0;
    let distanceCharge = Number(ride.distanceCharge) || 0;
    let platformFee = Number(ride.platformFee) || 0;
    let surgeCharge = Number(ride.surgeCharge) || 0;
    let total = Number(ride.estimatedTotal) || 0;
    let tripType = ride.tripType || null;
    let distanceKm = null;

    const c = [ride.pickupLat, ride.pickupLng, ride.endLat, ride.endLng].map(Number);
    const hasCoords = c.every(n => Number.isFinite(n) && n !== 0);

    if (hasCoords) {
        distanceKm = Number(
            (geolib.getDistance({ latitude: c[0], longitude: c[1] }, { latitude: c[2], longitude: c[3] }) / 1000).toFixed(2)
        );
    }

    if (!total && hasCoords) {
        const cfg = fareConfig || (await getActiveFareConfig(FareConfig));
        const f = calculateFare({ distanceKm, fareConfig: cfg });
        ({ baseFare, distanceCharge, platformFee, surgeCharge } = f);
        total = f.estimatedTotal;
        tripType = tripType || f.tripType;
    }

    if (!total) total = Number(ride.price) || 0;

    return { tripType, distanceKm, baseFare, distanceCharge, platformFee, surgeCharge, total };
};

// filter = today | yesterday | week | month | custom (startDate, endDate = YYYY-MM-DD)
const uhRange = ({ dateFilter, startDate, endDate }, tz) => {
    const toStart = (y, mo, d) =>
        tz !== null ? new Date(Date.UTC(y, mo - 1, d) - tz * 60000) : new Date(y, mo - 1, d, 0, 0, 0, 0);
    const toEnd = (y, mo, d) => new Date(toStart(y, mo, d).getTime() + 86400000 - 1);
    const DAY = 86400000;

    const t = uhParts(new Date(), tz);
    const type = String(dateFilter || '').toLowerCase().replace(/[\s_-]/g, '');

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
        const to = parse(endDate || startDate); // sirf ek date di ho to wahi ek din
        if (!from || !to) return { ok: false };
        const start = toStart(from.y, from.mo, from.d);
        const end = toEnd(to.y, to.mo, to.d);
        return start > end ? { ok: false } : { ok: true, start, end };
    }
    if (type) return { ok: false };
    return { ok: true, start: null, end: null };
};

// Tab ke hisaab se mongo filter
const uhTypeFilter = (type, now) => {
    if (type === 'completed') return { status: 'Completed' };
    if (type === 'cancelled') return { status: { $in: ['Cancelled', 'Expired'] } };
    if (type === 'upcoming') {
        return {
            $or: [
                { status: { $in: ['Upcoming', 'Ongoing'] } },
                { isSchedule: true, scheduleTime: { $gt: now }, status: { $nin: UH_FINAL } },
            ],
        };
    }
    return {}; // all
};

// Trip ka asli distance + duration
//  - duration : asli (tripStartedAt / arrivedAt -> completedAt); na ho to distance se estimate (30 km/h).
//  - ride.time driver -> pickup ka ETA text hota hai ("less than a minute away"), usse parse karne par null aata tha.
const uhTripMetrics = ride => {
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
        if (actual >= 60 && actual <= 12 * 3600) {
            seconds = actual;
            type = 'actual';
        }
    }

    // Coordinates na hon to purana ride.time text last fallback
    if (!seconds) {
        const parsed = uhDurationSeconds(ride.time);
        if (parsed) {
            seconds = parsed;
            type = 'estimated';
        }
    }
    return { km, seconds, type };
};

// Ride ka card / detail ka common data
const uhBuildItem = ({ ride, tx, fare, myRating, tz, todayKey, req }) => {
    const isActive = ['Upcoming', 'Ongoing'].includes(ride.status);

    const tripDate = new Date(
        ride.status === 'Completed'
            ? ride.completedAt || ride.createdAt
            : ride.isSchedule && ride.scheduleTime
            ? ride.scheduleTime
            : ride.createdAt || Date.now()
    );
    const p = uhParts(tripDate, tz);
    const dateKey = uhDateKey(p);

    const metrics = uhTripMetrics(ride);
    const durationSeconds = metrics.seconds;
    const durationType = metrics.type;
    const km = metrics.km !== null ? metrics.km : uhDistanceKm(ride.distance);
    const distanceKm = km !== null && km !== undefined ? Number(Number(km).toFixed(1)) : fare.distanceKm;

    const paymentRaw = tx?.paymentMethod || tx?.source || tx?.method || ride.paymentMethod || null;
    const amountPaid = uhMoney(tx?.amount);

    const driver = ride.driver
        ? {
              id: String(ride.driver._id),
              name: ride.driver.name || null,
              profile: ride.driver.profile || null,
              phone: ride.driver.phone || null,
              countryCode: ride.driver.country_code || null,
              rating: ride.driver.rating || 0,
              vehiclePlateNumber: ride.driver.plateNumber || null,
              vehiclePhoto: ride.driver.vehiclePhoto || null,
              vehicleType: uhTypeName(ride.driver.type, req),
          }
        : null;

    return {
        rideId: String(ride._id),
        status: ride.status,                 // Upcoming | Ongoing | Completed | Cancelled | Expired
        statusText: uhStatusText(ride),
        rideStatus: ride.rideStatus,
        isSchedule: !!ride.isSchedule,
        scheduleTime: ride.isSchedule ? ride.scheduleTime || null : null,

        // Date / time
        tripDate,
        date: dateKey,
        dateTitle: dateKey === todayKey ? 'Today' : `${UH_DAYS[p.wd]}, ${UH_MONTHS[p.mo]} ${p.d}`,
        tripTime: uhTime(p),
        bookedAt: ride.createdAt || null,
        completedAt: ride.completedAt || null,

        // Locations
        pickup: { address: ride.pickupAddress, latitude: Number(ride.pickupLat), longitude: Number(ride.pickupLng) },
        drop: { address: ride.endAddress, latitude: Number(ride.endLat), longitude: Number(ride.endLng) },

        // Trip
        duration: uhFormatDuration(durationSeconds),
        durationSeconds,
        durationType, // 'actual' | 'estimated'
        distance: distanceKm !== null && distanceKm !== undefined ? `${Number(distanceKm).toFixed(1)} km` : null,
        distanceKm,

        // Driver + vehicle
        driver,
        vehicleType: uhTypeName(ride.type, req),   // jo type user ne book kiya
        vehicleTypeImage: ride.type?.image || null,

        // Fare
        currency: UH_CURRENCY,
        total: fare.total,
        amountPaid: amountPaid !== null ? amountPaid : isActive ? null : fare.total,
        tripType: fare.tripType,
        fareDetails: {
            baseFare: fare.baseFare,
            distanceCharge: fare.distanceCharge,
            platformFee: fare.platformFee,
            surgeCharge: fare.surgeCharge,
            discount: uhMoney(tx?.discountAmount) || 0,
            total: fare.total,
        },

        // Payment
        paymentMethod: uhCap(paymentRaw),
        paymentStatus: tx?.status || ride.paymentStatus || null,

        // Ride ka OTP sirf chalti/aane wali ride me (driver ko batane ke liye)
        otp: isActive ? ride.otp : null,

        // Cancel
        cancellationReason: ['Cancelled', 'Expired'].includes(ride.status) ? ride.cancellationReason || null : null,

        // Rating (user ne is driver ko di ho to)
        myRating: myRating ? { rating: myRating.rating, comment: myRating.comment || null } : null,

        // App ke buttons ke liye
        canCancel: isActive && ride.rideStatus !== 'wayToDone',
        canRate: ride.status === 'Completed' && !myRating,
    };
};

const UH_DRIVER_POPULATE = {
    path: 'driver',
    select: 'name profile phone country_code rating plateNumber vehiclePhoto type',
    populate: { path: 'type', select: 'en fr ar typeFor image' },
};

// ---------------------------------------------------------------------
// GET /api/user/ride-history
// query: type = completed (default) | upcoming | cancelled | all
//        dateFilter = today | yesterday | week | month | custom, startDate, endDate (YYYY-MM-DD)
//        search (pickup/drop address, driver ka naam, ride id), page, limit, tzOffset (India = 330)
// ---------------------------------------------------------------------
exports.getRideHistory = async (req, res, next) => {
    try {
        const type = String(req.query.type || 'completed').toLowerCase().trim();
        if (!['completed', 'upcoming', 'cancelled', 'all'].includes(type)) {
            return next(createError.BadRequest('type must be one of: completed, upcoming, cancelled, all'));
        }

        const tz = uhTz(req.query.tzOffset);
        const page = Math.max(parseInt(req.query.page) || 1, 1);
        const limit = Math.min(Math.max(parseInt(req.query.limit) || 20, 1), 100);
        const skip = (page - 1) * limit;
        const search = String(req.query.search || '').trim();
        const now = new Date();

        const range = uhRange(req.query, tz);
        if (!range.ok) {
            return next(
                createError.BadRequest(
                    'Invalid date filter. dateFilter = today | yesterday | week | month | custom ' +
                        '(custom needs startDate as YYYY-MM-DD, endDate optional).'
                )
            );
        }

        const and = [{ user: req.user.id }, uhTypeFilter(type, now)];

        // Date: scheduled ride me scheduleTime, baaki me createdAt
        if (range.start) {
            and.push({
                $or: [
                    { isSchedule: true, scheduleTime: { $gte: range.start, $lte: range.end } },
                    { isSchedule: { $ne: true }, createdAt: { $gte: range.start, $lte: range.end } },
                ],
            });
        }

        // Search
        if (search) {
            const rx = new RegExp(uhEscape(search), 'i');
            const matchedDrivers = await Driver.find({ name: rx }).select('_id').limit(200).lean();

            const or = [{ pickupAddress: rx }, { endAddress: rx }, { driver: { $in: matchedDrivers.map(d => d._id) } }];
            if (uhIsId(search)) or.push({ _id: search });
            and.push({ $or: or });
        }

        const query = { $and: and };

        // Upcoming me jaldi wali pehle, baaki me nayi pehle
        const sort = type === 'upcoming' ? { scheduleTime: 1, _id: 1 } : { _id: -1 };

        const [rides, total, matched, completedCount, upcomingCount, cancelledCount] = await Promise.all([
            Ride.find(query)
                .populate(UH_DRIVER_POPULATE)
                .populate('type', 'en fr ar typeFor image')
                .select('-user -__v')
                .sort(sort)
                .skip(skip)
                .limit(limit)
                .lean(),
            Ride.countDocuments(query),
            // Summary ke liye poore filter ki rides
            Ride.find(query).select('_id status distance estimatedTotal price').lean(),
            // Tab counts (date/search se independent)
            Ride.countDocuments({ user: req.user.id, ...uhTypeFilter('completed', now) }),
            Ride.countDocuments({ user: req.user.id, ...uhTypeFilter('upcoming', now) }),
            Ride.countDocuments({ user: req.user.id, ...uhTypeFilter('cancelled', now) }),
        ]);

        // Transactions + user ki ratings, batch me (N+1 se bachne ke liye)
        const driverIds = [...new Set(rides.map(r => r.driver && String(r.driver._id)).filter(Boolean))];

        const [transactions, ratings, fareConfig] = await Promise.all([
            Transaction.find({ rideId: { $in: matched.map(r => r._id) } }).sort({ createdAt: -1 }).lean(),
            Rating.find({ user: req.user.id, driver: { $in: driverIds } }).lean(),
            getActiveFareConfig(FareConfig),
        ]);

        const txByRide = {};
        transactions.forEach(t => {
            const key = String(t.rideId);
            if (!txByRide[key]) txByRide[key] = t; // latest
        });
        const ratingByDriver = {};
        ratings.forEach(r => (ratingByDriver[String(r.driver)] = r));

        // Summary (poore filter ki, sirf page ki nahi)
        const summary = { totalRides: matched.length, completedRides: 0, totalSpent: 0, totalKm: 0 };
        matched.forEach(r => {
            if (r.status !== 'Completed') return;
            summary.completedRides++;
            const tx = txByRide[String(r._id)];
            summary.totalSpent += tx?.amount ? tx.amount / 100 : Number(r.estimatedTotal) || Number(r.price) || 0;
            summary.totalKm += uhDistanceKm(r.distance) || 0;
        });

        const todayKey = uhDateKey(uhParts(now, tz));
        const items = [];
        for (const ride of rides) {
            const fare = await uhFare(ride, fareConfig);
            items.push(
                uhBuildItem({
                    ride,
                    tx: txByRide[String(ride._id)],
                    fare,
                    myRating: ride.driver ? ratingByDriver[String(ride.driver._id)] : null,
                    tz,
                    todayKey,
                    req,
                })
            );
        }

        // Date-wise groups (Today, Tue, Aug 9, ...)
        const groups = [];
        const index = {};
        items.forEach(item => {
            if (index[item.date] === undefined) {
                index[item.date] = groups.length;
                groups.push({ date: item.date, title: item.dateTitle, rides: [] });
            }
            groups[index[item.date]].rides.push(item);
        });

        res.json({
            code: '1',
            message: req.t('success'),
            type,
            counts: { completed: completedCount, upcoming: upcomingCount, cancelled: cancelledCount },
            summary: {
                totalRides: summary.totalRides,
                completedRides: summary.completedRides,
                totalSpent: Number(summary.totalSpent.toFixed(2)),
                totalKm: Number(summary.totalKm.toFixed(1)),
                currency: UH_CURRENCY,
            },
            filter: { dateFilter: req.query.dateFilter || null, from: range.start, to: range.end, search: search || null },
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
// GET /api/user/ride-history/:rideId   (Ride Details screen)
// ---------------------------------------------------------------------
exports.getRideHistoryDetail = async (req, res, next) => {
    try {
        const { rideId } = req.params;
        if (!uhIsId(rideId)) return next(createError.BadRequest('Invalid rideId.'));

        const tz = uhTz(req.query.tzOffset);

        const ride = await Ride.findOne({ _id: rideId, user: req.user.id })
            .populate(UH_DRIVER_POPULATE)
            .populate('type', 'en fr ar typeFor image')
            .select('-user -__v')
            .lean();

        if (!ride) return next(createError.NotFound('Ride not found.'));

        const [tx, myRating, fareConfig] = await Promise.all([
            Transaction.findOne({ rideId: ride._id }).sort({ createdAt: -1 }).lean(),
            ride.driver ? Rating.findOne({ user: req.user.id, driver: ride.driver._id }).lean() : null,
            getActiveFareConfig(FareConfig),
        ]);

        const fare = await uhFare(ride, fareConfig);
        const todayKey = uhDateKey(uhParts(new Date(), tz));
        const item = uhBuildItem({ ride, tx, fare, myRating, tz, todayKey, req });

        res.json({
            code: '1',
            message: req.t('success'),
            data: {
                ...item,

                // Payment ki poori detail
                payment: {
                    method: item.paymentMethod,
                    status: item.paymentStatus,
                    amountPaid: item.amountPaid,
                    couponCode: tx?.couponCode || null,
                    discount: uhMoney(tx?.discountAmount) || 0,
                    paidAt: tx?.createdAt || null,
                    transactionId: tx ? String(tx._id) : null,
                },

                // Timeline
                timeline: {
                    bookedAt: ride.createdAt || null,
                    scheduledFor: ride.isSchedule ? ride.scheduleTime || null : null,
                    completedAt: ride.completedAt || null,
                },
            },
        });
    } catch (error) {
        console.error('getRideHistoryDetail error:', error);
        next(error);
    }
}