// const router = require('express').Router();
// const fileUpload = require('express-fileupload');

// const { checkDriver } = require('../../controllers/driver/authController');
// const rideController = require('../../controllers/driver/rideController');

// // Rides
// router.get('/rides', checkDriver, rideController.getRides);

// // router.get('/fare-details', checkDriver, rideController.getFareDetails);

// router.post('/verify_ride_otp', fileUpload(), rideController.verifyRideOTP);

// router.post('/response', fileUpload(), rideController.driverResponse);

// router.post('/start-journey',checkDriver, rideController.startJourney);
// router.post('/arrived', fileUpload(), checkDriver, rideController.arrivedAtPickup); // ✅ NEW — driver pickup par pahunch gaya

// router.get('/fare-details', checkDriver, rideController.getFareDetails);

// router.post('/complete',checkDriver,rideController.completeRide)

// router.get('/ride-history', checkDriver, rideController.getRideHistory);
// router.get('/ride-history/:rideId', checkDriver, rideController.getRideHistoryDetail);

// module.exports = router;



const router = require('express').Router();
const fileUpload = require('express-fileupload');

const { checkDriver } = require('../../controllers/driver/authController');
const rideController = require('../../controllers/driver/rideController');
const collectPaymentController = require('../../controllers/driver/collectPaymentController'); // ✅ NEW

// Rides
router.get('/rides', checkDriver, rideController.getRides);

// router.get('/fare-details', checkDriver, rideController.getFareDetails);

router.post('/verify_ride_otp', fileUpload(), rideController.verifyRideOTP);

router.post('/response', fileUpload(), rideController.driverResponse);

router.post('/start-journey',checkDriver, rideController.startJourney);
router.post('/arrived', fileUpload(), checkDriver, rideController.arrivedAtPickup); // ✅ NEW — driver pickup par pahunch gaya
router.get('/collect-payment/:rideId', checkDriver, collectPaymentController.getCollectPaymentDetails); // ✅ NEW — Collect Payment box
router.post('/collect-payment', fileUpload(), checkDriver, collectPaymentController.requestPayment); // ✅ NEW — Collect Payment button → user ko notification

router.get('/fare-details', checkDriver, rideController.getFareDetails);

router.post('/complete',checkDriver,rideController.completeRide)

router.get('/ride-history', checkDriver, rideController.getRideHistory);
router.get('/ride-history/:rideId', checkDriver, rideController.getRideHistoryDetail);

module.exports = router;
