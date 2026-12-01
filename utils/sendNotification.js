// // // const admin = require('firebase-admin');


// // const Notification = require('../models/notificationModel');
// // const admin = require('./firebase');

// // // Initialize the Firebase Admin SDK
// // // const serviceAccount = require('./dynasty-ud-firebase-adminsdk-fx1y8-13482b8643.json');
// // // admin.initializeApp({ credential: admin.credential.cert(serviceAccount) });

// // // At top of sendNotification.js – replace existing init

// // if (!admin.apps.length) {
// //     try {
// //         // const serviceAccount = require('./primeride-df400-firebase-adminsdk-fbsvc-483e5c7f80.json');

// //         const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON);

// //         admin.initializeApp({
// //             credential: admin.credential.cert(serviceAccount)
// //         });

// //         console.log('╔═══════════════════════════════════════════════╗');
// //         console.log('║     FIREBASE ADMIN SDK INITIALIZED OK        ║');
// //         console.log('║ Project ID:', serviceAccount.project_id, '               ║');
// //         console.log('╚═══════════════════════════════════════════════╝');
// //     } catch (err) {
// //         console.error('╔═══════════════════════════════════════════════╗');
// //         console.error('║   FIREBASE INIT FAILED – KEY PROBLEM          ║');
// //         console.error('║ Error:', err.message);
// //         console.error('╚═══════════════════════════════════════════════╝');
// //     }
// // }

// // // const sendNotification = async (registrationToken, data) => {
// // //     const message = {
// // //         notification: { title: data.title, body: data.body },
// // //         token: registrationToken,
// // //     };

// // //     try {
// // //         await Notification.create(data);

// // //         const response = await admin.messaging().send(message);
// // //         console.log('Successfully sent notification:', response);

// // //         return response;
// // //     } catch (error) {
// // //         console.log('Error sending notification:', error);
// // //     }
// // // };
// // const sendNotification = async (registrationToken, data) => {
// //     if (!registrationToken) {
// //         throw new Error('No registration token provided');
// //     }

// //     const { title, body, ...restData } = data;

// //     const message = {
// //         notification: {
// //             title: title || 'Dynasty Notification',
// //             body: body || 'You have an update'
// //         },
// //         data: {
// //             data: JSON.stringify({
// //                 ...restData,
// //                 type: data.type || 'general',
// //                 timestamp: data.timestamp || new Date().toISOString()
// //             })
// //         },
// //         token: registrationToken,
// //     };

// //     try {
// //         await Notification.create(data);

// //         const response = await admin.messaging().send(message);
// //         console.log('Successfully sent notification → Message ID:', response);
// //         return response;
// //     } catch (error) {
// //         console.error('FCM send failed:', error.code || error.message);
// //         console.error('Full FCM error:', error);
// //         throw error;
// //     }
// // };

// // const sendOnlyNotification = async (registrationToken, data) => {
// //     const message = {
// //         notification: { title: data.title, body: data.body },
// //         token: registrationToken,
// //     };

// //     try {
// //         const response = await admin.messaging().send(message);
// //         console.log('Successfully sent notification:', response);

// //         return response;
// //     } catch (error) {
// //         console.log('Error sending notification:', error);
// //     }
// // };

// // // const sendRideNotification = async (registrationToken, data) => {
// // //     const { title, body, ...restData } = data;
// // //     console.log(
// // //         '================================================================'
// // //     );
// // //     console.log(JSON.stringify(restData));
// // //     console.log(
// // //         '================================================================'
// // //     );

// // //     const message = {
// // //         notification: { title: title, body: body },
// // //         // data: restData,
// // //         data: {
// // //             data: JSON.stringify(restData),
// // //         },
// // //         token: registrationToken,
// // //     };

// // //     try {
// // //         // await Notification.create(data);

// // //         const response = await admin.messaging().send(message);
// // //         console.log('Successfully sent notification:', response);

// // //         return response;
// // //     } catch (error) {
// // //         console.log('Error sending notification:', error);
// // //     }
// // // };

// // // const sendRideNotification = async (registrationToken, data) => {
// // //     if (!registrationToken) {
// // //         console.warn('No FCM token → skipping ride notification');
// // //         return;
// // //     }

