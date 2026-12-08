// controllers/user/tripSummaryController.js  ✅ NEW
// User app ki "Trip Completed" screen ki API.
//
//   GET /api/user/trip-completed/:rideId
//
// Screen ke sections:  Driver card (name / rating / call) · Rate your ride · Pickup & Drop-off ·
//                      Trip (km · min) · Estimated earnings · Trip fare details · Add a Tip

const createError = require('http-errors');
const mongoose = require('mongoose');
const geolib = require('geolib');

const Ride = require('../../models/rideModel');
const Transaction = require('../../models/transaction');
const Rating = require('../../models/driverRatingModel');
const FareConfig = require('../../models/fareConfigModel');
const { calculateFare, getActiveFareConfig } = require('../../utils/fareEngine');
const { getEstimatedEarnings } = require('../../utils/rideRequestPayload');

const CUR = process.env.CURRENCY_SYMBOL || '$';
const APP_NAME = process.env.APP_NAME || 'ZESS';
const AVG_SPEED_KMH = 30;                       // duration estimate (book_ride jaisa)
const TIP_QUICK_AMOUNTS = [1, 5, 10];           // $1  $5  $10 buttons

const round2 = n => Number((Number(n) || 0).toFixed(2));
const cents = v => (v === undefined || v === null ? null : round2(v / 100)); // Transaction amounts cents me hain
const money = n => `${CUR}${round2(n).toFixed(2)}`;
const KM_TO_MI = 0.621371;

