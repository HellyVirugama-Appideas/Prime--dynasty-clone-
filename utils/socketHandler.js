// const jwt = require('jsonwebtoken');
// const geolib = require('geolib');
// const Driver = require('../models/driverModel');
// const RideReq = require('../models/rideReqModel');
// const Ride = require('../models/rideModel');
// const User = require('../models/userModel');
// const { sendRideNotification } = require('../utils/sendNotification');
// const generateCode = require('../utils/generateCode');
// const generateRideOtp = require('../utils/generateRideOtp'); // ✅ NEW — 4 digit ride OTP
// // ✅ NEW — requestRide ke newRideRequest me book_ride jaisa hi payload bhejne ke liye
// const FareConfig = require('../models/fareConfigModel');
// const Type = require('../models/typeModel');
// const { calculateFare, getActiveFareConfig } = require('./fareEngine');
// const { getEstimatedEarnings, buildRideRequestData, buildNewRideRequestPayload, formatPickupInfo } = require('./rideRequestPayload');

// module.exports = (io) => {
//     const activeDrivers = new Map();

//     global.io = io;
//     global.io.activeDrivers = activeDrivers;

//     io.on('connection', (socket) => {
//         // console.log('New client connected:', socket.id);

//         // ==================== JOIN ====================
//         // ==================== JOIN EVENT (Updated - lat/lng support) ====================
//         // socket.on('join', (data) => {
//         //     try {
//         //         console.log('🔑 [JOIN] Received:', data);

//         //         if (!data?.token) {
//         //             return socket.emit('joinError', { message: 'Token is required' });
//         //         }

//         //         const decoded = jwt.verify(data.token, process.env.JWT_SECRET);

//         //         socket.userId = decoded._id;
//         //         socket.role = (data.role || 'user').toLowerCase();

//         //         socket.join(decoded._id.toString());

//         //         console.log(`✅ [JOIN SUCCESS] ID: ${decoded._id} | Role: ${socket.role}`);

//         //         if (socket.role === 'driver') {
//         //             const useFor = (data.useFor || 'taxi').toLowerCase();

//         //             const driverEntry = {
//         //                 socketId: socket.id,
//         //                 status: 'online',
//         //                 lat: data.lat ? Number(data.lat) : null,
//         //                 lng: data.lng ? Number(data.lng) : null,
//         //                 useFor: useFor,
//         //                 typeFor: useFor === 'bike' ? 'Bike' : 'Taxi'
//         //             };

//         //             activeDrivers.set(decoded._id.toString(), driverEntry);

//         //             socket.emit('joinSuccess', { message: 'Joined successfully' });

//         //             console.log(`🚗 [DRIVER ADDED] ID: ${decoded._id} | useFor: ${useFor} | Lat: ${driverEntry.lat} | Lng: ${driverEntry.lng} | Total: ${activeDrivers.size}`);
//         //         }


//         //     } catch (err) {
//         //         console.error('❌ [JOIN ERROR]:', err.message);
//         //         socket.emit('joinError', { message: 'Invalid or expired token' });
//         //     }
//         // });

//         // socket.on('join', async (data) => {   // ← add async here
//         //     try {
//         //         console.log('🔑 [JOIN] Received:', data);

//         //         if (!data?.token) {
//         //             return socket.emit('joinError', { message: 'Token is required' });
//         //         }

//         //         const decoded = jwt.verify(data.token, process.env.JWT_SECRET);

//         //         socket.userId = decoded._id;
//         //         socket.role = (data.role || 'user').toLowerCase();

//         //         socket.join(decoded._id.toString());

//         //         if (socket.role === 'driver') {
//         //             const useFor = (data.useFor || 'taxi').toLowerCase();

//         //             // ✅ Fetch type from DB
//         //             const dbDriver = await Driver.findById(decoded._id).select('type');

//         //             const driverEntry = {
//         //                 socketId: socket.id,
//         //                 status: 'online',
//         //                 lat: data.lat ? Number(data.lat) : null,
//         //                 lng: data.lng ? Number(data.lng) : null,
//         //                 useFor: useFor,
//         //                 typeFor: useFor === 'bike' ? 'Bike' : 'Taxi',
//         //                 type: dbDriver?.type?.toString() || null   // ✅ this was null before
//         //             };

//         //             activeDrivers.set(decoded._id.toString(), driverEntry);

//         //             socket.emit('joinSuccess', { message: 'Joined successfully' });

//         //             console.log(`🚗 [DRIVER ADDED] ID: ${decoded._id} | useFor: ${useFor} | type: ${driverEntry.type} | Total: ${activeDrivers.size}`);
//         //         }

//         //     } catch (err) {
//         //         console.error('❌ [JOIN ERROR]:', err.message);
//         //         socket.emit('joinError', { message: 'Invalid or expired token' });
//         //     }
//         // });

//         socket.on('join', async (data) => {
//             try {
//                 console.log('🔑 [JOIN] Received:', data);

//                 if (!data?.token) {
//                     return socket.emit('joinError', { message: 'Token is required' });
//                 }

//                 const decoded = jwt.verify(data.token, process.env.JWT_SECRET);

//                 socket.userId = decoded._id;
//                 socket.role = (data.role || 'user').toLowerCase();

//                 socket.join(decoded._id.toString());

//                 if (socket.role === 'driver') {

//                     // ✅ DB से driver fetch करो — useFor और type दोनों
//                     const dbDriver = await Driver.findById(decoded._id).select('type useFor');

//                     if (!dbDriver) {
//                         return socket.emit('joinError', { message: 'Driver not found in DB' });
//                     }

//                     // ✅ useFor DB से लो — data पर depend मत करो
//                     const useFor = (dbDriver.useFor || data.useFor || 'taxi').toLowerCase().trim();

//                     const driverEntry = {
//                         socketId: socket.id,
//                         status: 'online',
//                         lat: data.lat ? Number(data.lat) : null,
//                         lng: data.lng ? Number(data.lng) : null,
//                         useFor: useFor,                              // ✅ DB से आया
//                         typeFor: { taxi: 'Taxi', bike: 'Bike', rental: 'Rental', courier: 'Delivery' }[useFor] || useFor,
//                         type: dbDriver?.type?.toString() || null,   // ✅ DB से आया
//                     };

//                     activeDrivers.set(decoded._id.toString(), driverEntry);

//                     socket.emit('joinSuccess', { message: 'Joined successfully', useFor });

//                     console.log(`🚗 [DRIVER ADDED] ID: ${decoded._id} | useFor: ${useFor} | type: ${driverEntry.type} | Total: ${activeDrivers.size}`);
//                 } else {
//                     // User join
//                     console.log(`✅ [USER JOINED] ID: ${decoded._id}`);
//                     socket.emit('joinSuccess', { message: 'Joined successfully' });
//                 }

//             } catch (err) {
//                 console.error('❌ [JOIN ERROR]:', err.message);
//                 socket.emit('joinError', { message: 'Invalid or expired token' });
//             }
//         });
//         socket.on('setStatus', async (data) => {
//             const { status } = data;
//             if (!socket.userId) return;

//             const driverId = socket.userId.toString();
//             await Driver.findByIdAndUpdate(driverId, { status });

//             if (activeDrivers.has(driverId)) {
//                 activeDrivers.get(driverId).status = status;
//             }

//             socket.emit('getStatus', { status });
//         });

//         // ==================== RIDE REQUEST (User Side) ====================
//         socket.on('requestRide', async (rideData) => {
//             try {
//                 const userId = socket.userId;

//                 console.log('\n🚖 [REQUEST RIDE] Event received');
//                 console.log(`   userId   : ${userId}`);
//                 console.log(`   pickup   : ${rideData?.pickupAddress} (${rideData?.pickupLat}, ${rideData?.pickupLng})`);
//                 console.log(`   dropoff  : ${rideData?.endAddress} (${rideData?.endLat}, ${rideData?.endLng})`);
//                 console.log(`   typeFor  : ${rideData?.typeFor} | type: ${rideData?.type} | price(client): ${rideData?.price}`);

//                 // ✅ NEW — backend fare (book_ride jaisa) sirf driver payload ke trip/fare/earnings ke liye
//                 const fareConfig = await getActiveFareConfig(FareConfig);
//                 const tripDistanceKm = geolib.getDistance(
//                     { latitude: Number(rideData.pickupLat), longitude: Number(rideData.pickupLng) },
//                     { latitude: Number(rideData.endLat), longitude: Number(rideData.endLng) }
//                 ) / 1000;
//                 const fareResult = calculateFare({ distanceKm: tripDistanceKm, fareConfig });
//                 console.log(`   fare     : tripType=${fareResult.tripType} | distance=${tripDistanceKm.toFixed(2)} km | estimatedTotal=${fareResult.estimatedTotal}`);

//                 // Create Ride Request in DB
//                 const rideReq = await RideReq.create({
//                     user: userId,
//                     pickupAddress: rideData.pickupAddress,
//                     pickupLat: rideData.pickupLat,
//                     pickupLng: rideData.pickupLng,
//                     endAddress: rideData.endAddress,
//                     endLat: rideData.endLat,
//                     endLng: rideData.endLng,
//                     type: rideData.type,
//                     price: rideData.price,
//                     isSchedule: rideData.isSchedule || false,
//                     scheduleTime: rideData.scheduleTime,
//                     // ✅ NEW — fare breakup save (price upar jaisa client wala hi rakha hai)
//                     tripType: fareResult.tripType,
//                     baseFare: fareResult.baseFare,
//                     distanceCharge: fareResult.distanceCharge,
//                     platformFee: fareResult.platformFee,
//                     surgeCharge: fareResult.surgeCharge,
//                     estimatedTotal: fareResult.estimatedTotal,
//                 });
//                 console.log(`   ✅ RideReq saved | rideId: ${rideReq._id}`);