// // //     const { title, body, ...restData } = data;

// // //     console.log('Sending ride notification to token:', registrationToken.substring(0, 20) + '...');

// // //     const message = {
// // //         notification: { title, body },
// // //         data: {
// // //             data: JSON.stringify(restData),
// // //         },
// // //         token: registrationToken,
// // //     };

// // //     try {
// // //         const response = await admin.messaging().send(message);
// // //         console.log('Ride notification SUCCESS → messageId:', response);
// // //         // await Notification.create(data); // uncomment when stable
// // //         return response;
// // //     } catch (error) {
// // //         console.error('Ride FCM failed:');
// // //         console.error('→ Code:', error.code);
// // //         console.error('→ Message:', error.message);
// // //         if (error.errorInfo) console.error('→ ErrorInfo:', error.errorInfo);
// // //         throw error;
// // //     }
// // // };

// // const sendRideNotification = async (registrationToken, data) => {
// //     if (!registrationToken) {
// //         console.warn('No FCM token → skipping ride notification');
// //         return;
// //     }

// //     const { title, body, ...restData } = data;

// //     const message = {
// //         notification: { title, body },
// //         data: { data: JSON.stringify(restData) },
// //         token: registrationToken,
// //     };

// //     try {
// //         const response = await admin.messaging().send(message);
// //         console.log('Ride notification SUCCESS → messageId:', response);

// //         // ✅ पूरा data नहीं — सिर्फ जरूरी fields save करो
// //         const notifData = {
// //             title: title || 'Ride Notification',
// //             body: body || '',
// //         };

// //         // ✅ सिर्फ valid ObjectId fields add करो
// //         if (data.user) notifData.user = data.user;
// //         if (data.driver) notifData.driver = data.driver;

// //         if (notifData.user || notifData.driver) {
// //             await Notification.create(notifData);
// //             console.log('✅ OnlyNotification saved | user:', notifData.user, '| driver:', notifData.driver);
// //         }

// //         // await Notification.create(notifData);
// //         // console.log('✅ Notification saved | user:', notifData.user, '| driver:', notifData.driver);

// //         return response;
// //     } catch (error) {
// //         console.error('Ride FCM failed:', error.code, error.message);
// //         throw error;
// //     }
// // };

// // module.exports = {
// //     sendNotification,
// //     sendOnlyNotification,
// //     sendRideNotification,
// // };



// const admin = require('firebase-admin');
// const fs = require('fs');
// const path = require('path');

// const Notification = require('../models/notificationModel');

// // ================= FIREBASE INIT =================
// // Service account JSON utils folder se padho (naam kuch bhi ho)
// function loadServiceAccount() {
//     // 1) Agar env me JSON diya ho to wahi (production ke liye)
//     if (process.env.FIREBASE_SERVICE_ACCOUNT_JSON) {
//         return JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON);
//     }

//     // 2) Warna utils folder ki service account file
//     const files = fs.readdirSync(__dirname).filter(f => f.toLowerCase().endsWith('.json'));
//     for (const file of files) {
//         try {
//             const json = JSON.parse(fs.readFileSync(path.join(__dirname, file), 'utf8'));
//             if (json.type === 'service_account' && json.private_key && json.client_email) {
//                 console.log(`🔑 Firebase key file mili: utils/${file}`);
//                 return json;
//             }
//         } catch (e) {
//             /* ye JSON service account nahi, aage badho */
//         }
//     }

//     throw new Error('Firebase service account JSON utils folder me nahi mili.');
// }

// if (!admin.apps.length) {
//     try {
//         const serviceAccount = loadServiceAccount();

//         admin.initializeApp({
//             credential: admin.credential.cert(serviceAccount),
//         });

//         console.log('╔═══════════════════════════════════════════════╗');
//         console.log('║     FIREBASE ADMIN SDK INITIALIZED OK        ║');
//         console.log('║ Project ID:', serviceAccount.project_id, '               ║');
//         console.log('╚═══════════════════════════════════════════════╝');
//     } catch (err) {
//         console.error('╔═══════════════════════════════════════════════╗');
//         console.error('║   FIREBASE INIT FAILED – KEY PROBLEM          ║');
//         console.error('║ Error:', err.message);
//         console.error('╚═══════════════════════════════════════════════╝');
//     }
// }

