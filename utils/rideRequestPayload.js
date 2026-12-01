// utils/rideRequestPayload.js  ✅ NEW
// Driver ko "New Ride Request" ke liye structured data: Trip details + Estimated Earnings.
// Isi payload ko FCM (notification data) aur socket ('newRideRequest') dono me bheja jata hai.

const { calculateCommission } = require('./commissionHelper');

const CUR = '$';
const AVG_SPEED_KMH = 30; // bookRide me bhi yahi use hota hai
const round2 = n => Number((Number(n) || 0).toFixed(2));

// estimatedTotal (dollars) → driver ko kitna milega (admin commission ke baad)
async function getEstimatedEarnings(totalFare) {
    const total = round2(totalFare);
    const { adminCommission, driverAmount, commissionRate, commissionType } =
        await calculateCommission(Math.round(total * 100), 'ride_payment'); // helper cents leta hai

    const earning = round2(driverAmount / 100);
    return {
        currency: CUR,
        totalFare: total,
        commissionAmount: round2(adminCommission / 100),
        commissionRate,
        commissionType,
        amount: earning,
        display: `${CUR}${earning.toFixed(2)}`,
    };
}

/**
 * @param {Object} o
 * @param {Object} o.ride            Ride request doc/object
 * @param {Object} o.user            Rider (name, phone, profile)
 * @param {string} o.useFor          'taxi' | 'bike'
 * @param {number} o.tripDistanceKm  pickup → dropoff distance
 * @param {Object} o.earnings        getEstimatedEarnings() ka result
 * @param {Object} [o.pickupInfo]    { distanceText, timeText, distanceKm } driver → pickup
 * @param {Object} [o.vehicleType]   { id, name, capacity }
 * @param {string} [o.driverId]
 */
function buildRideRequestData({ ride, user, useFor, tripDistanceKm, earnings, pickupInfo = {}, vehicleType = null, driverId = null }) {
    const distanceKm = round2(tripDistanceKm);
    const durationMin = Math.max(1, Math.round((distanceKm / AVG_SPEED_KMH) * 60));
    const now = Date.now();
    const EXPIRY_SEC = 30;

    const pickup = {
        address: ride.pickupAddress,
        latitude: Number(ride.pickupLat),
        longitude: Number(ride.pickupLng),
    };
    const dropoff = {
        address: ride.endAddress,
        latitude: Number(ride.endLat),
        longitude: Number(ride.endLng),
    };
    const distanceText = pickupInfo.distanceText || 'N/A';   // driver se pickup tak  e.g. "0.6 km away"
    const timeText = pickupInfo.timeText || 'N/A';           // e.g. "1 minutes away"

    return {
        type: 'new_ride_request',
        rideId: String(ride._id),
        driverId: driverId ? String(driverId) : null,
        useFor,
        vehicleType,                                          // { id, name, capacity }
        isSchedule: !!ride.isSchedule,
        scheduleTime: ride.scheduleTime ? new Date(ride.scheduleTime).toISOString() : null,
        requestedAt: new Date(now).toISOString(),
        expiresInSeconds: EXPIRY_SEC,
        expiresAt: new Date(now + EXPIRY_SEC * 1000).toISOString(),

        // ---- Driver → Pickup (top level, purane format jaisa) ----
        distance: distanceText,
        time: timeText,

        rider: {
            id: String(user._id || user.id),
            name: user.name || '',
            phone: user.phone || '',
            profile: user.profile || null,
        },

        // ---- PICKUP DATA ----
        pickup: {
            ...pickup,
            distance: distanceText,
            time: timeText,
            distanceKm: pickupInfo.distanceKm ?? null,
        },

        // ---- TRIP DATA ----
        trip: {
            pickup,
            dropoff,
            pickupAddress: pickup.address,
            dropoffAddress: dropoff.address,
            tripType: ride.tripType || null,                  // Short | Medium | Long
            distanceKm,
            distanceText: `${distanceKm} km`,
            durationMin,
            durationText: `${durationMin} min`,
        },

        // ---- FARE (rider jo pay karega) ----
        fare: {
            currency: CUR,
            baseFare: ride.baseFare ?? 0,
            distanceCharge: ride.distanceCharge ?? 0,
            platformFee: ride.platformFee ?? 0,
            surgeCharge: ride.surgeCharge ?? 0,
            estimatedTotal: ride.estimatedTotal ?? ride.price ?? 0,
        },

        // ---- ESTIMATED EARNINGS (driver ko kitna milega) ----
        estimatedEarnings: earnings,
    };
}

// driver → pickup distance (meters) se wahi text jo book_ride me bante hain
function formatPickupInfo(distanceInMeters) {
    const m = Math.round(Number(distanceInMeters) || 0);
    const km = Number((m / 1000).toFixed(1));
    const minutes = Math.round((km / AVG_SPEED_KMH) * 60);
    return {
        distanceText: m < 100 ? `${m} meter away` : `${km} km away`,
        timeText: minutes < 1 ? 'less than a minute away' : `${minutes} minutes away`,
        distanceKm: Number((m / 1000).toFixed(3)),
    };
}

/**
 * ✅ EK HI PAYLOAD — FCM notification data, socket 'newRideRequest' aur book_ride response (driverRequest)
 * teeno me yahi object jata hai, isliye teeno hamesha same rahenge.
 *   title / body  → FCM me notification ke hisse me jaate hain, baaki sab `data` me
 */
function buildNewRideRequestPayload({ driverId, user, ride, useFor, distance = 'N/A', time = 'N/A', request }) {
    const plainRide = typeof ride.toObject === 'function' ? ride.toObject() : ride;
    return {
        driverId: String(driverId),
        userId: String(user._id || user.id),
        ride: plainRide,
        rideId: String(plainRide._id),
        distance,                      // driver → pickup tak ka distance   e.g. "5 meter away"
        time,                          // driver → pickup tak pahunchne ka time e.g. "less than a minute away"
        trip: request?.trip?.distanceText || null,   // ✅ NEW — total trip km (pickup → dropoff)   e.g. "17.2 km"
        title: 'New Ride Request',
        body: `You have a new ride request ${distance} (${time}).`,
        driver: String(driverId),
        useFor,
        request,                       // pickup + trip + fare + estimatedEarnings
    };
}

module.exports = { getEstimatedEarnings, buildRideRequestData, buildNewRideRequestPayload, formatPickupInfo };