exports.getTripCompleted = async (req, res, next) => {
    try {
        const { rideId } = req.params;
        if (!mongoose.Types.ObjectId.isValid(rideId)) return next(createError.BadRequest('Invalid rideId.'));

        const ride = await Ride.findOne({ _id: rideId, user: req.user.id })
            .populate('driver', 'name profile phone country_code rating plateNumber vehiclePhoto')
            .select('-__v')
            .lean();

        if (!ride) return next(createError.NotFound('Ride not found.'));
        if (ride.status !== 'Completed') {
            return next(createError.BadRequest(`Trip is not completed yet. Current status: ${ride.status}`));
        }

        const [tx, myRating, fareConfig] = await Promise.all([
            Transaction.findOne({ rideId: ride._id }).sort({ createdAt: -1 }).lean(),
            // ✅ ab isi ride ki rating dekhte hain (pehle driver ki koi bhi purani rating mil jati thi → canRate hamesha false)
            ride.driver ? Rating.findOne({ user: req.user.id, ride: ride._id }).lean() : null,
            getActiveFareConfig(FareConfig),
        ]);

        // ---------------- Trip (km · min) ----------------
        const hasCoords = [ride.pickupLat, ride.pickupLng, ride.endLat, ride.endLng].every(v => v !== undefined && v !== '');
        const distanceKm = hasCoords
            ? round2(geolib.getDistance(
                { latitude: Number(ride.pickupLat), longitude: Number(ride.pickupLng) },
                { latitude: Number(ride.endLat), longitude: Number(ride.endLng) }
            ) / 1000)
            : 0;

        // Driver ne "Arrived" dabaya aur ride complete hui — in dono se asli time; warna distance se estimate
        let durationMin;
        if (ride.arrivedAt && ride.completedAt) {
            durationMin = Math.max(1, Math.round((new Date(ride.completedAt) - new Date(ride.arrivedAt)) / 60000));
        } else {
            durationMin = Math.max(1, Math.round((distanceKm / AVG_SPEED_KMH) * 60));
        }

        // ---------------- Fare details ----------------
        let { baseFare, distanceCharge, platformFee, surgeCharge, estimatedTotal } = ride;
        if (!estimatedTotal) {
            // purani rides (fare breakup save nahi tha) — config se dobara nikalo
            const f = calculateFare({ distanceKm, fareConfig });
            baseFare = f.baseFare; distanceCharge = f.distanceCharge;
            platformFee = f.platformFee; surgeCharge = f.surgeCharge; estimatedTotal = f.estimatedTotal;
        }
        const subtotal = round2(estimatedTotal || ride.price || 0);
        const discount = round2(cents(tx?.discountAmount) || 0);
        const taxesAndFees = round2((platformFee || 0) + (surgeCharge || 0));
        const totalFare = tx && tx.amount !== undefined ? cents(tx.amount) : round2(Math.max(0, subtotal - discount));

        // ---------------- Driver earnings (screen par "Your estimated earnings") ----------------
        let earningAmount = tx?.driverAmount ? cents(tx.driverAmount) : null;
        if (earningAmount === null) {
            try { earningAmount = (await getEstimatedEarnings(subtotal)).amount; } catch (e) { earningAmount = null; }
        }

        const d = ride.driver;
        res.json({
            code: '1',
            message: req.t ? req.t('success') : 'success',
            data: {
                rideId: String(ride._id),
                title: 'Trip Completed!',
                subtitle: `Thank you for riding with ${APP_NAME}.`,
                status: ride.status,
                completedAt: ride.completedAt || null,
                currency: CUR,

                // ---- Driver card ----
                driver: d ? {
                    id: String(d._id),
                    name: d.name || null,
                    profile: d.profile || null,
                    rating: Number(d.rating) || 0,                 // 4.8
                    phone: d.phone || null,                        // call button
                    countryCode: d.country_code || null,
                    vehiclePlateNumber: d.plateNumber || null,
                } : null,

                // ---- Rate your ride (stars) ----
                rating: {
                    maxStars: 5,
                    canRate: !!d && !myRating,
                    myRating: myRating ? { rating: myRating.rating, comment: myRating.comment || null } : null,
                },

                // ---- Pickup / Drop-off ----
                pickup: {
                    address: ride.pickupAddress,
                    latitude: Number(ride.pickupLat),
                    longitude: Number(ride.pickupLng),
                    awayText: [ride.time, ride.distance].filter(Boolean).join(' · ') || null,  // "4 min away · 1.2 mi" (driver app ne accept ke time bheja)
                },
                dropoff: {
                    address: ride.endAddress,
                    latitude: Number(ride.endLat),
                    longitude: Number(ride.endLng),
                },

                // ---- Trip (8.5 mi · 22 min) ----
                trip: {
                    distanceKm,
                    distanceMi: round2(distanceKm * KM_TO_MI),
                    distanceText: `${distanceKm} km`,
                    durationMin,
                    durationText: `${durationMin} min`,
                    summaryText: `${distanceKm} km · ${durationMin} min`,
                    tripType: ride.tripType || null,
                },

                // ---- Your estimated earnings ----
                estimatedEarnings: {
                    amount: earningAmount,
                    display: earningAmount !== null ? money(earningAmount) : null,
                },

                // ---- Trip fare details ----
                fareDetails: {
                    baseFare: round2(baseFare),
                    distanceCharge: round2(distanceCharge),
                    taxesAndFees,                                   // platform fee + surge
                    platformFee: round2(platformFee),
                    surgeCharge: round2(surgeCharge),
                    subtotal,
                    discount,                                       // positive number; app "-$1.00" dikhaye
                    couponCode: tx?.couponCode || null,
                    totalFare,                                      // simple amount (jo user ne fare ke liye pay kiya)
                    tipAmount: round2(ride.tipAmount || (tx?.tipAmount ? tx.tipAmount / 100 : 0) || 0),            // ✅ tip alag
                    totalAmount: round2(totalFare + (ride.tipAmount || (tx?.tipAmount ? tx.tipAmount / 100 : 0) || 0)), // ✅ fare + tip
                    display: {
                        baseFare: money(baseFare),
                        distanceCharge: money(distanceCharge),
                        taxesAndFees: money(taxesAndFees),
                        discount: discount ? `-${money(discount)}` : money(0),
                        totalFare: money(totalFare),
                    },
                },

                payment: {
                    method: tx?.paymentMethod || ride.paymentMethod || null,
                    status: tx?.status || ride.paymentStatus || null,
                    transactionId: tx ? String(tx._id) : null,
                },

                // ---- Add a Tip ----
                tip: {
                    placeholder: 'Enter amount',
                    quickAmounts: TIP_QUICK_AMOUNTS,
                    currency: CUR,
                    given: ride.tipAmount > 0
                        ? { amount: ride.tipAmount, display: money(ride.tipAmount), paymentMethod: ride.tipPaymentMethod || null, tippedAt: ride.tippedAt || null }
                        : null,
                },
            },
        });
    } catch (error) {
        console.error('getTripCompleted error:', error);
        next(error);
    }
};