// // ================= SEND NOTIFICATION =================
// const sendNotification = async (registrationToken, data) => {
//     if (!registrationToken) {
//         throw new Error('No registration token provided');
//     }

//     const { title, body, ...restData } = data;

//     const message = {
//         notification: {
//             title: title || 'Dynasty Notification',
//             body: body || 'You have an update',
//         },
//         data: {
//             data: JSON.stringify({
//                 ...restData,
//                 type: data.type || 'general',
//                 timestamp: data.timestamp || new Date().toISOString(),
//             }),
//         },
//         token: registrationToken,
//     };

//     try {
//         await Notification.create(data);

//         const response = await admin.messaging().send(message);
//         console.log('Successfully sent notification → Message ID:', response);
//         return response;
//     } catch (error) {
//         console.error('FCM send failed:', error.code || error.message);
//         console.error('Full FCM error:', error);
//         throw error;
//     }
// };

// const sendOnlyNotification = async (registrationToken, data) => {
//     const message = {
//         notification: { title: data.title, body: data.body },
//         token: registrationToken,
//     };

//     try {
//         const response = await admin.messaging().send(message);
//         console.log('Successfully sent notification:', response);

//         return response;
//     } catch (error) {
//         console.log('Error sending notification:', error);
//     }
// };

// const sendRideNotification = async (registrationToken, data) => {
//     if (!registrationToken) {
//         console.warn('No FCM token → skipping ride notification');
//         return;
//     }

//     const { title, body, ...restData } = data;

//     const message = {
//         notification: { title, body },
//         data: { data: JSON.stringify(restData) },
//         token: registrationToken,
//     };

//     try {
//         const response = await admin.messaging().send(message);
//         console.log('Ride notification SUCCESS → messageId:', response);

//         // Sirf zaroori fields save karo
//         const notifData = {
//             title: title || 'Ride Notification',
//             body: body || '',
//         };

//         // Sirf valid ObjectId fields add karo
//         if (data.user) notifData.user = data.user;
//         if (data.driver) notifData.driver = data.driver;

//         if (notifData.user || notifData.driver) {
//             await Notification.create(notifData);
//             console.log('✅ OnlyNotification saved | user:', notifData.user, '| driver:', notifData.driver);
//         }

//         return response;
//     } catch (error) {
//         console.error('Ride FCM failed:', error.code, error.message);
//         throw error;
//     }
// };

// module.exports = {
//     sendNotification,
//     sendOnlyNotification,
//     sendRideNotification,
// };

// // const admin = require('firebase-admin');


// const Notification = require('../models/notificationModel');
// const admin = require('./firebase');

// // Initialize the Firebase Admin SDK
// // const serviceAccount = require('./dynasty-ud-firebase-adminsdk-fx1y8-13482b8643.json');
// // admin.initializeApp({ credential: admin.credential.cert(serviceAccount) });

// // At top of sendNotification.js – replace existing init

// if (!admin.apps.length) {
//     try {
//         // const serviceAccount = require('./primeride-df400-firebase-adminsdk-fbsvc-483e5c7f80.json');

//         const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON);

//         admin.initializeApp({
//             credential: admin.credential.cert(serviceAccount)
//         });

//         console.log('╔═══════════════════════════════════════════════╗');
//         console.log('║     FIREBASE ADMIN SDK INITIALIZED OK        ║');
//         console.log('║ Project ID:', serviceAccount.project_id, '               ║');
//         console.log('╚═══════════════════════════════════════════════╝');
//     } catch (err) {
//         console.error('╔═══════════════════════════════════════════════╗');
//         console.error('║   FIREBASE INIT FAILED – KEY PROBLEM          ║');
//         console.error('║ Error:', err.message);
//         console.error('╚═══════════════════════════════════════════════╝');
//     }
// }

// // const sendNotification = async (registrationToken, data) => {
// //     const message = {
// //         notification: { title: data.title, body: data.body },
// //         token: registrationToken,
// //     };

// //     try {
// //         await Notification.create(data);

// //         const response = await admin.messaging().send(message);
// //         console.log('Successfully sent notification:', response);