//                 await rideReq.populate('user', 'name phone profile');

//                 const rideObject = rideReq.toObject();
//                 delete rideObject.__v;
//                 delete rideObject.acceptedBy;

//                 // Find nearby drivers from activeDrivers Map (real-time)
//                 const nearbyDrivers = [];
//                 const pickupPoint = { latitude: Number(rideData.pickupLat), longitude: Number(rideData.pickupLng) };
//                 const radius = Number(process.env.RADIUS_IN_METERS) || 5000;

//                 activeDrivers.forEach((driverData, driverId) => {
//                     if (driverData.status !== 'online') return;

//                     const typeMatches = driverData.useFor === rideData.typeFor ||
//                         (driverData.driverInfo && driverData.driverInfo.typeFor === rideData.typeFor);

//                     if (!typeMatches || !driverData.lat || !driverData.lng) return;

//                     const distance = require('geolib').getDistance(pickupPoint, {
//                         latitude: driverData.lat,
//                         longitude: driverData.lng
//                     });

//                     if (distance <= radius) {
//                         nearbyDrivers.push({
//                             driverId,
//                             socketId: driverData.socketId,
//                             distance,
//                             lat: driverData.lat,
//                             lng: driverData.lng
//                         });
//                     }
//                 });

//                 console.log(`   🔍 nearby drivers found: ${nearbyDrivers.length} (radius ${radius} m, activeDrivers: ${activeDrivers.size})`);

//                 if (nearbyDrivers.length === 0) {
//                     console.log('   ⚠️  No drivers nearby → noDriversNearby emitted to user');
//                     socket.emit('noDriversNearby', { message: 'No drivers available nearby' });
//                     return;
//                 }

//                 // ✅ NEW — driver ka estimated earning + vehicle type (sab drivers ke liye same)
//                 const earnings = await getEstimatedEarnings(fareResult.estimatedTotal);
//                 let vehicleType = null;
//                 try {
//                     const t = await Type.findById(rideData.type).select('en.name capacity').lean();
//                     if (t) vehicleType = { id: String(t._id), name: t.en?.name || null, capacity: t.capacity || null };
//                 } catch (e) { /* optional */ }
//                 const useFor = String(rideData.typeFor || 'taxi').toLowerCase();
//                 // Notify all nearby drivers via Socket
//                 // ✅ newRideRequest ka payload bilkul book_ride (FCM + socket) jaisa hai
//                 nearbyDrivers.forEach(driver => {
//                     const pickupInfo = formatPickupInfo(driver.distance);
//                     const request = buildRideRequestData({
//                         ride: rideObject,
//                         user: rideObject.user,
//                         useFor,
//                         tripDistanceKm,
//                         earnings,
//                         vehicleType,
//                         driverId: driver.driverId,
//                         pickupInfo,
//                     });
//                     const payload = buildNewRideRequestPayload({
//                         driverId: driver.driverId,
//                         user: rideObject.user,
//                         ride: rideObject,
//                         useFor,
//                         distance: pickupInfo.distanceText,
//                         time: pickupInfo.timeText,
//                         request,
//                     });

//                     io.to(driver.socketId).emit('newRideRequest', payload);

//                     console.log(`   📤 [newRideRequest] → driver ${driver.driverId} | socket ${driver.socketId}`);
//                     console.log(`      distance: ${payload.distance} | time: ${payload.time} | earnings: ${earnings.display}`);
//                     console.log(`      payload keys: ${Object.keys(payload).join(', ')}`);
//                     console.log(`      payload size: ${Buffer.byteLength(JSON.stringify(payload))} bytes`);
//                 });
//                 console.log(`   ✅ newRideRequest sent to ${nearbyDrivers.length} driver(s) for ride ${rideReq._id}`);

//                 // Tell user we are waiting
//                 socket.emit('rideRequested', {
//                     rideId: rideReq._id,
//                     message: 'Searching for nearby drivers...'
//                 });

//             } catch (err) {
//                 console.error('❌ [REQUEST RIDE] error:', err);
//                 socket.emit('rideError', { message: 'Failed to request ride' });
//             }
//         });


//         // ==================== DRIVER ACCEPTS RIDE ====================
//         socket.on('acceptRide', async (data) => {
//             const { rideId, driverId } = data;
//             if (!driverId || !rideId) return;

//             try {
//                 const rideReq = await RideReq.findById(rideId);
//                 if (!rideReq || rideReq.acceptedBy) {
//                     socket.emit('rideAlreadyAccepted', { message: 'Ride already accepted by another driver' });
//                     return;
//                 }

//                 // Mark as accepted
//                 rideReq.acceptedBy = driverId;
//                 await rideReq.save();

//                 // Create actual Ride document
//                 const newRide = await Ride.create({
//                     ...rideReq.toObject(),
//                     driver: driverId,
//                     otp: generateRideOtp(), // ✅ 4 digit
//                     status: rideReq.isSchedule ? 'Upcoming' : 'Ongoing',
//                     rideStatus: 'start'
//                 });

//                 await newRide.populate([
//                     { path: 'user', select: 'name phone fcmToken' },
//                     {
//                         path: 'driver',
//                         populate: { path: 'type', select: '-__v -distanceRate -typeFor -capacity' },
//                         select: 'name profile phone'
//                     }
//                 ]);

//                 const rideResponse = newRide.toObject();
//                 rideResponse.type = require('../../utils/multilingual')(rideResponse.driver.type, {}); // adjust req if needed
//                 delete rideResponse.driver.type;
//                 delete rideResponse.__v;

//                 // Update driver status
//                 await Driver.findByIdAndUpdate(driverId, { status: 'busy' });

//                 // Notify USER via Socket + FCM
//                 const userSocketRoom = rideReq.user.toString();
//                 io.to(userSocketRoom).emit('rideAccepted', {
//                     ride: rideResponse,
//                     driver: {
//                         id: driverId,
//                         name: rideResponse.driver.name,
//                         phone: rideResponse.driver.phone,
//                         profile: rideResponse.driver.profile,
//                         lat: activeDrivers.get(driverId.toString())?.lat,
//                         lng: activeDrivers.get(driverId.toString())?.lng
//                     },
//                     message: 'Driver has accepted your ride!'
//                 });

//                 // FCM fallback
//                 const user = await User.findById(rideReq.user);
//                 if (user?.fcmToken) {
//                     await sendRideNotification(user.fcmToken, {
//                         title: 'Ride Accepted',
//                         body: `Driver ${rideResponse.driver.name} is on the way.`,
//                         ride: rideResponse
//                     });
//                 }

//                 // Confirm to Driver
//                 socket.emit('rideAcceptedSuccess', { rideId: newRide._id, ride: rideResponse });

//             } catch (err) {
//                 console.error('acceptRide error:', err);
//                 socket.emit('rideError', { message: 'Failed to accept ride' });
//             }
//         });

//         // ==================== SET LOCATION ====================
//         socket.on('setLocation', async (data) => {
//             try {
//                 const { lat, lng } = data;
//                 if (!socket.userId || !lat || !lng) return;

//                 const driverId = socket.userId.toString();

//                 if (activeDrivers.has(driverId)) {
//                     const d = activeDrivers.get(driverId);
//                     d.lat = Number(lat);
//                     d.lng = Number(lng);
//                     d.status = 'online';

//                     console.log(`📍 [LOCATION UPDATED] Driver ${driverId} → ${lat}, ${lng}`);
//                 }

//                 await Driver.findByIdAndUpdate(driverId, {
//                     'location.coordinates': [Number(lng), Number(lat)],
//                     status: 'online'
//                 });
//             } catch (err) {
//                 console.error('setLocation error:', err);
//             }
//         });
//         // ==================== LIVE TRACKING (Driver sends location) ====================
//         // socket.on('sendLiveTracking', async (data) => {
//         //     try {
//         //         const { rideId, latitude, longitude, bearing, speed } = data;

//         //         // ==================== VALIDATION ====================
//         //         if (!rideId) {
//         //             console.log('❌ sendLiveTracking: rideId missing');
//         //             return socket.emit('trackingError', { message: 'rideId is required' });
//         //         }

//         //         if (latitude == null || longitude == null) {
//         //             console.log('❌ sendLiveTracking: latitude or longitude missing');
//         //             return socket.emit('trackingError', { message: 'latitude and longitude are required' });
//         //         }

//         //         console.log(`📍 [LIVE TRACKING RECEIVED] Ride: ${rideId} | Lat: ${latitude}, Lng: ${longitude}`);

//         //         // ==================== FIND RIDE & USER ====================
//         //         const ride = await Ride.findById(rideId).select('user status driver');

//         //         if (!ride) {
//         //             console.log(`❌ sendLiveTracking: Ride not found - ${rideId}`);
//         //             return socket.emit('trackingError', { message: 'Ride not found' });
//         //         }

