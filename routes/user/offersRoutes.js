// routes/user/offersRoutes.js  ✅ NEW
const router = require('express').Router();
const { checkUser } = require('../../controllers/user/authController');
const offersController = require('../../controllers/user/offersController');

router.get('/offers', checkUser, offersController.getOffersList);
router.get('/offers/applicable', checkUser, offersController.getApplicableOffers); // /:id se pehle
router.get('/offers/:id', checkUser, offersController.getOfferDetail);

module.exports = router;