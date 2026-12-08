// controllers/driver/collectPaymentController.js  ✅ NEW
// Driver app: "Collect Payment" / "Payment Collected" box (Figma)
//
//   GET  /api/driver/collect-payment/:rideId   → box ki saari details
//   POST /api/driver/collect-payment           → "Collect Payment" button: user ko payment ki notification
//                                                 body: { rideId }

const createError = require('http-errors');
const mongoose = require('mongoose');

const Ride = require('../../models/rideModel');
const Transaction = require('../../models/transaction');
const FareConfig = require('../../models/fareConfigModel');
const { calculateFare, getActiveFareConfig } = require('../../utils/fareEngine');
const { sendRideNotification } = require('../../utils/sendNotification');
const { getEstimatedEarnings } = require('../../utils/rideRequestPayload');
const geolib = require('geolib');

const CUR = process.env.CURRENCY_SYMBOL || '$';
const AVG_SPEED_KMH = 30;
const RESEND_COOLDOWN_MS = 10 * 1000;   // double-tap par duplicate notification na jaye

const round2 = n => Number((Number(n) || 0).toFixed(2));
const cents = v => (v === undefined || v === null ? null : round2(v / 100));
const money = n => `${CUR}${round2(n).toFixed(2)}`;
const cap = s => (s ? String(s).charAt(0).toUpperCase() + String(s).slice(1) : null);
const KM_TO_MI = 0.621371;

// Dono APIs ke liye common: ride + fare numbers
async function loadRideAndFare(rideId, driverId) {
    if (!mongoose.Types.ObjectId.isValid(rideId)) throw createError.BadRequest('Invalid rideId.');

    const ride = await Ride.findById(rideId)
        .populate('user', 'name phone fcmToken')
        .populate('driver', 'name profile')
        .lean();
    if (!ride) throw createError.NotFound('Ride not found.');

    const rideDriverId = ride.driver?._id ? String(ride.driver._id) : String(ride.driver || '');
    if (rideDriverId !== String(driverId)) throw createError.Forbidden('You are not authorized for this ride.');

    if (ride.status !== 'Completed') {
        throw createError.BadRequest(`Ride is not completed yet. Current status: ${ride.status}`);
    }

    const [tx, fareConfig] = await Promise.all([
        Transaction.findOne({ rideId: ride._id, status: 'completed' }).sort({ createdAt: -1 }).lean(),
        getActiveFareConfig(FareConfig),
    ]);

    const distanceKm = [ride.pickupLat, ride.pickupLng, ride.endLat, ride.endLng].every(v => v !== undefined && v !== '')
        ? round2(geolib.getDistance(
            { latitude: Number(ride.pickupLat), longitude: Number(ride.pickupLng) },
            { latitude: Number(ride.endLat), longitude: Number(ride.endLng) }
        ) / 1000)
        : 0;

    let { baseFare, distanceCharge, platformFee, surgeCharge, estimatedTotal } = ride;
    if (!estimatedTotal) {
        const f = calculateFare({ distanceKm, fareConfig });
        baseFare = f.baseFare; distanceCharge = f.distanceCharge;
        platformFee = f.platformFee; surgeCharge = f.surgeCharge; estimatedTotal = f.estimatedTotal;
    }

    const subtotal = round2(estimatedTotal || ride.price || 0);
    const discount = round2(cents(tx?.discountAmount) || 0);
    const isPaid = ride.paymentStatus === 'completed' || !!tx;
    const totalFare = tx && tx.amount !== undefined ? cents(tx.amount) : round2(Math.max(0, subtotal - discount));

    return { ride, tx, distanceKm, baseFare, distanceCharge, platformFee, surgeCharge, subtotal, discount, totalFare, isPaid };
}