//         //         if (!['Ongoing', 'start', 'accepted'].includes(ride.status)) {
//         //             console.log(`⚠️  sendLiveTracking: Ride is not active. Current status: ${ride.status}`);
//         //             return socket.emit('trackingError', { message: 'Ride is not active anymore' });
//         //         }

//         //         const userId = ride.user.toString();

//         //         console.log(`✅ [LIVE TRACKING] Sending to User: ${userId} | Ride: ${rideId}`);

//         //         // ==================== SEND TO USER ====================
//         //         io.to(userId).emit('receiveLiveTracking', {
//         //             rideId: rideId.toString(),
//         //             latitude: Number(latitude),
//         //             longitude: Number(longitude),
//         //             bearing: bearing ? Number(bearing) : null,
//         //             speed: speed ? Number(speed) : null,
//         //             timestamp: new Date().toISOString()
//         //         });

//         //         // Optional: Driver ko bhi confirmation bhej sakte ho
//         //         socket.emit('trackingSent', {
//         //             success: true,
//         //             rideId,
//         //             message: 'Location sent to user successfully'
//         //         });

//         //         console.log(`🚀 Live location successfully sent to user ${userId}`);

//         //     } catch (err) {
//         //         console.error('❌ sendLiveTracking Error:', err);
//         //         socket.emit('trackingError', {
//         //             message: 'Failed to send live tracking',
//         //             error: err.message
//         //         });
//         //     }
//         // });


//         // ==================== LIVE TRACKING (DRIVER → USER) ====================
//         // FIXED + SUPER CLEAR LOGS (Send aur Receive dono alag-alag dikhega)
//         socket.on('sendLiveTracking', async (data) => {
//             try {
//                 const { rideId, latitude, longitude, bearing, speed } = data;

//                 // ====================== 1. SEND LIVE TRACKING RECEIVED FROM DRIVER ======================
//                 console.log('🔴 [SEND LIVE TRACKING] === RECEIVED FROM DRIVER ===');
//                 console.log(`   Ride ID     : ${rideId}`);
//                 console.log(`   Latitude    : ${latitude}`);
//                 console.log(`   Longitude   : ${longitude}`);
//                 console.log(`   Bearing     : ${bearing || 'N/A'}`);
//                 console.log(`   Speed       : ${speed || 'N/A'}`);
//                 console.log('   Timestamp   :', new Date().toISOString());

//                 // Validation
//                 if (!rideId) {
//                     console.log('❌ [SEND LIVE TRACKING] ERROR: rideId missing');
//                     return socket.emit('trackingError', { message: 'rideId is required' });
//                 }
//                 if (latitude == null || longitude == null) {
//                     console.log('❌ [SEND LIVE TRACKING] ERROR: latitude or longitude missing');
//                     return socket.emit('trackingError', { message: 'latitude and longitude are required' });
//                 }

//                 // Find ride & user
//                 const ride = await Ride.findById(rideId).select('user status driver');

//                 if (!ride) {
//                     console.log(`❌ [SEND LIVE TRACKING] ERROR: Ride not found - ${rideId}`);
//                     return socket.emit('trackingError', { message: 'Ride not found' });
//                 }

//                 // ✅ FIX — accept hote hi (status 'Upcoming') live tracking user tak jani chahiye.
//                 // Pehle sirf Ongoing/start/accepted allowed tha, isliye 'Arrived' API (jo status Ongoing karti hai)
//                 // call hone ke baad hi user ko location milti thi. Ab sirf khatam ho chuki rides block hoti hain.
//                 const TRACKING_BLOCKED_STATUSES = ['Completed', 'Cancelled', 'Expired'];
//                 if (TRACKING_BLOCKED_STATUSES.includes(ride.status)) {
//                     console.log(`⚠️  [SEND LIVE TRACKING] WARNING: Ride is finished. Status: ${ride.status}`);
//                     return socket.emit('trackingError', { message: 'Ride is not active anymore' });
//                 }

//                 const userId = ride.user.toString();

//                 console.log(`✅ [SEND LIVE TRACKING] SUCCESS - Ride validated | User ID: ${userId}`);

//                 // ====================== 2. RECEIVE LIVE TRACKING (Emitting to User) ======================
//                 const trackingPayload = {
//                     rideId: rideId.toString(),
//                     latitude: Number(latitude),
//                     longitude: Number(longitude),
//                     bearing: bearing ? Number(bearing) : null,
//                     speed: speed ? Number(speed) : null,
//                     timestamp: new Date().toISOString()
//                 };

//                 console.log('📤 [RECEIVE LIVE TRACKING] === EMITTING TO USER ===');
//                 console.log(`   To User ID  : ${userId}`);
//                 console.log(`   Payload     :`, JSON.stringify(trackingPayload, null, 2));

//                 // Actual emit (jo user side pe 'receiveLiveTracking' event trigger karega)
//                 io.to(userId).emit('receiveLiveTracking', trackingPayload);

//                 console.log(`✅ [RECEIVE LIVE TRACKING] SUCCESSFULLY SENT TO USER ${userId} for Ride ${rideId}`);

//                 // Driver ko confirmation
//                 socket.emit('trackingSent', {
//                     success: true,
//                     rideId,
//                     message: 'Location sent to user successfully'
//                 });

//             } catch (err) {
//                 console.error('❌ [SEND LIVE TRACKING] CRITICAL ERROR:', err);
//                 socket.emit('trackingError', {
//                     message: 'Failed to send live tracking',
//                     error: err.message
//                 });
//             }
//         });

//         // socket.on('pickupUser', async (data) => {
//         //     try {
//         //         const { rideId } = data;

//         //         console.log('🚖 [PICKUP USER] Event Received');
//         //         console.log('   Ride ID:', rideId);

//         //         if (!rideId) {
//         //             console.log('❌ [PICKUP USER] Error: rideId missing');
//         //             return socket.emit('rideError', { message: 'rideId is required' });
//         //         }

//         //         // Fetch ride with driver details
//         //         const ride = await Ride.findById(rideId)
//         //             .populate('driver', 'name profile rating carType vehicleNumber')
//         //             .select('user driver rideStatus status otp');

//         //         if (!ride) {
//         //             console.log('❌ [PICKUP USER] Error: Ride not found');
//         //             return socket.emit('rideError', { message: 'Ride not found' });
//         //         }

//         //         if (!ride.driver) {
//         //             console.log('❌ [PICKUP USER] Error: Driver not found in ride');
//         //             return socket.emit('rideError', { message: 'Driver information not found' });
//         //         }

//         //         console.log('✅ [PICKUP USER] Ride Found');

//         //         // Update ride status
//         //         ride.rideStatus = 'tripStarted';
//         //         ride.status = 'Ongoing';
//         //         await ride.save();

//         //         console.log('✅ [PICKUP USER] Status Updated to tripStarted');

//         //         // ==================== RESPONSE FOR USER ====================
//         //         const responsePayload = {
//         //             rideStatus: "wayToPickup",           // As you wanted
//         //             driverId: ride.driver._id.toString(),
//         //             driverName: ride.driver.name || "",
//         //             imageUrl: ride.driver.profile || "",        // profile photo
//         //             carType: ride.driver.carType || "",
//         //             rating: ride.driver.rating || 0,
//         //             time: new Date().toISOString(),             // Current timestamp
//         //             otp: ride.otp || "",                        // Optional: if needed
//         //             rideId: rideId.toString(),
//         //             message: "Driver has picked you up"
//         //         };

//         //         // Detailed Log
//         //         console.log('📤 [PICKUP USER] Sending rideStatusNotify to USER:');
//         //         console.log(JSON.stringify(responsePayload, null, 2));

//         //         // Emit to User
//         //         io.to(ride.user.toString()).emit('rideStatusNotify', responsePayload);

//         //         // ==================== RESPONSE FOR DRIVER ====================
//         //         console.log('📤 [PICKUP USER] Sending confirmation to DRIVER');
//         //         socket.emit('rideStatusNotify', {
//         //             rideStatus: "tripStarted",
//         //             message: "You have picked up the user successfully",
//         //             rideId: rideId.toString(),
//         //             otp: ride.otp || ""
//         //         });

//         //         console.log(`🎉 [PICKUP USER] Process Completed Successfully for Ride: ${rideId}`);

//         //     } catch (err) {
//         //         console.error('❌ [PICKUP USER] Critical Error:', err.message);
//         //         console.error(err.stack);

//         //         socket.emit('rideError', {
//         //             message: 'Failed to process pickup user',
//         //             error: err.message
//         //         });
//         //     }
//         // });

//         // ==================== PICKUP USER ====================

//         socket.on('pickupUser', async (data) => {
//             try {
//                 const { rideId, lang } = data;

//                 console.log('🚖 [PICKUP USER] Event Received');
//                 console.log('   Ride ID:', rideId);

//                 if (!rideId) {
//                     console.log('❌ [PICKUP USER] Error: rideId missing');
//                     return socket.emit('rideError', { message: 'rideId is required' });
//                 }

//                 // Fetch ride with driver details + the vehicle TYPE the USER
//                 // selected while booking (Ride.type) — NOT the driver's own
//                 // registered vehicle type, and NOT a non-existent flat
//                 // "carType"/"name" field (Type is multilingual: en/fr/ar.name).
//                 const ride = await Ride.findById(rideId)
//                     .populate('driver', 'name profile rating vehicleNumber')
//                     .populate('type', 'en.name fr.name ar.name typeFor')
//                     .select('user driver type rideStatus status otp');

