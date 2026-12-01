// // const mongoose = require('mongoose');

// // const notificationSchema = new mongoose.Schema(
// //     {
// //         user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
// //         driver: { type: mongoose.Schema.Types.ObjectId, ref: 'Driver' },
// //         car: { type: mongoose.Schema.Types.ObjectId, ref: 'Car' },
// //         title: { type: String, required: true },
// //         body: { type: String, required: true },
// //         bookingId: {
// //             type: mongoose.Schema.Types.ObjectId,
// //             ref: 'Booking',
// //         },
// //         requestId: {
// //             type: mongoose.Schema.Types.ObjectId,
// //             ref: 'Booking Request',
// //         },
// //         paymentRequired: { type: Boolean, default: false },
// //     },
// //     { timestamps: true }
// // );

// // module.exports = mongoose.model('Notification', notificationSchema);


// const mongoose = require('mongoose');

// const notificationSchema = new mongoose.Schema(
//     {
//         user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
//         driver: { type: mongoose.Schema.Types.ObjectId, ref: 'Driver' },
//         car: { type: mongoose.Schema.Types.ObjectId, ref: 'Car' },
//         title: { type: String, required: true },
//         body: { type: String, required: true },
//         bookingId: {
//             type: mongoose.Schema.Types.ObjectId,
//             ref: 'Booking',
//         },
//         requestId: {
//             type: mongoose.Schema.Types.ObjectId,
//             ref: 'Booking Request',
//         },
//         paymentRequired: { type: Boolean, default: false },

//         // ✅ NEW — Inbox screen support
//         // ride_completed | offer_unlocked | price_drop | wallet_topup | general | chat_message ...
//         // (plain String rakha hai taaki purane sendNotification() calls kabhi validation me fail na ho)
//         type: { type: String, default: 'general' },
//         isRead: { type: Boolean, default: false },
//         offer: { type: mongoose.Schema.Types.ObjectId, ref: 'Offer' },
//         ride: { type: mongoose.Schema.Types.ObjectId, ref: 'Ride' },
//         meta: { type: mongoose.Schema.Types.Mixed },   // extra data (amount, code, etc.)
//         isDeleted: { type: Boolean, default: false },  // inbox se user ne delete kiya
//     },
//     { timestamps: true }
// );

// notificationSchema.index({ user: 1, createdAt: -1 });

// module.exports = mongoose.model('Notification', notificationSchema);


const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema(
    {
        user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        driver: { type: mongoose.Schema.Types.ObjectId, ref: 'Driver' },
        car: { type: mongoose.Schema.Types.ObjectId, ref: 'Car' },
        title: { type: String, required: true },
        body: { type: String, required: true },
        bookingId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Booking',
        },
        requestId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Booking Request',
        },
        paymentRequired: { type: Boolean, default: false },

        // ✅ NEW — Inbox screen support
        // ride_completed | offer_unlocked | price_drop | wallet_topup | general | chat_message ...
        // (plain String rakha hai taaki purane sendNotification() calls kabhi validation me fail na ho)
        type: { type: String, default: 'general' },
        isRead: { type: Boolean, default: false },
        offer: { type: mongoose.Schema.Types.ObjectId, ref: 'Offer' },
        ride: { type: mongoose.Schema.Types.ObjectId, ref: 'Ride' },
        meta: { type: mongoose.Schema.Types.Mixed },   // extra data (amount, code, etc.)
        isDeleted: { type: Boolean, default: false },  // inbox se user ne delete kiya
       
        image: {
            type: String,
            default: null,
        },
    },
    { timestamps: true }
);

notificationSchema.index({ user: 1, createdAt: -1 });

module.exports = mongoose.model('Notification', notificationSchema);