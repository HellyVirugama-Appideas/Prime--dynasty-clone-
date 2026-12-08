const mongoose = require('mongoose');

const driverRatingSchema = new mongoose.Schema({
    driver: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Driver',
        required: true,
    },
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
    },
    // ✅ NEW — rating ab ride ke hisaab se (pehle sirf user+driver ke hisaab se thi)
    ride: { type: mongoose.Schema.Types.ObjectId, ref: 'Ride', index: true },
    rating: { type: Number, required: [true, 'rating.rating'] },
    comment: String,
    createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('Driver Rating', driverRatingSchema);