// const router = require('express').Router();
// const fileUpload = require('express-fileupload');

// const { checkUser } = require('../../controllers/user/authController');
// const homeController = require('../../controllers/user/homeController');

// // country_city
// router
//     .route('/select_country_city')
//     .get(checkUser, homeController.getSelectCountryCity)
//     .post(fileUpload(), checkUser, homeController.postSelectCountryCity);

// // banner
// router.get('/banner', homeController.getBanners);

// // notifications
// router.get('/notification', checkUser, homeController.getNotifications);

// module.exports = router;


const router = require('express').Router();
const fileUpload = require('express-fileupload');

const { checkUser } = require('../../controllers/user/authController');
const homeController = require('../../controllers/user/homeController');
const recentDestinationsController = require('../../controllers/user/recentDestinationsController'); // ✅ NEW

// country_city
router
    .route('/select_country_city')
    .get(checkUser, homeController.getSelectCountryCity)
    .post(fileUpload(), checkUser, homeController.postSelectCountryCity);

// banner
router.get('/banner', homeController.getBanners);

// notifications
router.get('/notification', checkUser, homeController.getNotifications);

// ✅ NEW — home page: recently completed trips ke destination addresses
router.get('/recent-destinations', checkUser, recentDestinationsController.getRecentDestinations);

module.exports = router;