// ====================================================================
// GET /api/driver/collect-payment/:rideId
// ====================================================================
exports.getCollectPaymentDetails = async (req, res, next) => {
    try {
        const driverId = String(req.driver?._id || req.driver?.id || '');
        if (!driverId) return next(createError.Unauthorized('Driver authentication failed. Please login again.'));

        const f = await loadRideAndFare(req.params.rideId, driverId);
        const { ride, tx } = f;

        const durationMin = ride.arrivedAt && ride.completedAt
            ? Math.max(1, Math.round((new Date(ride.completedAt) - new Date(ride.arrivedAt)) / 60000))
            : Math.max(1, Math.round((f.distanceKm / AVG_SPEED_KMH) * 60));

        let earningAmount = tx?.driverAmount ? cents(tx.driverAmount) : null;
        if (earningAmount === null) {
            try { earningAmount = (await getEstimatedEarnings(f.totalFare)).amount; } catch (e) { earningAmount = null; }
        }

        // Unpaid ride me method abhi pata nahi hota — driver cash collect kar raha hai, isliye default 'cash'
        const methodRaw = tx?.paymentMethod || ride.paymentMethod || 'cash';
        const methodLabel = cap(methodRaw);

        // ✅ Tip (user ne payment ke time tipAmount bheja ho to) — amount alag, tip alag, total alag
        const tipAmount = Number(ride.tipAmount || (tx?.tipAmount ? tx.tipAmount / 100 : 0) || 0);
        const totalAmount = round2(f.totalFare + tipAmount);

        // Figma ke rows: Base Fare · Payment Method · Platform Fee  (+ jo charges lage ho)
        const lines = [
            { key: 'baseFare', label: 'Base Fare', value: round2(f.baseFare), display: money(f.baseFare) },
        ];
        if (f.distanceCharge > 0) lines.push({ key: 'distanceCharge', label: 'Distance Charge', value: round2(f.distanceCharge), display: money(f.distanceCharge) });
        lines.push({ key: 'paymentMethod', label: 'Payment Method', value: methodRaw, display: methodLabel });
        lines.push({ key: 'platformFee', label: 'Platform Fee', value: round2(f.platformFee), display: money(f.platformFee) });
        if (f.surgeCharge > 0) lines.push({ key: 'surgeCharge', label: 'Surge Charge', value: round2(f.surgeCharge), display: money(f.surgeCharge) });
        if (f.discount > 0) lines.push({ key: 'discount', label: 'Discount', value: f.discount, display: `-${money(f.discount)}` });
        if (tipAmount > 0) lines.push({ key: 'tip', label: 'Tip', value: tipAmount, display: money(tipAmount) });

        res.json({
            code: '1',
            message: req.t ? req.t('success') : 'success',
            data: {
                rideId: String(ride._id),
                title: f.isPaid ? 'Payment Collected' : 'Collect Payment',   // Figma: dono state
                isPaymentCollected: f.isPaid,
                paymentStatus: f.isPaid ? 'completed' : 'pending',
                currency: CUR,

                pickup: {
                    address: ride.pickupAddress,
                    latitude: Number(ride.pickupLat),
                    longitude: Number(ride.pickupLng),
                    awayText: [ride.time, ride.distance].filter(Boolean).join(' · ') || null,   // "4 min away · 1.2 mi"
                },
                dropoff: {
                    address: ride.endAddress,
                    latitude: Number(ride.endLat),
                    longitude: Number(ride.endLng),
                },

                trip: {
                    distanceKm: f.distanceKm,
                    distanceMi: round2(f.distanceKm * KM_TO_MI),
                    durationMin,
                    summaryText: `${f.distanceKm} km · ${durationMin} min`,   // "8.5 mi · 22 min"
                },

                estimatedEarnings: {
                    amount: earningAmount,
                    display: earningAmount !== null ? money(earningAmount) : null,
                },

                fareDetails: {
                    lines,                                  // UI me upar se neeche isi order me dikhao
                    baseFare: round2(f.baseFare),
                    distanceCharge: round2(f.distanceCharge),
                    platformFee: round2(f.platformFee),
                    surgeCharge: round2(f.surgeCharge),
                    discount: f.discount,
                    paymentMethod: methodRaw,
                    totalFare: f.totalFare,                 // simple amount (fare, tip ke bina)
                    totalFareDisplay: money(f.totalFare),
                    tipAmount,                              // ✅ tip alag
                    tipAmountDisplay: money(tipAmount),
                    totalAmount,                            // ✅ fare + tip = total
                    totalAmountDisplay: money(totalAmount),
                },

                rider: ride.user ? { id: String(ride.user._id), name: ride.user.name || null, phone: ride.user.phone || null } : null,

                paymentRequestedAt: ride.paymentRequestedAt || null,

                // Buttons (Figma): [Report Issue] [Collect Payment]  →  paid hone par  [Continue to Home]
                buttons: {
                    reportIssue: !f.isPaid,
                    collectPayment: !f.isPaid,
                    continueToHome: f.isPaid,
                },
            },
        });
    } catch (error) {
        console.error('getCollectPaymentDetails error:', error);
        next(error);
    }
};

