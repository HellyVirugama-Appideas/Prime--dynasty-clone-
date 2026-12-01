const multilingual = require('../../utils/multilingual');
const multilingualUser = require('../../utils/multilingualUser');
const deleteFile = require('../../utils/deleteFile');

const Driver = require('../../models/driverModel');
const Car = require('../../models/carModel');
const Country = require('../../models/countryModel');
const City = require('../../models/cityModel');
const { decryptSSN, formatSSN, maskSSN } = require('../../utils/ssn');

exports.getProfile = async (req, res, next) => {
    try {
        // Fresh data, SSN ke hidden fields ke saath, aur type populate
        const doc = await Driver.findById(req.driver.id)
            .select('+ssnEncrypted')
            .populate('city country type');

        if (!doc) return next(createError.NotFound('Driver not found.'));

        // multilingualUser se pehle raw values nikal lo
        const phone = doc.phone;
        const country_code = doc.country_code;

        // SSN: full (agar encrypted copy he), warna masked (purane drivers)
        const fullSSN = decryptSSN(doc.ssnEncrypted);
        const ssn = fullSSN ? formatSSN(fullSSN) : maskSSN(doc.ssnLast4);

        // Vehicle type ka naam (language ke hisaab se) aur id
        const typeId = doc.type ? String(doc.type._id) : null;
        const typeName = doc.type ? multilingual(doc.type, req).name || null : null;

        const driver = multilingualUser(doc, req);

        // multilingualUser ne drop kar diye hon to wapas daal do
        driver.phone = driver.phone || phone;
        driver.country_code = driver.country_code || country_code;

        // ✅ SSN: full value (purane drivers me masked)
        driver.ssn = ssn;
        driver.ssnIsFull = !!fullSSN;

        // ✅ Vehicle type: id ki jagah naam
        driver.type = typeName;
        driver.typeId = typeId;

        if (driver.location?.coordinates?.length) {
            driver.latitude = driver.location.coordinates[1];
            driver.longitude = driver.location.coordinates[0];
        }

        // Hide fields
        driver.blocked = undefined;
        driver.location = undefined;
        driver.ssnHash = undefined;
        driver.ssnEncrypted = undefined;
        driver.ssnLast4 = undefined;
        driver.__v = undefined;

        res.json({ code: '1', message: req.t('success'), driver });
    } catch (error) {
        next(error);
    }
};

exports.editProfile = async (req, res, next) => {
    try {
        // 1. Remove disallowed properties
        const disallowedProperties = [
            'country_code',
            'phone',
            'googleId',
            'facebookId',
            'appleId',
            'profile',
            'licence',
            'pan',
            'rc',
        ];
        disallowedProperties.forEach(prop => delete req.body[prop]);

        // 2. Handle profile image upload
        if (req.file) {
            // Delete old profile image
            if (req.driver.profile) {
                deleteFile(`public${req.driver.profile}`);
            }
            req.body.profile = `/uploads/${req.file.filename}`;
        }

        // 3. Update driver
        let driver = await Driver.findByIdAndUpdate(
            req.driver.id,
            req.body,
            { new: true, runValidators: true }
        ).populate('city country');

        if (!driver) {
            if (req.file) deleteFile(req.file.path);
            return next(createError.NotFound('Driver not found'));
        }

        // 4. Format response
        driver = multilingualUser(driver, req);

        if (driver.location?.coordinates) {
            driver.latitude = driver.location.coordinates[1];
            driver.longitude = driver.location.coordinates[0];
        }

        // Hide sensitive fields
        driver.location = undefined;
        driver.password = undefined;
        driver.__v = undefined;

        res.json({ code: '1', message: req.t('success'), driver });

    } catch (error) {
        if (req.file) deleteFile(req.file.path);
        next(error);
    }
};

// exports.deleteProfile = async (req, res, next) => {
//     try {
//         const driver = await Driver.findById(req.driver.id);
//         if (!driver) return next(createError.Unauthorized('Driver not found!'));

//         const suffix = uniqueSuffix();

//         await Driver.findByIdAndUpdate(req.driver.id, {
//             isDeleted: true,
//             email: driver.email + suffix,
//             phone: driver.phone + suffix,
//             fcmToken: null,
//         });

//         // ✅ findOne → updateMany — सभी cars delete होंगी
//         const carResult = await Car.updateMany(
//             { driver: req.driver.id, isDeleted: false },
//             { isDeleted: true }
//         );

//         console.log(`✅ Driver ${req.driver.id} deleted | Cars deleted: ${carResult.modifiedCount}`);

//         res.json({ code: '1', message: req.t('deleted') });
//     } catch (error) {
//         next(error);
//     }
// };

exports.deleteProfile = async (req, res, next) => {
    try {
        const driver = await Driver.findById(req.driver.id);
        if (!driver) return next(createError.Unauthorized('Driver not found!'));

        // 1. Hard delete all cars of this driver
        const carResult = await Car.deleteMany({ driver: req.driver.id });

        // 2. (Optional) Delete uploaded files
        // const files = [driver.profile, driver.licence, driver.pan, driver.rc]
        //     .filter(Boolean)
        //     .map(path => `public${path}`);
        // files.forEach(file => deleteFile(file));

        // 3. Hard delete the driver
        await Driver.findByIdAndDelete(req.driver.id);

        console.log(`✅ Driver ${req.driver.id} hard deleted | Cars deleted: ${carResult.deletedCount}`);

        res.json({ code: '1', message: req.t('deleted') });
    } catch (error) {
        next(error);
    }
};

exports.getSelectCountryCity = async (req, res, next) => {
    try {
        await req.driver.populate('city country');
        const driver = multilingualUser(req.driver, req);

        res.json({
            code: '1',
            message: req.t('success'),
            data: { city: driver.city, country: driver.country },
        });
    } catch (error) {
        next(error);
    }
};

exports.postSelectCountryCity = async (req, res, next) => {
    try {
        // get city and country by id
        const { city_id, country_id } = req.body;
        const [city, country] = await Promise.all([
            City.findOne({ city_id }),
            Country.findOne({ country_id }),
        ]);
        if (!city) return next(createError.BadRequest('Invalid city_id'));
        if (!country) return next(createError.BadRequest('Invalid country_id'));

        // update driver
        let driver = req.driver;
        driver.city = city.id;
        driver.country = country.id;
        await driver.save();

        res.json({
            code: '1',
            message: req.t('success'),
            data: {
                city: multilingual(city, req).name,
                country: multilingual(country, req).name,
            },
        });
    } catch (error) {
        next(error);
    }
};

const uniqueSuffix = () => {
    const random = Math.random().toString(36).substr(2, 3);
    return `_deleted_${random}`;
};
