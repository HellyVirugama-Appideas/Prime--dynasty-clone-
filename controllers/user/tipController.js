// controllers/user/tipController.js  ✅ NEW
// Trip Completed screen → "Add a Tip"  ($1 / $5 / $10 ya custom amount)
//
//   POST /api/user/tip     body: { rideId, amount, paymentMethod? }     paymentMethod: 'wallet' (default) | 'cash'
//
// - wallet : user ke wallet se kat kar poora amount driver ke wallet me (tip par admin commission nahi)
// - cash   : user driver ko cash de raha hai — sirf record hota hai, wallet me koi movement nahi
// Ek ride par ek hi tip.

const createError = require('http-errors');
const mongoose = require('mongoose');

const Ride = require('../../models/rideModel');
const Wallet = require('../../models/wallet');
const Transaction = require('../../models/transaction');
const { notifyDriverTip } = require('../../utils/paymentNotify');

const CUR = process.env.CURRENCY_SYMBOL || '$';
const MIN_TIP = Number(process.env.TIP_MIN) || 0.5;
const MAX_TIP = Number(process.env.TIP_MAX) || 500;
const money = n => `${CUR}${Number(n).toFixed(2)}`;

async function getWalletBalanceCents(userId) {
    const txs = await Wallet.find({ userId, status: 'completed' }).select('type amount').lean();
    let balance = 0;
    txs.forEach(t => {
        if (t.type === 'add') balance += t.amount;
        else if (t.type === 'use') balance -= t.amount;
    });
    return balance;
}

exports.addTip = async (req, res, next) => {
    let claimed = false;
    let rideIdForRollback = null;
    try {
        const { rideId } = req.body;
        const paymentMethod = String(req.body.paymentMethod || 'wallet').toLowerCase();
        const amount = Number(Number(req.body.amount).toFixed(2));

        console.log('\n========== 🎁 ADD TIP API CALLED ==========');
        console.log('   rideId :', rideId, '| amount:', amount, '| method:', paymentMethod);

        if (!rideId || !mongoose.Types.ObjectId.isValid(rideId)) return next(createError.BadRequest('Valid rideId is required.'));
        if (!amount || Number.isNaN(amount) || amount <= 0) return next(createError.BadRequest('Enter a valid tip amount.'));
        if (amount < MIN_TIP) return next(createError.BadRequest(`Minimum tip is ${money(MIN_TIP)}.`));
        if (amount > MAX_TIP) return next(createError.BadRequest(`Maximum tip is ${money(MAX_TIP)}.`));
        if (!['wallet', 'cash'].includes(paymentMethod)) return next(createError.BadRequest('paymentMethod must be "wallet" or "cash".'));

        const ride = await Ride.findById(rideId).populate('driver', 'name');
        if (!ride) return next(createError.NotFound('Ride not found.'));
        if (String(ride.user) !== String(req.user.id)) return next(createError.Forbidden('Unauthorized'));
        if (ride.status !== 'Completed') return next(createError.BadRequest('You can tip only after the trip is completed.'));
        if (!ride.driver) return next(createError.BadRequest('No driver found for this ride.'));
        if (ride.tipAmount > 0) return next(createError.BadRequest('Tip already given for this ride.'));

        const amountInCents = Math.round(amount * 100);

        if (paymentMethod === 'wallet') {
            const balance = await getWalletBalanceCents(req.user.id);
            if (balance < amountInCents) {
                console.log('   ❌ Insufficient wallet balance');
                return res.json({
                    code: '0',
                    message: req.t ? req.t('Insufficient wallet balance') : 'Insufficient wallet balance',
                    balance: balance / 100,
                    required: amount,
                });
            }
        }

        // Atomic claim: double-tap / parallel request me ek hi tip lage
        const claim = await Ride.findOneAndUpdate(
            { _id: ride._id, $or: [{ tipAmount: { $exists: false } }, { tipAmount: 0 }, { tipAmount: null }] },
            { $set: { tipAmount: amount, tipPaymentMethod: paymentMethod, tippedAt: new Date() } },
            { new: true }
        );
        if (!claim) return next(createError.BadRequest('Tip already given for this ride.'));
        claimed = true;
        rideIdForRollback = ride._id;

        if (paymentMethod === 'wallet') {
            await Wallet.create({
                userId: req.user.id,
                type: 'use',
                amount: amountInCents,
                status: 'completed',
                rideId: ride._id,
                description: 'Tip for driver',
                grossAmount: amountInCents,
            });
            await Wallet.create({
                driverId: ride.driver._id,
                type: 'add',
                amount: amountInCents,           // tip par commission nahi — poora driver ko
                status: 'completed',
                rideId: ride._id,
                description: 'Tip from rider',
                grossAmount: amountInCents,
                adminCommission: 0,
            });
        }

        const transaction = await Transaction.create({
            userId: req.user.id,
            amount: amountInCents,
            paymentMethod,
            type: 'tip',
            status: 'completed',
            rideId: ride._id,
            adminCommission: 0,
            driverAmount: amountInCents,
        });

        console.log('   ✅ Tip saved | transaction:', String(transaction._id));

        // Driver ko notification (FCM + socket) — fail ho to bhi tip success rahegi
        const notified = await notifyDriverTip({
            driverId: ride.driver._id,
            rideId: ride._id,
            userName: req.user.name,
            amount,
            method: paymentMethod,
        });

        const balanceAfter = paymentMethod === 'wallet' ? (await getWalletBalanceCents(req.user.id)) / 100 : undefined;

        res.json({
            code: '1',
            message: 'Tip sent successfully',
            tip: {
                rideId: String(ride._id),
                amount,
                display: money(amount),
                paymentMethod,
                driverName: ride.driver.name || null,
                transactionId: String(transaction._id),
            },
            balance: balanceAfter,
            notified,
        });
    } catch (error) {
        console.error('❌ addTip error:', error);
        // Paisa move nahi hua to claim wapas, taaki user dobara try kar sake
        if (claimed && rideIdForRollback) {
            try {
                const done = await Transaction.findOne({ rideId: rideIdForRollback, type: 'tip' });
                if (!done) await Ride.findByIdAndUpdate(rideIdForRollback, { $unset: { tipAmount: 1, tipPaymentMethod: 1, tippedAt: 1 } });
            } catch (e) { /* ignore */ }
        }
        next(error);
    }
};