// //         return response;
// //     } catch (error) {
// //         console.log('Error sending notification:', error);
// //     }
// // };
// const sendNotification = async (registrationToken, data) => {
//     if (!registrationToken) {
//         throw new Error('No registration token provided');
//     }

//     const { title, body, ...restData } = data;

//     const message = {
//         notification: {
//             title: title || 'Dynasty Notification',
//             body: body || 'You have an update'
//         },
//         data: {
//             data: JSON.stringify({
//                 ...restData,
//                 type: data.type || 'general',
//                 timestamp: data.timestamp || new Date().toISOString()
//             })
//         },
//         token: registrationToken,
//     };

//     try {
//         await Notification.create(data);

//         const response = await admin.messaging().send(message);
//         console.log('Successfully sent notification → Message ID:', response);
//         return response;
//     } catch (error) {
//         console.error('FCM send failed:', error.code || error.message);
//         console.error('Full FCM error:', error);
//         throw error;
//     }
// };

// const sendOnlyNotification = async (registrationToken, data) => {
//     const message = {
//         notification: { title: data.title, body: data.body },
//         token: registrationToken,
//     };

//     try {
//         const response = await admin.messaging().send(message);
//         console.log('Successfully sent notification:', response);

//         return response;
//     } catch (error) {
//         console.log('Error sending notification:', error);
//     }
// };

// // const sendRideNotification = async (registrationToken, data) => {
// //     const { title, body, ...restData } = data;
// //     console.log(
// //         '================================================================'
// //     );
// //     console.log(JSON.stringify(restData));
// //     console.log(
// //         '================================================================'
// //     );

// //     const message = {
// //         notification: { title: title, body: body },
// //         // data: restData,
// //         data: {
// //             data: JSON.stringify(restData),
// //         },
// //         token: registrationToken,
// //     };

// //     try {
// //         // await Notification.create(data);

// //         const response = await admin.messaging().send(message);
// //         console.log('Successfully sent notification:', response);

// //         return response;
// //     } catch (error) {
// //         console.log('Error sending notification:', error);
// //     }
// // };

// // const sendRideNotification = async (registrationToken, data) => {
// //     if (!registrationToken) {
// //         console.warn('No FCM token → skipping ride notification');
// //         return;
// //     }

// //     const { title, body, ...restData } = data;

// //     console.log('Sending ride notification to token:', registrationToken.substring(0, 20) + '...');

// //     const message = {
// //         notification: { title, body },
// //         data: {
// //             data: JSON.stringify(restData),
// //         },
// //         token: registrationToken,
// //     };

// //     try {
// //         const response = await admin.messaging().send(message);
// //         console.log('Ride notification SUCCESS → messageId:', response);
// //         // await Notification.create(data); // uncomment when stable
// //         return response;
// //     } catch (error) {
// //         console.error('Ride FCM failed:');
// //         console.error('→ Code:', error.code);
// //         console.error('→ Message:', error.message);
// //         if (error.errorInfo) console.error('→ ErrorInfo:', error.errorInfo);
// //         throw error;
// //     }
// // };

// const sendRideNotification = async (registrationToken, data) => {
//     if (!registrationToken) {
//         console.warn('No FCM token → skipping ride notification');
//         return;
//     }

//     const { title, body, ...restData } = data;

//     const message = {
//         notification: { title, body },
//         data: { data: JSON.stringify(restData) },
//         token: registrationToken,
//     };

//     try {
//         const response = await admin.messaging().send(message);
//         console.log('Ride notification SUCCESS → messageId:', response);

//         // ✅ पूरा data नहीं — सिर्फ जरूरी fields save करो
//         const notifData = {
//             title: title || 'Ride Notification',
//             body: body || '',
//         };

//         // ✅ सिर्फ valid ObjectId fields add करो
//         if (data.user) notifData.user = data.user;
//         if (data.driver) notifData.driver = data.driver;

//         if (notifData.user || notifData.driver) {
//             await Notification.create(notifData);
//             console.log('✅ OnlyNotification saved | user:', notifData.user, '| driver:', notifData.driver);
//         }

//         // await Notification.create(notifData);
//         // console.log('✅ Notification saved | user:', notifData.user, '| driver:', notifData.driver);

//         return response;
//     } catch (error) {
//         console.error('Ride FCM failed:', error.code, error.message);
//         throw error;
//     }
// };

