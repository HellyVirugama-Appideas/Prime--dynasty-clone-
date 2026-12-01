const mongoose = require('mongoose');

// Inbox me kuch items DB docs nahi hote (ride completed, wallet top-up, offer unlocked —
// ye Ride / Wallet / Offer se live bante hain). Unka "read" / "deleted" state yahan store hota hai.
const inboxStateSchema = new mongoose.Schema(
    {
        userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
        readKeys: { type: [String], default: [] },      // e.g. "ride:<id>", "offer:<id>", "wallet:<id>"
        deletedKeys: { type: [String], default: [] },
        readAllAt: { type: Date },                       // is time se pehle ke sab items read
    },
    { timestamps: true }
);

module.exports = mongoose.model('InboxState', inboxStateSchema);