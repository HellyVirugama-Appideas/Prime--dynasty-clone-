// controllers/user/recentDestinationsController.js  ✅ NEW
// Home page: user ki recently completed trips ke destination addresses
//
//   GET /api/user/recent-destinations?limit=5

const Ride = require('../../models/rideModel');

exports.getRecentDestinations = async (req, res, next) => {
    try {
        const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 5, 1), 20);

        const rides = await Ride.find({ user: req.user.id, status: 'Completed', endAddress: { $exists: true, $ne: '' } })
            .select('endAddress endLat endLng completedAt createdAt')
            .sort({ completedAt: -1, createdAt: -1 })
            .limit(100)
            .lean();

        // Same address dobara na aaye (sabse recent wala rakhte hain) + kitni baar gaya
        const map = new Map();
        for (const r of rides) {
            const key = String(r.endAddress).trim().toLowerCase();
            if (!map.has(key)) {
                map.set(key, {
                    title: String(r.endAddress).split(',')[0].trim(),
                    address: String(r.endAddress).trim(),
                    latitude: Number(r.endLat),
                    longitude: Number(r.endLng),
                    lastTripAt: r.completedAt || r.createdAt,
                    lastRideId: String(r._id),
                    tripsCount: 1,
                });
            } else {
                map.get(key).tripsCount += 1;
            }
        }

        const destinations = Array.from(map.values()).slice(0, limit);

        res.json({
            code: '1',
            message: req.t ? req.t('success') : 'success',
            count: destinations.length,
            destinations,
        });
    } catch (error) {
        console.error('getRecentDestinations error:', error);
        next(error);
    }
};