// module.exports = {
//     sendNotification,
//     sendOnlyNotification,
//     sendRideNotification,
// };

// // const admin = require('firebase-admin');


// const Notification = require('../models/notificationModel');
// const admin = require('./firebase');

// // Initialize the Firebase Admin SDK
// // const serviceAccount = require('./dynasty-ud-firebase-adminsdk-fx1y8-13482b8643.json');
// // admin.initializeApp({ credential: admin.credential.cert(serviceAccount) });

// // At top of sendNotification.js – replace existing init

// if (!admin.apps.length) {
//     try {
//         // const serviceAccount = require('./primeride-df400-firebase-adminsdk-fbsvc-483e5c7f80.json');

//         const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON);

//         admin.initializeApp({
//             credential: admin.credential.cert(serviceAccount)
//         });

//         console.log('╔═══════════════════════════════════════════════╗');
//         console.log('║     FIREBASE ADMIN SDK INITIALIZED OK        ║');
//         console.log('║ Project ID:', serviceAccount.project_id, '               ║');
//         console.log('╚═══════════════════════════════════════════════╝');
//     } catch (err) {
//         console.error('╔═══════════════════════════════════════════════╗');
//         console.error('║   FIREBASE INIT FAILED – KEY PROBLEM          ║');
//         console.error('║ Error:', err.message);
//         console.error('╚═══════════════════════════════════════════════╝');
//     }
// }

// // const sendNotification = async (registrationToken, data) => {
// //     const message = {
// //         notification: { title: data.title, body: data.body },
// //         token: registrationToken,
// //     };

// //     try {
// //         await Notification.create(data);

// //         const response = await admin.messaging().send(message);
// //         console.log('Successfully sent notification:', response);

// //         return response;
// //     } catch (error) {
// //         console.log('Error sending notification:', error);
// //     }
// // };
// const sendNotification = async (registrationToken, data) => {
//     if (!registrationToken) {
//         throw new Error('No registration token provided');
//     }

//     const { title, body, ...restData } = data;

//     const message = {
//         notification: {
//             title: title || 'Dynasty Notification',
//             body: body || 'You have an update'
//         },
//         data: {
//             data: JSON.stringify({
//                 ...restData,
//                 type: data.type || 'general',
//                 timestamp: data.timestamp || new Date().toISOString()
//             })
//         },
//         token: registrationToken,
//     };

//     try {
//         await Notification.create(data);

//         const response = await admin.messaging().send(message);
//         console.log('Successfully sent notification → Message ID:', response);
//         return response;
//     } catch (error) {
//         console.error('FCM send failed:', error.code || error.message);
//         console.error('Full FCM error:', error);
//         throw error;
//     }
// };

// const sendOnlyNotification = async (registrationToken, data) => {
//     const message = {
//         notification: { title: data.title, body: data.body },
//         token: registrationToken,
//     };

//     try {
//         const response = await admin.messaging().send(message);
//         console.log('Successfully sent notification:', response);

//         return response;
//     } catch (error) {
//         console.log('Error sending notification:', error);
//     }
// };

// // const sendRideNotification = async (registrationToken, data) => {
// //     const { title, body, ...restData } = data;
// //     console.log(
// //         '================================================================'
// //     );
// //     console.log(JSON.stringify(restData));
// //     console.log(
// //         '================================================================'
// //     );

// //     const message = {
// //         notification: { title: title, body: body },
// //         // data: restData,
// //         data: {
// //             data: JSON.stringify(restData),
// //         },
// //         token: registrationToken,
// //     };

// //     try {
// //         // await Notification.create(data);

// //         const response = await admin.messaging().send(message);
// //         console.log('Successfully sent notification:', response);

// //         return response;
// //     } catch (error) {
// //         console.log('Error sending notification:', error);
// //     }
// // };

// // const sendRideNotification = async (registrationToken, data) => {
// //     if (!registrationToken) {
// //         console.warn('No FCM token → skipping ride notification');
// //         return;
// //     }

// //     const { title, body, ...restData } = data;

// //     console.log('Sending ride notification to token:', registrationToken.substring(0, 20) + '...');