// ====================================================================
// POST /api/driver/collect-payment      body: { rideId }
// "Collect Payment" button → user ko "payment karo" notification (FCM + socket)
// ====================================================================
exports.requestPayment = async (req, res, next) => {
    try {
        const driverId = String(req.driver?._id || req.driver?.id || '');
        const { rideId } = req.body;

        console.log('\n========== 💰 COLLECT PAYMENT API CALLED ==========');
        console.log('   rideId  :', rideId);
        console.log('   driverId:', driverId);

        if (!rideId) return next(createError.BadRequest('rideId is required'));
        if (!driverId) return next(createError.Unauthorized('Driver authentication failed. Please login again.'));

        const f = await loadRideAndFare(rideId, driverId);
        const { ride } = f;

        if (f.isPaid) {
            console.log('   ℹ️  Payment already collected');
            return next(createError.BadRequest('Payment already collected for this ride'));
        }

        // Double-tap protection
        if (ride.paymentRequestedAt && Date.now() - new Date(ride.paymentRequestedAt).getTime() < RESEND_COOLDOWN_MS) {
            console.log('   ⏳ Request abhi abhi bheji thi — dobara nahi bheji');
            return res.json({
                code: '1',
                message: 'Payment request already sent',
                alreadyRequested: true,
                rideId: String(ride._id),
                amount: f.totalFare,
                paymentRequestedAt: ride.paymentRequestedAt,
            });
        }

        await Ride.findByIdAndUpdate(ride._id, { paymentRequestedAt: new Date() });

        const amountText = money(f.totalFare);
        const title = 'Payment Request';
        const body = `Your driver is requesting payment of ${amountText} for your completed trip. Please complete the payment.`;
        const driverName = ride.driver?.name || '';

        // ---- FCM to user (user ki Inbox me bhi save hoti hai) ----
        let fcmSent = false;
        if (ride.user?.fcmToken) {
            try {
                await sendRideNotification(ride.user.fcmToken, {
                    title,
                    body,
                    type: 'payment_request',
                    rideId: String(ride._id),
                    amount: f.totalFare,
                    currency: CUR,
                    paymentMethod: ride.paymentMethod || 'cash',
                    driverName,
                    user: ride.user._id,        // `driver` nahi bheja: ye notification driver ki list me nahi jayegi
                });
                fcmSent = true;
                console.log('   ✅ FCM sent to user:', String(ride.user._id));
            } catch (e) {
                console.error('   ❌ FCM to user failed:', e.code || '', e.message);
            }
        } else {
            console.log('   ⏭️  FCM skip → user ka fcmToken nahi hai');
        }

        // ---- Socket to user ----
        let socketSent = false;
        if (global.io) {
            global.io.to(String(ride.user._id)).emit('paymentRequest', {
                rideId: String(ride._id),
                title,
                message: body,
                amount: f.totalFare,
                amountDisplay: amountText,
                currency: CUR,
                driverName,
                requestedAt: new Date().toISOString(),
            });
            socketSent = true;
            console.log('   ✅ Socket paymentRequest sent to user room:', String(ride.user._id));
        }

        console.log(`========== ✅ COLLECT PAYMENT DONE | fcm: ${fcmSent} | socket: ${socketSent} ==========\n`);

        res.json({
            code: '1',
            message: 'Payment request sent to user',
            rideId: String(ride._id),
            amount: f.totalFare,
            amountDisplay: amountText,
            notified: { fcm: fcmSent, socket: socketSent },
        });
    } catch (error) {
        console.error('❌ requestPayment error:', error);
        next(error);
    }
};