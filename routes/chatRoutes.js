const express = require('express');
const multer = require('multer');
const router = express.Router();
const { getChatHistory, sendMessage, uploadChatMedia, markAsRead, deleteMessage, editMessage, clearChat } = require('../controllers/chatController');
const { checkUser } = require('../controllers/user/authController');
const { checkDriver } = require('../controllers/driver/authController');

// ✅ NEW — camera / gallery image & audio upload (memory me aata hai, utils/chatMedia.js disk par save karta hai)
const chatUpload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 15 * 1024 * 1024 }, // audio max 15MB (image 10MB check chatMedia me)
});

// multer errors (file too large etc.) ko clean JSON me return karo
const handleUpload = (req, res, next) => {
    chatUpload.single('file')(req, res, err => {
        if (err) return res.status(400).json({ success: false, message: err.message });
        next();
    });
};

router.post('/user/message', checkUser, handleUpload, sendMessage);   // text ya multipart (image/audio)
router.post('/user/upload', checkUser, handleUpload, uploadChatMedia); // sirf upload → URL
router.post('/user/read',checkUser, markAsRead);
router.delete('/user/message/:messageId',checkUser, deleteMessage);
router.patch('/user/message/:messageId',checkUser, editMessage);

router.get('/user/history',checkUser, getChatHistory);

router.post("/user/clear",checkUser,clearChat)

////////////////////////////////driver

router.post('/driver/message',checkDriver, handleUpload, sendMessage);
router.post('/driver/upload',checkDriver, handleUpload, uploadChatMedia);
router.post('/driver/read',checkDriver, markAsRead);
router.delete('/driver/message/:messageId',checkDriver, deleteMessage);
router.patch('/driver/message/:messageId',checkDriver, editMessage);

router.get('/driver/history',checkDriver, getChatHistory);

router.post("/driver/clear",checkDriver,clearChat)

module.exports = router;