// //     const message = {
// //         notification: { title, body },
// //         data: {
// //             data: JSON.stringify(restData),
// //         },
// //         token: registrationToken,
// //     };

// //     try {
// //         const response = await admin.messaging().send(message);
// //         console.log('Ride notification SUCCESS → messageId:', response);
// //         // await Notification.create(data); // uncomment when stable
// //         return response;
// //     } catch (error) {
// //         console.error('Ride FCM failed:');
// //         console.error('→ Code:', error.code);
// //         console.error('→ Message:', error.message);
// //         if (error.errorInfo) console.error('→ ErrorInfo:', error.errorInfo);
// //         throw error;
// //     }
// // };

// const sendRideNotification = async (registrationToken, data) => {
//     if (!registrationToken) {
//         console.warn('No FCM token → skipping ride notification');
//         return;
//     }

//     const { title, body, ...restData } = data;

//     const message = {
//         notification: { title, body },
//         data: { data: JSON.stringify(restData) },
//         token: registrationToken,
//     };

//     try {
//         const response = await admin.messaging().send(message);
//         console.log('Ride notification SUCCESS → messageId:', response);

//         // ✅ पूरा data नहीं — सिर्फ जरूरी fields save करो
//         const notifData = {
//             title: title || 'Ride Notification',
//             body: body || '',
//         };

//         // ✅ सिर्फ valid ObjectId fields add करो
//         if (data.user) notifData.user = data.user;
//         if (data.driver) notifData.driver = data.driver;

//         if (notifData.user || notifData.driver) {
//             await Notification.create(notifData);
//             console.log('✅ OnlyNotification saved | user:', notifData.user, '| driver:', notifData.driver);
//         }

//         // await Notification.create(notifData);
//         // console.log('✅ Notification saved | user:', notifData.user, '| driver:', notifData.driver);

//         return response;
//     } catch (error) {
//         console.error('Ride FCM failed:', error.code, error.message);
//         throw error;
//     }
// };

// module.exports = {
//     sendNotification,
//     sendOnlyNotification,
//     sendRideNotification,
// };



const admin = require('firebase-admin');
const fs = require('fs');
const path = require('path');

const Notification = require('../models/notificationModel');

// ================= FIREBASE INIT =================
// Service account JSON utils folder se padho (naam kuch bhi ho)
function loadServiceAccount() {
    // 1) Agar env me JSON diya ho to wahi (production ke liye)
    if (process.env.FIREBASE_SERVICE_ACCOUNT_JSON) {
        return JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON);
    }

    // 2) Warna utils folder ki service account file
    const files = fs.readdirSync(__dirname).filter(f => f.toLowerCase().endsWith('.json'));
    for (const file of files) {
        try {
            const json = JSON.parse(fs.readFileSync(path.join(__dirname, file), 'utf8'));
            if (json.type === 'service_account' && json.private_key && json.client_email) {
                console.log(`🔑 Firebase key file mili: utils/${file}`);
                return json;
            }
        } catch (e) {
            /* ye JSON service account nahi, aage badho */
        }
    }

    throw new Error('Firebase service account JSON utils folder me nahi mili.');
}

if (!admin.apps.length) {
    try {
        const serviceAccount = loadServiceAccount();

        admin.initializeApp({
            credential: admin.credential.cert(serviceAccount),
        });

        console.log('╔═══════════════════════════════════════════════╗');
        console.log('║     FIREBASE ADMIN SDK INITIALIZED OK        ║');
        console.log('║ Project ID:', serviceAccount.project_id, '               ║');
        console.log('╚═══════════════════════════════════════════════╝');
    } catch (err) {
        console.error('╔═══════════════════════════════════════════════╗');
        console.error('║   FIREBASE INIT FAILED – KEY PROBLEM          ║');
        console.error('║ Error:', err.message);
        console.error('╚═══════════════════════════════════════════════╝');
    }
}

// ================= SEND NOTIFICATION =================
const sendNotification = async (registrationToken, data) => {
    if (!registrationToken) {
        throw new Error('No registration token provided');
    }

    const { title, body, ...restData } = data;

    const message = {
        notification: {
            title: title || 'Dynasty Notification',
            body: body || 'You have an update',
        },
        data: {
            data: JSON.stringify({
                ...restData,
                type: data.type || 'general',
                timestamp: data.timestamp || new Date().toISOString(),
            }),
        },
        token: registrationToken,
    };

    try {
        await Notification.create(data);

        const response = await admin.messaging().send(message);
        console.log('Successfully sent notification → Message ID:', response);
        return response;
    } catch (error) {
        console.error('FCM send failed:', error.code || error.message);
        console.error('Full FCM error:', error);
        throw error;
    }
};