//                 if (!ride) {
//                     console.log('❌ [PICKUP USER] Error: Ride not found');
//                     return socket.emit('rideError', { message: 'Ride not found' });
//                 }

//                 if (!ride.driver) {
//                     console.log('❌ [PICKUP USER] Error: Driver not found in ride');
//                     return socket.emit('rideError', { message: 'Driver information not found' });
//                 }

//                 console.log('✅ [PICKUP USER] Ride Found');

//                 // Update ride status
//                 ride.rideStatus = 'tripStarted';
//                 ride.status = 'Ongoing';
//                 ride.tripStartedAt = new Date();   // ✅ trip start time (activity duration ke liye)
//                 await ride.save();

//                 console.log('✅ [PICKUP USER] Status Updated to tripStarted');

//                 // ✅ Dynamic carType — reads the language block off Ride.type
//                 // (the vehicle type the USER picked, e.g. "Family" / "Prime").
//                 // Socket events have no req.headers, so language comes from
//                 // the payload if the app sends it, else defaults to 'en'.
//                 const language = ['en', 'fr', 'ar'].includes(lang) ? lang : 'en';
//                 const carTypeName =
//                     ride.type?.[language]?.name ||
//                     ride.type?.en?.name ||
//                     '';

//                 // ==================== RESPONSE FOR USER ====================
//                 const responsePayload = {
//                     rideStatus: "wayToPickup",           // As you wanted
//                     driverId: ride.driver._id.toString(),
//                     driverName: ride.driver.name || "",
//                     imageUrl: ride.driver.profile || "",        // profile photo
//                     carType: carTypeName,                       // ✅ user-selected type, dynamic
//                     rating: ride.driver.rating || 0,
//                     time: new Date().toISOString(),             // Current timestamp
//                     otp: ride.otp || "",                        // Optional: if needed
//                     rideId: rideId.toString(),
//                     message: "Driver has picked you up"
//                 };

//                 // Detailed Log
//                 console.log('📤 [PICKUP USER] Sending rideStatusNotify to USER:');
//                 console.log(JSON.stringify(responsePayload, null, 2));

//                 // Emit to User
//                 io.to(ride.user.toString()).emit('rideStatusNotify', responsePayload);

//                 // ==================== RESPONSE FOR DRIVER ====================
//                 console.log('📤 [PICKUP USER] Sending confirmation to DRIVER');
//                 socket.emit('rideStatusNotify', {
//                     rideStatus: "tripStarted",
//                     message: "You have picked up the user successfully",
//                     rideId: rideId.toString(),
//                     otp: ride.otp || ""
//                 });

//                 console.log(`🎉 [PICKUP USER] Process Completed Successfully for Ride: ${rideId}`);

//             } catch (err) {
//                 console.error('❌ [PICKUP USER] Critical Error:', err.message);
//                 console.error(err.stack);

//                 socket.emit('rideError', {
//                     message: 'Failed to process pickup user',
//                     error: err.message
//                 });
//             }
//         });

//         // ==================== RIDE STATUS UPDATES ====================
//         socket.on('updateRideStatus', async (data) => {
//             const { rideId, rideStatus } = data;
//             await Ride.findByIdAndUpdate(rideId, { rideStatus });
//             // Broadcast to both user and driver rooms
//             io.to(rideId).emit('rideStatusUpdated', { rideId, rideStatus });
//         });
//         // ==================== GET NEARBY VEHICLES (FINAL WORKING) ====================
//         // ==================== GET NEARBY VEHICLES - FINAL WORKING (Uber Style) ====================
//         socket.on('getNearbyVehicles', (data) => {
//             try {
//                 const { type, pickupLat, pickupLng } = data;

//                 if (!type || !pickupLat || !pickupLng) {
//                     return socket.emit('nearbyVehicles', {
//                         success: false,
//                         message: 'type, pickupLat, pickupLng required'
//                     });
//                 }

//                 const requestedType = type.toLowerCase();
//                 let nearby = [];

//                 console.log(`🔍 [NEARBY] Searching for "${requestedType}" | Pickup: ${pickupLat}, ${pickupLng}`);
//                 console.log(`Total active drivers in map: ${activeDrivers.size}`);

//                 activeDrivers.forEach((driverData, driverId) => {
//                     if (driverData.status !== 'online') return;

//                     const driverUseFor = (driverData.useFor || '').toLowerCase();

//                     console.log(`Checking Driver ${driverId}: useFor="${driverUseFor}", lat=${driverData.lat}, lng=${driverData.lng}`);

//                     // Matching
//                     let isMatch = false;
//                     if (requestedType === 'taxi') {
//                         isMatch = (driverUseFor === 'taxi' || driverUseFor === 'car');
//                     } else if (requestedType === 'bike') {
//                         isMatch = (driverUseFor === 'bike');
//                     }

//                     if (isMatch) {
//                         // Agar location null bhi hai to bhi dikhaye (temporary)
//                         const distance = driverData.lat && driverData.lng
//                             ? geolib.getDistance(
//                                 { latitude: Number(pickupLat), longitude: Number(pickupLng) },
//                                 { latitude: driverData.lat, longitude: driverData.lng }
//                             )
//                             : 1000; // dummy distance

//                         console.log(`   MATCH FOUND! Distance: ${(distance / 1000).toFixed(1)} km`);

//                         if (distance <= 5000) {
//                             nearby.push({
//                                 driverId: driverId.toString(),
//                                 lat: driverData.lat || null,
//                                 lng: driverData.lng || null,
//                                 distanceKm: driverData.lat && driverData.lng ? (distance / 1000).toFixed(1) + " km" : "Location not updated",
//                                 type: driverUseFor
//                             });
//                         }
//                     }
//                 });

//                 console.log(`✅ [NEARBY] Final Result: ${nearby.length} nearby "${requestedType}" vehicles found\n`);

//                 socket.emit('nearbyVehicles', {
//                     success: true,
//                     type: requestedType,
//                     count: nearby.length,
//                     vehicles: nearby
//                 });

//             } catch (err) {
//                 console.error('getNearbyVehicles error:', err);
//                 socket.emit('nearbyVehicles', { success: false, message: 'Server error' });
//             }
//         });

//         // Disconnect
//         socket.on('disconnect', () => {
//             if (socket.userId && socket.role === 'driver') {
//                 activeDrivers.delete(socket.userId.toString());
//                 console.log(`Driver removed from map: ${socket.userId}`);
//             }
//             console.log('Client disconnected:', socket.id);
//         });
//     });
// };


const jwt = require('jsonwebtoken');
const geolib = require('geolib');
const Driver = require('../models/driverModel');
const RideReq = require('../models/rideReqModel');
const Ride = require('../models/rideModel');
const User = require('../models/userModel');
const { sendRideNotification } = require('../utils/sendNotification');
const generateCode = require('../utils/generateCode');
const generateRideOtp = require('../utils/generateRideOtp'); // ✅ NEW — 4 digit ride OTP
// ✅ NEW — requestRide ke newRideRequest me book_ride jaisa hi payload bhejne ke liye
const FareConfig = require('../models/fareConfigModel');
const Type = require('../models/typeModel');
const { calculateFare, getActiveFareConfig } = require('./fareEngine');
const { getEstimatedEarnings, buildRideRequestData, buildNewRideRequestPayload, formatPickupInfo } = require('./rideRequestPayload');


// Frontend lat/lng ya latitude/longitude, kuch bhi bheje, dono chalenge
const readCoords = (d = {}) => {
    const lat = Number(d.lat ?? d.latitude);
    const lng = Number(d.lng ?? d.lon ?? d.long ?? d.longitude);

    const valid =
        Number.isFinite(lat) && Number.isFinite(lng) &&
        Math.abs(lat) <= 90 && Math.abs(lng) <= 180 &&
        !(lat === 0 && lng === 0);

    return valid ? { lat, lng } : null;
};

