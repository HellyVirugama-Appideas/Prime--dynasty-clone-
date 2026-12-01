// utils/generateRideOtp.js  ✅ NEW
// Ride OTP hamesha 4 digit (1000–9999). Number me 0 se shuru hone wala OTP (0123 → 123) 3 digit ban jata,
// isliye pehla digit kabhi 0 nahi hota.
module.exports = () => Math.floor(1000 + Math.random() * 9000);