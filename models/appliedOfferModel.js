// models/appliedOfferModel.js  ✅ NEW
// User ne jo coupon "apply" kiya hai (payment hone se pehle) wo yahan save hota hai.
// Isse offers list me `isApply: true/false` dikhta hai. Payment ho jaye ya 24 ghante baad apne aap delete.
const mongoose = require('mongoose');

const appliedOfferSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true }, // ek time par 1 coupon
    offerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Offer', required: true },
    code: { type: String },
    discount: { type: Number, default: 0 },
    appliedAt: { type: Date, default: Date.now, expires: 60 * 60 * 24 }, // 24h TTL
});

module.exports = mongoose.model('AppliedOffer', appliedOfferSchema);