module.exports = (io) => {
    const activeDrivers = new Map();

    global.io = io;
    global.io.activeDrivers = activeDrivers;

    io.on('connection', (socket) => {
        // console.log('New client connected:', socket.id);

        // ==================== JOIN ====================
        // ==================== JOIN EVENT (Updated - lat/lng support) ====================
        // socket.on('join', (data) => {
        //     try {
        //         console.log('🔑 [JOIN] Received:', data);

        //         if (!data?.token) {
        //             return socket.emit('joinError', { message: 'Token is required' });
        //         }

        //         const decoded = jwt.verify(data.token, process.env.JWT_SECRET);

        //         socket.userId = decoded._id;
        //         socket.role = (data.role || 'user').toLowerCase();

        //         socket.join(decoded._id.toString());

        //         console.log(`✅ [JOIN SUCCESS] ID: ${decoded._id} | Role: ${socket.role}`);

        //         if (socket.role === 'driver') {
        //             const useFor = (data.useFor || 'taxi').toLowerCase();

        //             const driverEntry = {
        //                 socketId: socket.id,
        //                 status: 'online',
        //                 lat: data.lat ? Number(data.lat) : null,
        //                 lng: data.lng ? Number(data.lng) : null,
        //                 useFor: useFor,
        //                 typeFor: useFor === 'bike' ? 'Bike' : 'Taxi'
        //             };

        //             activeDrivers.set(decoded._id.toString(), driverEntry);

        //             socket.emit('joinSuccess', { message: 'Joined successfully' });

        //             console.log(`🚗 [DRIVER ADDED] ID: ${decoded._id} | useFor: ${useFor} | Lat: ${driverEntry.lat} | Lng: ${driverEntry.lng} | Total: ${activeDrivers.size}`);
        //         }


        //     } catch (err) {
        //         console.error('❌ [JOIN ERROR]:', err.message);
        //         socket.emit('joinError', { message: 'Invalid or expired token' });
        //     }
        // });

        // socket.on('join', async (data) => {   // ← add async here
        //     try {
        //         console.log('🔑 [JOIN] Received:', data);

        //         if (!data?.token) {
        //             return socket.emit('joinError', { message: 'Token is required' });
        //         }

        //         const decoded = jwt.verify(data.token, process.env.JWT_SECRET);

        //         socket.userId = decoded._id;
        //         socket.role = (data.role || 'user').toLowerCase();

        //         socket.join(decoded._id.toString());

        //         if (socket.role === 'driver') {
        //             const useFor = (data.useFor || 'taxi').toLowerCase();

        //             // ✅ Fetch type from DB
        //             const dbDriver = await Driver.findById(decoded._id).select('type');

        //             const driverEntry = {
        //                 socketId: socket.id,
        //                 status: 'online',
        //                 lat: data.lat ? Number(data.lat) : null,
        //                 lng: data.lng ? Number(data.lng) : null,
        //                 useFor: useFor,
        //                 typeFor: useFor === 'bike' ? 'Bike' : 'Taxi',
        //                 type: dbDriver?.type?.toString() || null   // ✅ this was null before
        //             };

        //             activeDrivers.set(decoded._id.toString(), driverEntry);

        //             socket.emit('joinSuccess', { message: 'Joined successfully' });

        //             console.log(`🚗 [DRIVER ADDED] ID: ${decoded._id} | useFor: ${useFor} | type: ${driverEntry.type} | Total: ${activeDrivers.size}`);
        //         }

        //     } catch (err) {
        //         console.error('❌ [JOIN ERROR]:', err.message);
        //         socket.emit('joinError', { message: 'Invalid or expired token' });
        //     }
        // });

        socket.on('join', async (data) => {
            try {
                console.log('🔑 [JOIN] Received:', data);

                if (!data?.token) {
                    return socket.emit('joinError', { message: 'Token is required' });
                }

                const decoded = jwt.verify(data.token, process.env.JWT_SECRET);

                socket.userId = decoded._id;
                socket.role = (data.role || 'user').toLowerCase();

                socket.join(decoded._id.toString());

                if (socket.role === 'driver') {

                    // ✅ DB से driver fetch करो — useFor और type दोनों
                    const dbDriver = await Driver.findById(decoded._id).select('type useFor');

                    if (!dbDriver) {
                        return socket.emit('joinError', { message: 'Driver not found in DB' });
                    }

                    // ✅ useFor DB से लो — data पर depend मत करो
                    const useFor = (dbDriver.useFor || data.useFor || 'taxi').toLowerCase().trim();

                    const coords = readCoords(data);
                    const driverEntry = {
                        socketId: socket.id,
                        status: 'online',
                        lat: coords ? coords.lat : null,
                        lng: coords ? coords.lng : null,
                        useFor: useFor,                              // ✅ DB से आया
                        typeFor: { taxi: 'Taxi', bike: 'Bike', rental: 'Rental', courier: 'Delivery' }[useFor] || useFor,
                        type: dbDriver?.type?.toString() || null,   // ✅ DB से आया

                    };

                    activeDrivers.set(decoded._id.toString(), driverEntry);
                                        // Location join ke saath aayi ho to DB me bhi save (REST fallback ke liye)
                    if (coords) {
                        await Driver.findByIdAndUpdate(decoded._id, {
                            'location.type': 'Point',
                            'location.coordinates': [coords.lng, coords.lat],
                        });
                    }

                    socket.emit('joinSuccess', { message: 'Joined successfully', useFor });

                    console.log(`🚗 [DRIVER ADDED] ID: ${decoded._id} | useFor: ${useFor} | type: ${driverEntry.type} | Total: ${activeDrivers.size}`);
                } else {
                    // User join
                    console.log(`✅ [USER JOINED] ID: ${decoded._id}`);
                    socket.emit('joinSuccess', { message: 'Joined successfully' });
                }

            } catch (err) {
                console.error('❌ [JOIN ERROR]:', err.message);
                socket.emit('joinError', { message: 'Invalid or expired token' });
            }
        });
        socket.on('setStatus', async (data) => {
            const { status } = data;
            if (!socket.userId) return;

            const driverId = socket.userId.toString();
            await Driver.findByIdAndUpdate(driverId, { status });

            if (activeDrivers.has(driverId)) {
                activeDrivers.get(driverId).status = status;
            }

            socket.emit('getStatus', { status });
        });

        // ==================== RIDE REQUEST (User Side) ====================
        socket.on('requestRide', async (rideData) => {
            try {
                const userId = socket.userId;

                console.log('\n🚖 [REQUEST RIDE] Event received');
                console.log(`   userId   : ${userId}`);
                console.log(`   pickup   : ${rideData?.pickupAddress} (${rideData?.pickupLat}, ${rideData?.pickupLng})`);
                console.log(`   dropoff  : ${rideData?.endAddress} (${rideData?.endLat}, ${rideData?.endLng})`);
                console.log(`   typeFor  : ${rideData?.typeFor} | type: ${rideData?.type} | price(client): ${rideData?.price}`);

                // ✅ NEW — backend fare (book_ride jaisa) sirf driver payload ke trip/fare/earnings ke liye
                const fareConfig = await getActiveFareConfig(FareConfig);
                const tripDistanceKm = geolib.getDistance(
                    { latitude: Number(rideData.pickupLat), longitude: Number(rideData.pickupLng) },
                    { latitude: Number(rideData.endLat), longitude: Number(rideData.endLng) }
                ) / 1000;
                const fareResult = calculateFare({ distanceKm: tripDistanceKm, fareConfig });
                console.log(`   fare     : tripType=${fareResult.tripType} | distance=${tripDistanceKm.toFixed(2)} km | estimatedTotal=${fareResult.estimatedTotal}`);

                // Create Ride Request in DB
                const rideReq = await RideReq.create({
                    user: userId,
                    pickupAddress: rideData.pickupAddress,
                    pickupLat: rideData.pickupLat,
                    pickupLng: rideData.pickupLng,
                    endAddress: rideData.endAddress,
                    endLat: rideData.endLat,
                    endLng: rideData.endLng,
                    type: rideData.type,
                    price: rideData.price,
                    isSchedule: rideData.isSchedule || false,
                    scheduleTime: rideData.scheduleTime,
                    // ✅ NEW — fare breakup save (price upar jaisa client wala hi rakha hai)
                    tripType: fareResult.tripType,
                    baseFare: fareResult.baseFare,
                    distanceCharge: fareResult.distanceCharge,
                    platformFee: fareResult.platformFee,
                    surgeCharge: fareResult.surgeCharge,
                    estimatedTotal: fareResult.estimatedTotal,
                });
                console.log(`   ✅ RideReq saved | rideId: ${rideReq._id}`);

                await rideReq.populate('user', 'name phone profile');

                const rideObject = rideReq.toObject();
                delete rideObject.__v;
                delete rideObject.acceptedBy;

                // Find nearby drivers from activeDrivers Map (real-time)
                const nearbyDrivers = [];
                const pickupPoint = { latitude: Number(rideData.pickupLat), longitude: Number(rideData.pickupLng) };
                const radius = Number(process.env.RADIUS_IN_METERS) || 5000;

                activeDrivers.forEach((driverData, driverId) => {
                    if (driverData.status !== 'online') return;

                    const typeMatches = driverData.useFor === rideData.typeFor ||
                        (driverData.driverInfo && driverData.driverInfo.typeFor === rideData.typeFor);

                    if (!typeMatches || !driverData.lat || !driverData.lng) return;

                    const distance = require('geolib').getDistance(pickupPoint, {
                        latitude: driverData.lat,
                        longitude: driverData.lng
                    });

                    if (distance <= radius) {
                        nearbyDrivers.push({
                            driverId,
                            socketId: driverData.socketId,
                            distance,
                            lat: driverData.lat,
                            lng: driverData.lng
                        });
                    }
                });

                console.log(`   🔍 nearby drivers found: ${nearbyDrivers.length} (radius ${radius} m, activeDrivers: ${activeDrivers.size})`);

                if (nearbyDrivers.length === 0) {
                    console.log('   ⚠️  No drivers nearby → noDriversNearby emitted to user');
                    socket.emit('noDriversNearby', { message: 'No drivers available nearby' });
                    return;
                }

                // ✅ NEW — driver ka estimated earning + vehicle type (sab drivers ke liye same)
                const earnings = await getEstimatedEarnings(fareResult.estimatedTotal);
                let vehicleType = null;
                try {
                    const t = await Type.findById(rideData.type).select('en.name capacity').lean();
                    if (t) vehicleType = { id: String(t._id), name: t.en?.name || null, capacity: t.capacity || null };
                } catch (e) { /* optional */ }
                const useFor = String(rideData.typeFor || 'taxi').toLowerCase();
                // Notify all nearby drivers via Socket
                // ✅ newRideRequest ka payload bilkul book_ride (FCM + socket) jaisa hai
                nearbyDrivers.forEach(driver => {
                    const pickupInfo = formatPickupInfo(driver.distance);
                    const request = buildRideRequestData({
                        ride: rideObject,
                        user: rideObject.user,
                        useFor,
                        tripDistanceKm,
                        earnings,
                        vehicleType,
                        driverId: driver.driverId,
                        pickupInfo,
                    });
                    const payload = buildNewRideRequestPayload({
                        driverId: driver.driverId,
                        user: rideObject.user,
                        ride: rideObject,
                        useFor,
                        distance: pickupInfo.distanceText,
                        time: pickupInfo.timeText,
                        request,
                    });

                    io.to(driver.socketId).emit('newRideRequest', payload);

                    console.log(`   📤 [newRideRequest] → driver ${driver.driverId} | socket ${driver.socketId}`);
                    console.log(`      distance: ${payload.distance} | time: ${payload.time} | earnings: ${earnings.display}`);
                    console.log(`      payload keys: ${Object.keys(payload).join(', ')}`);
                    console.log(`      payload size: ${Buffer.byteLength(JSON.stringify(payload))} bytes`);
                });
                console.log(`   ✅ newRideRequest sent to ${nearbyDrivers.length} driver(s) for ride ${rideReq._id}`);

                // Tell user we are waiting
                socket.emit('rideRequested', {
                    rideId: rideReq._id,
                    message: 'Searching for nearby drivers...'
                });

            } catch (err) {
                console.error('❌ [REQUEST RIDE] error:', err);
                socket.emit('rideError', { message: 'Failed to request ride' });
            }
        });


        // ==================== DRIVER ACCEPTS RIDE ====================
        socket.on('acceptRide', async (data) => {
            const { rideId, driverId } = data;
            console.log('\n🚖 [acceptRide SOCKET] DATA:', JSON.stringify(data));
            if (!driverId || !rideId) {
                console.log('   ⚠️ driverId ya rideId nahi aaya -> return');
                return;
            }

            try {
                const rideReq = await RideReq.findById(rideId);
                if (!rideReq || rideReq.acceptedBy) {
                    console.log(`   ⚠️ ride nahi mili ya pehle hi accept ho chuki he | found: ${!!rideReq} | acceptedBy: ${rideReq && rideReq.acceptedBy}`);
                    socket.emit('rideAlreadyAccepted', { message: 'Ride already accepted by another driver' });
                    return;
                }
                console.log(`   ride.user: ${rideReq.user} | driverId: ${driverId}`);

                // Mark as accepted
                rideReq.acceptedBy = driverId;
                await rideReq.save();

                // Create actual Ride document
                const newRide = await Ride.create({
                    ...rideReq.toObject(),
                    driver: driverId,
                    otp: generateRideOtp(), // ✅ 4 digit
                    status: rideReq.isSchedule ? 'Upcoming' : 'Ongoing',
                    rideStatus: 'start'
                });

                await newRide.populate([
                    { path: 'user', select: 'name phone fcmToken' },
                    {
                        path: 'driver',
                        populate: { path: 'type', select: '-__v -distanceRate -typeFor -capacity' },
                        select: 'name profile phone'
                    }
                ]);

                const rideResponse = newRide.toObject();
                rideResponse.type = require('../../utils/multilingual')(rideResponse.driver.type, {}); // adjust req if needed
                delete rideResponse.driver.type;
                delete rideResponse.__v;

                // Update driver status
                await Driver.findByIdAndUpdate(driverId, { status: 'busy' });

                console.log(`   ✅ Ride create hui | newRideId: ${newRide._id}`);

                // Notify USER via Socket + FCM
                const userSocketRoom = rideReq.user.toString();
                const roomSet = io.sockets && io.sockets.adapter && io.sockets.adapter.rooms && io.sockets.adapter.rooms.get ? io.sockets.adapter.rooms.get(userSocketRoom) : null;
                console.log(`   📡 SOCKET "rideAccepted" emit -> room ${userSocketRoom} | connected sockets: ${roomSet ? roomSet.size : 0}${roomSet ? '' : ' ⚠️ user app socket se connected nahi / join nahi kiya'}`);
                io.to(userSocketRoom).emit('rideAccepted', {
                    ride: rideResponse,
                    driver: {
                        id: driverId,
                        name: rideResponse.driver.name,
                        phone: rideResponse.driver.phone,
                        profile: rideResponse.driver.profile,
                        lat: activeDrivers.get(driverId.toString())?.lat,
                        lng: activeDrivers.get(driverId.toString())?.lng
                    },
                    message: 'Driver has accepted your ride!'
                });

                // FCM fallback (fail ho to bhi ride accept ho chuki he, isliye alag try/catch)
                try {
                    const user = await User.findById(rideReq.user);
                    if (!user) {
                        console.log(`   🔔 PUSH: user ${rideReq.user} DB me nahi mila -> skip`);
                    } else if (!user.fcmToken) {
                        console.log(`   🔔 PUSH: user "${user.name}" ka fcmToken khali he -> push skip ⚠️`);
                    } else {
                        console.log(`   🔔 PUSH: user "${user.name}" | fcmToken: ${user.fcmToken.slice(0, 10)}...${user.fcmToken.slice(-6)}`);
                        await sendRideNotification(user.fcmToken, {
                            type: 'ride_accepted',
                            title: 'Ride Accepted',
                            body: `Driver ${rideResponse.driver.name} is on the way.`,
                            rideId: String(newRide._id),
                            ride: rideResponse,
                            user: String(rideReq.user)
                        });
                        console.log('   ✅ PUSH: FCM ne accept kar liya');
                    }
                } catch (pushErr) {
                    console.error(`   ❌ PUSH FAILED | code: ${pushErr.code || '-'} | message: ${pushErr.message}`);
                }

                // Confirm to Driver
                socket.emit('rideAcceptedSuccess', { rideId: newRide._id, ride: rideResponse });
                console.log('   🏁 [acceptRide SOCKET] DONE -> driver ko rideAcceptedSuccess bhej diya');

            } catch (err) {
                console.error('❌ [acceptRide SOCKET] ERROR:', err.message);
                socket.emit('rideError', { message: 'Failed to accept ride' });
            }
        });

        // ==================== SET LOCATION ====================
        // socket.on('setLocation', async (data) => {
        //     try {
        //         const { lat, lng } = data;
        //         if (!socket.userId || !lat || !lng) return;

        //         const driverId = socket.userId.toString();

        //         if (activeDrivers.has(driverId)) {
        //             const d = activeDrivers.get(driverId);
        //             d.lat = Number(lat);
        //             d.lng = Number(lng);
        //             d.status = 'online';

        //             console.log(`📍 [LOCATION UPDATED] Driver ${driverId} → ${lat}, ${lng}`);
        //         }

        //         await Driver.findByIdAndUpdate(driverId, {
        //             'location.coordinates': [Number(lng), Number(lat)],
        //             status: 'online'
        //         });
        //     } catch (err) {
        //         console.error('setLocation error:', err);
        //     }
        // });

        // ==================== SET LOCATION ====================
        socket.on('setLocation', async (data) => {
            try {
                if (!socket.userId) {
                    return socket.emit('locationError', { message: 'Join first (token required)' });
                }

                const coords = readCoords(data);
                if (!coords) {
                    return socket.emit('locationError', {
                        message: 'Valid lat/lng (ya latitude/longitude) required',
                    });
                }

                const driverId = socket.userId.toString();

                if (activeDrivers.has(driverId)) {
                    const d = activeDrivers.get(driverId);
                    d.lat = coords.lat;
                    d.lng = coords.lng;
                    d.status = 'online';

                    console.log(`📍 [LOCATION UPDATED] Driver ${driverId} → ${coords.lat}, ${coords.lng}`);
                } else {
                    console.log(`⚠️ [LOCATION] Driver ${driverId} activeDrivers me nahi he (join nahi kiya ya server restart hua)`);
                }

                await Driver.findByIdAndUpdate(driverId, {
                    'location.type': 'Point',
                    'location.coordinates': [coords.lng, coords.lat],
                    status: 'online',
                });
            } catch (err) {
                console.error('setLocation error:', err);
            }
        });
        // ==================== LIVE TRACKING (Driver sends location) ====================
        // socket.on('sendLiveTracking', async (data) => {
        //     try {
        //         const { rideId, latitude, longitude, bearing, speed } = data;

        //         // ==================== VALIDATION ====================
        //         if (!rideId) {
        //             console.log('❌ sendLiveTracking: rideId missing');
        //             return socket.emit('trackingError', { message: 'rideId is required' });
        //         }

        //         if (latitude == null || longitude == null) {
        //             console.log('❌ sendLiveTracking: latitude or longitude missing');
        //             return socket.emit('trackingError', { message: 'latitude and longitude are required' });
        //         }

        //         console.log(`📍 [LIVE TRACKING RECEIVED] Ride: ${rideId} | Lat: ${latitude}, Lng: ${longitude}`);

        //         // ==================== FIND RIDE & USER ====================
        //         const ride = await Ride.findById(rideId).select('user status driver');

        //         if (!ride) {
        //             console.log(`❌ sendLiveTracking: Ride not found - ${rideId}`);
        //             return socket.emit('trackingError', { message: 'Ride not found' });
        //         }

        //         if (!['Ongoing', 'start', 'accepted'].includes(ride.status)) {
        //             console.log(`⚠️  sendLiveTracking: Ride is not active. Current status: ${ride.status}`);
        //             return socket.emit('trackingError', { message: 'Ride is not active anymore' });
        //         }

        //         const userId = ride.user.toString();

        //         console.log(`✅ [LIVE TRACKING] Sending to User: ${userId} | Ride: ${rideId}`);

        //         // ==================== SEND TO USER ====================
        //         io.to(userId).emit('receiveLiveTracking', {
        //             rideId: rideId.toString(),
        //             latitude: Number(latitude),
        //             longitude: Number(longitude),
        //             bearing: bearing ? Number(bearing) : null,
        //             speed: speed ? Number(speed) : null,
        //             timestamp: new Date().toISOString()
        //         });

        //         // Optional: Driver ko bhi confirmation bhej sakte ho
        //         socket.emit('trackingSent', {
        //             success: true,
        //             rideId,
        //             message: 'Location sent to user successfully'
        //         });

        //         console.log(`🚀 Live location successfully sent to user ${userId}`);

        //     } catch (err) {
        //         console.error('❌ sendLiveTracking Error:', err);
        //         socket.emit('trackingError', {
        //             message: 'Failed to send live tracking',
        //             error: err.message
        //         });
        //     }
        // });


        // ==================== LIVE TRACKING (DRIVER → USER) ====================
        // FIXED + SUPER CLEAR LOGS (Send aur Receive dono alag-alag dikhega)
        socket.on('sendLiveTracking', async (data) => {
            try {
                const { rideId, latitude, longitude, bearing, speed } = data;

                // ====================== 1. SEND LIVE TRACKING RECEIVED FROM DRIVER ======================
                console.log('🔴 [SEND LIVE TRACKING] === RECEIVED FROM DRIVER ===');
                console.log(`   Ride ID     : ${rideId}`);
                console.log(`   Latitude    : ${latitude}`);
                console.log(`   Longitude   : ${longitude}`);
                console.log(`   Bearing     : ${bearing || 'N/A'}`);
                console.log(`   Speed       : ${speed || 'N/A'}`);
                console.log('   Timestamp   :', new Date().toISOString());

                // Validation
                if (!rideId) {
                    console.log('❌ [SEND LIVE TRACKING] ERROR: rideId missing');
                    return socket.emit('trackingError', { message: 'rideId is required' });
                }
                if (latitude == null || longitude == null) {
                    console.log('❌ [SEND LIVE TRACKING] ERROR: latitude or longitude missing');
                    return socket.emit('trackingError', { message: 'latitude and longitude are required' });
                }

                // Find ride & user
                const ride = await Ride.findById(rideId).select('user status driver');

                if (!ride) {
                    console.log(`❌ [SEND LIVE TRACKING] ERROR: Ride not found - ${rideId}`);
                    return socket.emit('trackingError', { message: 'Ride not found' });
                }

                // ✅ FIX — accept hote hi (status 'Upcoming') live tracking user tak jani chahiye.
                // Pehle sirf Ongoing/start/accepted allowed tha, isliye 'Arrived' API (jo status Ongoing karti hai)
                // call hone ke baad hi user ko location milti thi. Ab sirf khatam ho chuki rides block hoti hain.
                const TRACKING_BLOCKED_STATUSES = ['Completed', 'Cancelled', 'Expired'];
                if (TRACKING_BLOCKED_STATUSES.includes(ride.status)) {
                    console.log(`⚠️  [SEND LIVE TRACKING] WARNING: Ride is finished. Status: ${ride.status}`);
                    return socket.emit('trackingError', { message: 'Ride is not active anymore' });
                }

                const userId = ride.user.toString();

                console.log(`✅ [SEND LIVE TRACKING] SUCCESS - Ride validated | User ID: ${userId}`);

                // ====================== 2. RECEIVE LIVE TRACKING (Emitting to User) ======================
                const trackingPayload = {
                    rideId: rideId.toString(),
                    latitude: Number(latitude),
                    longitude: Number(longitude),
                    bearing: bearing ? Number(bearing) : null,
                    speed: speed ? Number(speed) : null,
                    timestamp: new Date().toISOString()
                };

                console.log('📤 [RECEIVE LIVE TRACKING] === EMITTING TO USER ===');
                console.log(`   To User ID  : ${userId}`);
                console.log(`   Payload     :`, JSON.stringify(trackingPayload, null, 2));

                // Actual emit (jo user side pe 'receiveLiveTracking' event trigger karega)
                io.to(userId).emit('receiveLiveTracking', trackingPayload);

                console.log(`✅ [RECEIVE LIVE TRACKING] SUCCESSFULLY SENT TO USER ${userId} for Ride ${rideId}`);

                // Driver ko confirmation
                socket.emit('trackingSent', {
                    success: true,
                    rideId,
                    message: 'Location sent to user successfully'
                });

            } catch (err) {
                console.error('❌ [SEND LIVE TRACKING] CRITICAL ERROR:', err);
                socket.emit('trackingError', {
                    message: 'Failed to send live tracking',
                    error: err.message
                });
            }
        });

        // socket.on('pickupUser', async (data) => {
        //     try {
        //         const { rideId } = data;

        //         console.log('🚖 [PICKUP USER] Event Received');
        //         console.log('   Ride ID:', rideId);

        //         if (!rideId) {
        //             console.log('❌ [PICKUP USER] Error: rideId missing');
        //             return socket.emit('rideError', { message: 'rideId is required' });
        //         }

        //         // Fetch ride with driver details
        //         const ride = await Ride.findById(rideId)
        //             .populate('driver', 'name profile rating carType vehicleNumber')
        //             .select('user driver rideStatus status otp');

        //         if (!ride) {
        //             console.log('❌ [PICKUP USER] Error: Ride not found');
        //             return socket.emit('rideError', { message: 'Ride not found' });
        //         }

        //         if (!ride.driver) {
        //             console.log('❌ [PICKUP USER] Error: Driver not found in ride');
        //             return socket.emit('rideError', { message: 'Driver information not found' });
        //         }

        //         console.log('✅ [PICKUP USER] Ride Found');

        //         // Update ride status
        //         ride.rideStatus = 'tripStarted';
        //         ride.status = 'Ongoing';
        //         await ride.save();

        //         console.log('✅ [PICKUP USER] Status Updated to tripStarted');

        //         // ==================== RESPONSE FOR USER ====================
        //         const responsePayload = {
        //             rideStatus: "wayToPickup",           // As you wanted
        //             driverId: ride.driver._id.toString(),
        //             driverName: ride.driver.name || "",
        //             imageUrl: ride.driver.profile || "",        // profile photo
        //             carType: ride.driver.carType || "",
        //             rating: ride.driver.rating || 0,
        //             time: new Date().toISOString(),             // Current timestamp
        //             otp: ride.otp || "",                        // Optional: if needed
        //             rideId: rideId.toString(),
        //             message: "Driver has picked you up"
        //         };

        //         // Detailed Log
        //         console.log('📤 [PICKUP USER] Sending rideStatusNotify to USER:');
        //         console.log(JSON.stringify(responsePayload, null, 2));

        //         // Emit to User
        //         io.to(ride.user.toString()).emit('rideStatusNotify', responsePayload);

        //         // ==================== RESPONSE FOR DRIVER ====================
        //         console.log('📤 [PICKUP USER] Sending confirmation to DRIVER');
        //         socket.emit('rideStatusNotify', {
        //             rideStatus: "tripStarted",
        //             message: "You have picked up the user successfully",
        //             rideId: rideId.toString(),
        //             otp: ride.otp || ""
        //         });

        //         console.log(`🎉 [PICKUP USER] Process Completed Successfully for Ride: ${rideId}`);

        //     } catch (err) {
        //         console.error('❌ [PICKUP USER] Critical Error:', err.message);
        //         console.error(err.stack);

        //         socket.emit('rideError', {
        //             message: 'Failed to process pickup user',
        //             error: err.message
        //         });
        //     }
        // });

        // ==================== PICKUP USER ====================

        socket.on('pickupUser', async (data) => {
            try {
                const { rideId, lang } = data;

                console.log('🚖 [PICKUP USER] Event Received');
                console.log('   Ride ID:', rideId);

                if (!rideId) {
                    console.log('❌ [PICKUP USER] Error: rideId missing');
                    return socket.emit('rideError', { message: 'rideId is required' });
                }

                // Fetch ride with driver details + the vehicle TYPE the USER
                // selected while booking (Ride.type) — NOT the driver's own
                // registered vehicle type, and NOT a non-existent flat
                // "carType"/"name" field (Type is multilingual: en/fr/ar.name).
                const ride = await Ride.findById(rideId)
                    .populate('driver', 'name profile rating vehicleNumber')
                    .populate('type', 'en.name fr.name ar.name typeFor')
                    .select('user driver type rideStatus status otp');

                if (!ride) {
                    console.log('❌ [PICKUP USER] Error: Ride not found');
                    return socket.emit('rideError', { message: 'Ride not found' });
                }

                if (!ride.driver) {
                    console.log('❌ [PICKUP USER] Error: Driver not found in ride');
                    return socket.emit('rideError', { message: 'Driver information not found' });
                }

                console.log('✅ [PICKUP USER] Ride Found');

                // Update ride status
                ride.rideStatus = 'tripStarted';
                ride.status = 'Ongoing';
                ride.tripStartedAt = new Date();   // ✅ trip start time (activity duration ke liye)
                await ride.save();

                console.log('✅ [PICKUP USER] Status Updated to tripStarted');

                // ✅ Dynamic carType — reads the language block off Ride.type
                // (the vehicle type the USER picked, e.g. "Family" / "Prime").
                // Socket events have no req.headers, so language comes from
                // the payload if the app sends it, else defaults to 'en'.
                const language = ['en', 'fr', 'ar'].includes(lang) ? lang : 'en';
                const carTypeName =
                    ride.type?.[language]?.name ||
                    ride.type?.en?.name ||
                    '';

                // ==================== RESPONSE FOR USER ====================
                const responsePayload = {
                    rideStatus: "wayToPickup",           // As you wanted
                    driverId: ride.driver._id.toString(),
                    driverName: ride.driver.name || "",
                    imageUrl: ride.driver.profile || "",        // profile photo
                    carType: carTypeName,                       // ✅ user-selected type, dynamic
                    rating: ride.driver.rating || 0,
                    time: new Date().toISOString(),             // Current timestamp
                    otp: ride.otp || "",                        // Optional: if needed
                    rideId: rideId.toString(),
                    message: "Driver has picked you up"
                };

                // Detailed Log
                console.log('📤 [PICKUP USER] Sending rideStatusNotify to USER:');
                console.log(JSON.stringify(responsePayload, null, 2));

                // Emit to User
                io.to(ride.user.toString()).emit('rideStatusNotify', responsePayload);

                // ==================== RESPONSE FOR DRIVER ====================
                console.log('📤 [PICKUP USER] Sending confirmation to DRIVER');
                socket.emit('rideStatusNotify', {
                    rideStatus: "tripStarted",
                    message: "You have picked up the user successfully",
                    rideId: rideId.toString(),
                    otp: ride.otp || ""
                });

                console.log(`🎉 [PICKUP USER] Process Completed Successfully for Ride: ${rideId}`);

            } catch (err) {
                console.error('❌ [PICKUP USER] Critical Error:', err.message);
                console.error(err.stack);

                socket.emit('rideError', {
                    message: 'Failed to process pickup user',
                    error: err.message
                });
            }
        });

        // ==================== RIDE STATUS UPDATES ====================
        socket.on('updateRideStatus', async (data) => {
            const { rideId, rideStatus } = data;
            await Ride.findByIdAndUpdate(rideId, { rideStatus });
            // Broadcast to both user and driver rooms
            io.to(rideId).emit('rideStatusUpdated', { rideId, rideStatus });
        });
        // ==================== GET NEARBY VEHICLES (FINAL WORKING) ====================
        // ==================== GET NEARBY VEHICLES - FINAL WORKING (Uber Style) ====================
        // socket.on('getNearbyVehicles', (data) => {
        //     try {
        //         const { type, pickupLat, pickupLng } = data;

        //         if (!type || !pickupLat || !pickupLng) {
        //             return socket.emit('nearbyVehicles', {
        //                 success: false,
        //                 message: 'type, pickupLat, pickupLng required'
        //             });
        //         }

        //         const requestedType = type.toLowerCase();
        //         let nearby = [];

        //         console.log(`🔍 [NEARBY] Searching for "${requestedType}" | Pickup: ${pickupLat}, ${pickupLng}`);
        //         console.log(`Total active drivers in map: ${activeDrivers.size}`);

        //         activeDrivers.forEach((driverData, driverId) => {
        //             if (driverData.status !== 'online') return;

        //             const driverUseFor = (driverData.useFor || '').toLowerCase();

        //             console.log(`Checking Driver ${driverId}: useFor="${driverUseFor}", lat=${driverData.lat}, lng=${driverData.lng}`);

        //             // Matching
        //             let isMatch = false;
        //             if (requestedType === 'taxi') {
        //                 isMatch = (driverUseFor === 'taxi' || driverUseFor === 'car');
        //             } else if (requestedType === 'bike') {
        //                 isMatch = (driverUseFor === 'bike');
        //             }

        //             if (isMatch) {
        //                 // Agar location null bhi hai to bhi dikhaye (temporary)
        //                 const distance = driverData.lat && driverData.lng
        //                     ? geolib.getDistance(
        //                         { latitude: Number(pickupLat), longitude: Number(pickupLng) },
        //                         { latitude: driverData.lat, longitude: driverData.lng }
        //                     )
        //                     : 1000; // dummy distance

        //                 console.log(`   MATCH FOUND! Distance: ${(distance / 1000).toFixed(1)} km`);

        //                 if (distance <= 5000) {
        //                     nearby.push({
        //                         driverId: driverId.toString(),
        //                         lat: driverData.lat || null,
        //                         lng: driverData.lng || null,
        //                         distanceKm: driverData.lat && driverData.lng ? (distance / 1000).toFixed(1) + " km" : "Location not updated",
        //                         type: driverUseFor
        //                     });
        //                 }
        //             }
        //         });

        //         console.log(`✅ [NEARBY] Final Result: ${nearby.length} nearby "${requestedType}" vehicles found\n`);

        //         socket.emit('nearbyVehicles', {
        //             success: true,
        //             type: requestedType,
        //             count: nearby.length,
        //             vehicles: nearby
        //         });

        //     } catch (err) {
        //         console.error('getNearbyVehicles error:', err);
        //         socket.emit('nearbyVehicles', { success: false, message: 'Server error' });
        //     }
        // });



        // ==================== GET NEARBY VEHICLES ====================
        socket.on('getNearbyVehicles', (data = {}) => {
            try {
                const requestedType = String(data.type || '').toLowerCase().trim();

                // pickupLat/pickupLng ya lat/lng ya latitude/longitude, sab chalenge
                const pickup = readCoords({
                    lat: data.pickupLat ?? data.lat ?? data.latitude,
                    lng: data.pickupLng ?? data.lng ?? data.longitude,
                });

                if (!requestedType || !pickup) {
                    return socket.emit('nearbyVehicles', {
                        success: false,
                        message: 'type and valid pickupLat, pickupLng required',
                    });
                }

                const radius = Number(process.env.RADIUS_IN_METERS) || 5000;
                const vehicles = [];
                let totalOnline = 0;
                let withoutLocation = 0;

                console.log(`🔍 [NEARBY] "${requestedType}" | pickup: ${pickup.lat}, ${pickup.lng} | radius: ${radius} m | active drivers: ${activeDrivers.size}`);

                activeDrivers.forEach((driverData, driverId) => {
                    if (driverData.status !== 'online') return;

                    const driverUseFor = (driverData.useFor || '').toLowerCase();

                    const isMatch =
                        requestedType === 'taxi'
                            ? driverUseFor === 'taxi' || driverUseFor === 'car'
                            : driverUseFor === requestedType;
                    if (!isMatch) return;

                    totalOnline++;

                    // Location nahi aayi to list me nahi, lekin count me dikhao (debug ke liye)
                    if (!Number.isFinite(driverData.lat) || !Number.isFinite(driverData.lng)) {
                        withoutLocation++;
                        console.log(`   ⚠️ Driver ${driverId}: location nahi aayi (setLocation / join me lat,lng ya latitude,longitude bhejo)`);
                        return;
                    }

                    const distance = geolib.getDistance(
                        { latitude: pickup.lat, longitude: pickup.lng },
                        { latitude: driverData.lat, longitude: driverData.lng }
                    );

                    console.log(`   Driver ${driverId}: ${(distance / 1000).toFixed(2)} km ${distance <= radius ? '✅' : '❌ radius se bahar'}`);

                    if (distance <= radius) {
                        vehicles.push({
                            driverId: driverId.toString(),
                            lat: driverData.lat,
                            lng: driverData.lng,
                            latitude: driverData.lat,             // frontend ke liye dono naam
                            longitude: driverData.lng,
                            distanceMeters: distance,
                            distanceKm: (distance / 1000).toFixed(1) + ' km',
                            etaMinutes: Math.max(1, Math.ceil((distance / 1000 / 30) * 60)),
                            typeId: driverData.type || null,
                            type: driverUseFor,
                        });
                    }
                });

                vehicles.sort((a, b) => a.distanceMeters - b.distanceMeters);

                console.log(`✅ [NEARBY] ${vehicles.length} found | online matching: ${totalOnline} | without location: ${withoutLocation}\n`);

                socket.emit('nearbyVehicles', {
                    success: true,
                    type: requestedType,
                    count: vehicles.length,
                    vehicles,
                    nearbyDrivers: vehicles,            // alias, jis naam se frontend padhe
                    radiusMeters: radius,
                    totalOnline,
                    withoutLocation,
                });
            } catch (err) {
                console.error('getNearbyVehicles error:', err);
                socket.emit('nearbyVehicles', { success: false, message: 'Server error' });
            }
        });

        // Disconnect
        socket.on('disconnect', () => {
            if (socket.userId && socket.role === 'driver') {
                activeDrivers.delete(socket.userId.toString());
                console.log(`Driver removed from map: ${socket.userId}`);
            }
            console.log('Client disconnected:', socket.id);
        });
    });
};