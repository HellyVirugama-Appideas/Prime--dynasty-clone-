const mongoose = require('mongoose');

const rideSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
    },
    driver: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Driver',
        required: true,
    },

    type: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Type',
    },

    pickupAddress: { type: String, required: true },
    pickupLat: { type: String, required: true },
    pickupLng: { type: String, required: true },

    endAddress: { type: String, required: true },
    endLat: { type: String, required: true },
    endLng: { type: String, required: true },

    time: String,
    distance: String,

    otp: { type: Number, required: true },
    status: {
        type: String,
        enum: ['Ongoing', 'Upcoming', 'Completed', 'Cancelled', 'Expired'],
        required: true,
    },
    rideStatus: {
        type: String,
        enum: ['start', 'wayToPickup', 'arrived', 'tripStarted', 'wayToDone', 'complete'], // ✅ 'arrived' = driver pickup par pahunch gaya
        default: 'start',
    },
    paymentStatus: String,
    paymentMethod: String,
    cancellationReason: String,
    price: { type: Number },

    // Phase 1 — MVP Fare System: trip classification (Short/Medium/Long)
    tripType: { type: String, enum: ['Short', 'Medium', 'Long'], default: null },

    baseFare: { type: Number, default: 0 },
    distanceCharge: { type: Number, default: 0 },
    platformFee: { type: Number, default: 0 },
    surgeCharge: { type: Number, default: 0 },
    estimatedTotal: { type: Number, default: 0 },

    isSchedule: { type: Boolean, default: false },
    scheduleTime: Date,
    createdAt: { type: Date, default: Date.now },
    completedAt: { type: Date }, // driver ride complete karta hai tab set hota hai
    tripStartedAt: { type: Date }, // ✅ NEW — OTP verify hone par trip shuru (duration ke liye)
    arrivedAt: { type: Date },   // ✅ NEW — driver ne 'Arrived' button dabaya tab set hota hai
    paymentRequestedAt: { type: Date }, // ✅ NEW — driver ne 'Collect Payment' dabaya tab set hota hai

    // ✅ NEW — Tip (Trip Completed screen)
    tipAmount: { type: Number, default: 0 },          // dollars
    tipPaymentMethod: { type: String, enum: ['wallet', 'cash'] },
    tippedAt: { type: Date },

    // NAYA CODE:
    cancellationReason: String,
    cancelReasonId: { type: mongoose.Schema.Types.ObjectId, ref: 'CancelReason' },
});

module.exports = new mongoose.model('Ride', rideSchema);