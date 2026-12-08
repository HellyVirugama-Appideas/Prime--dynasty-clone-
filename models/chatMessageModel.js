// models/chatMessageModel.js
const mongoose = require('mongoose');

const chatMessageSchema = new mongoose.Schema({
    bookingId: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking' },
    rideId: { type: mongoose.Schema.Types.ObjectId, ref: 'Ride' },

    sender: { type: String, required: true },
    receiver: { type: String, required: true },

    // ✅ NEW — message type: text | image | audio
    messageType: { type: String, enum: ['text', 'image', 'audio', 'document'], default: 'text' },

    // text ke liye required; image/audio me message = caption (optional)
    message: {
        type: String,
        trim: true,
        default: '',
        required: function () {
            return !this.messageType || this.messageType === 'text';
        },
    },

    // ✅ NEW — media fields (camera / gallery image, audio)
    mediaUrl: { type: String },                    // e.g. /uploads/chat/chat-17958...jpg
    mediaMime: { type: String },                   // image/jpeg, audio/mpeg ...
    mediaSize: { type: Number },                   // bytes
    mediaName: { type: String },                   // original file name
    mediaSource: { type: String, enum: ['camera', 'gallery', 'audio', 'document'] }, // kahan se aaya
    duration: { type: Number, default: 0 },        // audio duration (seconds)

    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date },

    // Soft Delete
    isDeletedByUser: { type: Boolean, default: false },
    isDeletedByDriver: { type: Boolean, default: false },
    deletedByUserAt: { type: Date },
    deletedByDriverAt: { type: Date },

    // Extra fields
    isRead: { type: Boolean, default: false },
    edited: { type: Boolean, default: false },
    originalMessage: String,
});

chatMessageSchema.pre('save', function (next) {
    this.updatedAt = Date.now();
    next();
});

module.exports = mongoose.model('ChatMessage', chatMessageSchema);