const sendOnlyNotification = async (registrationToken, data) => {
    const message = {
        notification: { title: data.title, body: data.body },
        token: registrationToken,
    };

    try {
        const response = await admin.messaging().send(message);
        console.log('Successfully sent notification:', response);

        return response;
    } catch (error) {
        console.log('Error sending notification:', error);
    }
};

const sendRideNotification = async (registrationToken, data) => {
    if (!registrationToken) {
        console.warn('No FCM token → skipping ride notification');
        return;
    }

    const { title, body, ...restData } = data;

    const message = {
        notification: { title, body },
        data: { data: JSON.stringify(restData) },
        token: registrationToken,
    };

    // ✅ NEW — exact FCM message ka log (frontend ko dikhane ke liye ki kya kya ja raha hai)
    if (process.env.NOTIFY_DEBUG !== 'false') {
        const dataString = message.data.data;
        console.log('\n📨 ───── FCM MESSAGE (exact jo driver app ko ja raha hai) ─────');
        console.log('   notification.title :', title);
        console.log('   notification.body  :', body);
        console.log('   data keys          : data   (← ek JSON string hai, app ko JSON.parse / jsonDecode karna padega)');
        console.log('   ── data.data ke andar (parse karne ke baad) ──');
        console.log('   driverId           :', restData.driverId);
        console.log('   userId             :', restData.userId);
        console.log('   rideId             :', restData.rideId);
        console.log('   distance           :', restData.distance, '  (driver → pickup)');
        console.log('   time               :', restData.time, '  (driver → pickup)');
        console.log('   trip               :', restData.trip, '  (total trip km)');
        console.log('   useFor             :', restData.useFor);
        console.log('   top-level keys     :', Object.keys(restData).join(', '));
        if (restData.request) {
            console.log('   request.pickup     :', JSON.stringify({ address: restData.request.pickup?.address, distance: restData.request.pickup?.distance, time: restData.request.pickup?.time }));
            console.log('   request.trip       :', JSON.stringify({ distanceText: restData.request.trip?.distanceText, durationText: restData.request.trip?.durationText, tripType: restData.request.trip?.tripType }));
            console.log('   request.earnings   :', JSON.stringify(restData.request.estimatedEarnings));
        }
        console.log('   data size          :', Buffer.byteLength(dataString), 'bytes');
        if (process.env.NOTIFY_LOG_FULL === 'true') {
            console.log('   FULL data.data     :', JSON.stringify(restData, null, 2));
        }
        console.log('📨 ─────────────────────────────────────────────────────────────\n');
    }

    try {
        const response = await admin.messaging().send(message);
        console.log('Ride notification SUCCESS → messageId:', response);

        // Sirf zaroori fields save karo
        const notifData = {
            title: title || 'Ride Notification',
            body: body || '',
        };

        // Sirf valid ObjectId fields add karo
        if (data.user) notifData.user = data.user;
        if (data.driver) notifData.driver = data.driver;

        // ✅ NEW — new ride request: FCM me jo payload gaya wahi DB notification me bhi save hoga
        // (driver ki notification list me wahi format dikhega). `user` set nahi karte, warna
        // ye driver notification rider ke Inbox me chali jayegi.
        if (restData.request && restData.rideId) {
            notifData.type = 'new_ride_request';
            notifData.ride = restData.rideId;
            notifData.meta = restData;          // driverId, userId, ride, rideId, distance, time, driver, useFor, request
        }

        if (notifData.user || notifData.driver) {
            await Notification.create(notifData);
            console.log('✅ OnlyNotification saved | user:', notifData.user, '| driver:', notifData.driver);
        }

        return response;
    } catch (error) {
        console.error('Ride FCM failed:', error.code, error.message);
        throw error;
    }
};

module.exports = {
    sendNotification,
    sendOnlyNotification,
    sendRideNotification,
};