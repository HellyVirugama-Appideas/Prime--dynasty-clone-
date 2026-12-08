// const Wallet = require('../../models/wallet');
// const Driver = require('../../models/driverModel');
// const withdrawalService = require('../../services/withdrawalService');
// const mongoose = require('mongoose');

// /**
//  * GET /admin/withdrawals
//  * List all withdrawal requests with filters
//  */
// exports.getWithdrawalRequests = async (req, res) => {
//     try {
//         const page = parseInt(req.query.page) || 1;
//         const limit = 20;
//         const skip = (page - 1) * limit;
//         const filterStatus = req.query.status || 'all';

//         const query = { type: 'withdrawal' };
//         if (filterStatus !== 'all') {
//             query.status = filterStatus;
//         }

//         const [withdrawals, total, summaryStats] = await Promise.all([
//             Wallet.find(query)
//                 .populate('driverId', 'name email phone stripeConnectAccountId stripePayoutsEnabled')
//                 .sort({ createdAt: -1 })
//                 .skip(skip)
//                 .limit(limit)
//                 .lean(),

//             Wallet.countDocuments(query),

//             // Summary aggregation
//             Wallet.aggregate([
//                 { $match: { type: 'withdrawal' } },
//                 {
//                     $group: {
//                         _id: '$status',
//                         count: { $sum: 1 },
//                         totalAmount: { $sum: '$amount' },
//                         totalNet: { $sum: '$netAmount' },
//                     },
//                 },
//             ]),
//         ]);

//         // Build summary object
//         const summary = { pending: 0, processing: 0, completed: 0, failed: 0, cancelled: 0 };
//         const amounts = { pending: 0, completed: 0 };
//         summaryStats.forEach(s => {
//             summary[s._id] = s.count;
//             if (s._id === 'pending') amounts.pending = s.totalAmount;
//             if (s._id === 'completed') amounts.completed = s.totalNet;
//         });

//         const formattedWithdrawals = withdrawals.map(w => ({
//             ...w,
//             formattedAmount: (w.amount / 100).toFixed(2),
//             formattedNet: w.netAmount ? (w.netAmount / 100).toFixed(2) : '0.00',
//             formattedFee: w.processingFee ? (w.processingFee / 100).toFixed(2) : '0.00',
//         }));

//         res.render('withdrawalRequests', {
//             title: 'Dynasty Admin',
//             withdrawals: formattedWithdrawals,
//             filterStatus,
//             summary,
//             pendingAmount: (amounts.pending / 100).toFixed(2),
//             completedAmount: (amounts.completed / 100).toFixed(2),
//             totalPages: Math.ceil(total / limit),
//             currentPage: page,
//             total,
//         });
//     } catch (error) {
//         console.error('Admin getWithdrawalRequests error:', error);
//         req.flash('red', error.message);
//         res.redirect('/admin');
//     }
// };

// /**
//  * POST /admin/withdrawals/:id/approve
//  * Process (approve) a pending withdrawal — triggers Stripe transfer
//  */
// // exports.approveWithdrawal = async (req, res) => {
// //     try {
// //         const { id } = req.params;

// //         if (!mongoose.Types.ObjectId.isValid(id)) {
// //             req.flash('red', 'Invalid withdrawal ID');
// //             return res.redirect('/admin/withdrawals');
// //         }

// //         const withdrawal = await Wallet.findOne({ _id: id, type: 'withdrawal' });
// //         if (!withdrawal) {
// //             req.flash('red', 'Withdrawal not found');
// //             return res.redirect('/admin/withdrawals');
// //         }

// //         if (withdrawal.status !== 'pending') {
// //             req.flash('red', `Cannot approve a withdrawal with status: ${withdrawal.status}`);
// //             return res.redirect('/admin/withdrawals');
// //         }

// //         await withdrawalService.processWithdrawal(id);

// //         req.flash('green', 'Withdrawal approved and transfer initiated successfully');
// //         res.redirect('/admin/withdrawals');
// //     } catch (error) {
// //         console.error('Admin approveWithdrawal error:', error);
// //         req.flash('red', `Approval failed: ${error.message}`);
// //         res.redirect('/admin/withdrawals');
// //     }
// // };


// exports.approveWithdrawal = async (req, res) => {
//     try {
//         const { id } = req.params;

//         if (!mongoose.Types.ObjectId.isValid(id)) {
//             req.flash('red', 'Invalid withdrawal ID');
//             return res.redirect('/admin/withdrawals');
//         }

//         const withdrawal = await Wallet.findOne({ _id: id, type: 'withdrawal' });
//         if (!withdrawal) {
//             req.flash('red', 'Withdrawal not found');
//             return res.redirect('/admin/withdrawals');
//         }

//         if (withdrawal.status !== 'pending') {
//             req.flash('red', `Cannot approve: status is already "${withdrawal.status}"`);
//             return res.redirect('/admin/withdrawals');
//         }

//         // Driver ka Stripe account check karo pehle
//         const driver = await Driver.findById(withdrawal.driverId)
//             .select('stripeConnectAccountId stripePayoutsEnabled name');

//         if (!driver) {
//             req.flash('red', 'Driver not found');
//             return res.redirect('/admin/withdrawals');
//         }

//         if (!driver.stripeConnectAccountId) {
//             req.flash('red', `Driver "${driver.name}" has no Stripe account linked`);
//             return res.redirect('/admin/withdrawals');
//         }

//         if (!driver.stripePayoutsEnabled) {
//             req.flash('red', `Driver "${driver.name}" Stripe payouts are not enabled yet`);
//             return res.redirect('/admin/withdrawals');
//         }

//         // ✅ Yeh call karte hi — status processing hoga, balance cut dikhega
//         await withdrawalService.processWithdrawal(id);

//         req.flash('green', `Withdrawal of ₹${(withdrawal.amount / 100).toFixed(2)} approved and transferred successfully`);
//         res.redirect('/admin/withdrawals');

//     } catch (error) {
//         console.error('Admin approveWithdrawal error:', error);
//         req.flash('red', `Approval failed: ${error.message}`);
//         res.redirect('/admin/withdrawals');
//     }
// };

// /**
//  * POST /admin/withdrawals/:id/reject
//  * Reject (cancel) a pending withdrawal with reason
//  */
// exports.rejectWithdrawal = async (req, res) => {
//     try {
//         const { id } = req.params;
//         const { reason } = req.body;

//         if (!mongoose.Types.ObjectId.isValid(id)) {
//             req.flash('red', 'Invalid withdrawal ID');
//             return res.redirect('/admin/withdrawals');
//         }

//         const withdrawal = await Wallet.findOne({ _id: id, type: 'withdrawal' });
//         if (!withdrawal) {
//             req.flash('red', 'Withdrawal not found');
//             return res.redirect('/admin/withdrawals');
//         }

//         if (withdrawal.status !== 'pending') {
//             req.flash('red', `Cannot reject a withdrawal with status: ${withdrawal.status}`);
//             return res.redirect('/admin/withdrawals');
//         }

//         await withdrawalService.cancelWithdrawal(id, reason || 'Rejected by admin');

//         // Re-credit the fee back to driver wallet if applicable
//         if (withdrawal.processingFee > 0) {
//             // Remove the corresponding withdrawal_fee record
//             await Wallet.findOneAndDelete({
//                 driverId: withdrawal.driverId,
//                 type: 'withdrawal_fee',
//                 description: { $regex: withdrawal._id.toString() },
//             });
//         }

//         req.flash('green', 'Withdrawal rejected and driver notified');
//         res.redirect('/admin/withdrawals');
//     } catch (error) {
//         console.error('Admin rejectWithdrawal error:', error);
//         req.flash('red', `Rejection failed: ${error.message}`);
//         res.redirect('/admin/withdrawals');
//     }
// };

// /**
//  * GET /admin/withdrawals/:id  (JSON — for modal detail view)
//  */
// exports.getWithdrawalDetail = async (req, res) => {
//     try {
//         const { id } = req.params;

//         if (!mongoose.Types.ObjectId.isValid(id)) {
//             return res.status(400).json({ error: 'Invalid ID' });
//         }

//         const withdrawal = await Wallet.findOne({ _id: id, type: 'withdrawal' })
//             .populate('driverId', 'name email phone stripeConnectAccountId stripePayoutsEnabled approved blocked')
//             .lean();

//         if (!withdrawal) {
//             return res.status(404).json({ error: 'Not found' });
//         }

//         res.json({
//             ...withdrawal,
//             formattedAmount: (withdrawal.amount / 100).toFixed(2),
//             formattedNet: withdrawal.netAmount ? (withdrawal.netAmount / 100).toFixed(2) : '0.00',
//             formattedFee: withdrawal.processingFee ? (withdrawal.processingFee / 100).toFixed(2) : '0.00',
//         });
//     } catch (error) {
//         res.status(500).json({ error: error.message });
//     }
// };


const mongoose = require('mongoose');
const Wallet = require('../../models/wallet');
const Driver = require('../../models/driverModel');
require('../../models/adminModel'); // populate('approvedBy' / 'rejectedBy') ke liye model register
const withdrawalService = require('../../services/withdrawalService');

const CUR = process.env.CURRENCY_SYMBOL || '$';
const toMoney = cents => (Number(cents || 0) / 100).toFixed(2);

const BACK = '/admin/withdrawals';
const backUrl = req => {
    // Filter / page ko yaad rakhne ke liye (form me hidden "returnTo")
    const r = req.body && req.body.returnTo;
    return typeof r === 'string' && r.startsWith(BACK) ? r : BACK;
};

const formatRow = w => ({
    ...w,
    // Admin ne reject kiya ho to UI me "rejected" dikhega (DB status 'cancelled' hi rehta he)
    displayStatus: w.status === 'cancelled' && w.rejectedBy ? 'rejected' : w.status,
    formattedAmount: toMoney(w.amount),
    formattedNet: toMoney(w.netAmount),
    formattedFee: toMoney(w.processingFee),
});

/**
 * GET /admin/withdrawals
 * Rides page ki tarah: filter (status) server par, search / sort / pagination DataTables (client side) par.
 * Filters: all | pending | processing | completed | rejected | cancelled (driver ne cancel kiya) | failed
 */
exports.getWithdrawalRequests = async (req, res) => {
    try {
        const filterStatus = req.query.status || 'all';

        const query = { type: 'withdrawal' };

        if (filterStatus === 'rejected') {
            query.status = 'cancelled';
            query.rejectedBy = { $exists: true, $ne: null };
        } else if (filterStatus === 'cancelled') {
            // Driver ne khud cancel kiya (admin reject nahi)
            query.status = 'cancelled';
            query.$or = [{ rejectedBy: { $exists: false } }, { rejectedBy: null }];
        } else if (filterStatus !== 'all') {
            query.status = filterStatus;
        }

        const [withdrawals, summaryStats, rejectedCount] = await Promise.all([
            Wallet.find(query)
                .populate('driverId', 'name email phone stripeConnectAccountId stripePayoutsEnabled')
                .sort({ createdAt: -1 })
                .lean(),

            Wallet.aggregate([
                { $match: { type: 'withdrawal' } },
                {
                    $group: {
                        _id: '$status',
                        count: { $sum: 1 },
                        totalAmount: { $sum: '$amount' },
                        totalNet: { $sum: '$netAmount' },
                    },
                },
            ]),

            Wallet.countDocuments({ type: 'withdrawal', status: 'cancelled', rejectedBy: { $exists: true, $ne: null } }),
        ]);

        const summary = { pending: 0, processing: 0, completed: 0, failed: 0, cancelled: 0, rejected: rejectedCount };
        const amounts = { pending: 0, completed: 0 };
        let totalCount = 0;
        summaryStats.forEach(s => {
            summary[s._id] = s.count;
            totalCount += s.count;
            if (s._id === 'pending') amounts.pending = s.totalAmount;
            if (s._id === 'completed') amounts.completed = s.totalNet;
        });
        summary.cancelled = Math.max(0, summary.cancelled - rejectedCount); // sirf driver-cancelled

        res.render('withdrawalRequests', {
            title: 'Withdrawal Requests',
            cur: CUR,
            withdrawals: withdrawals.map(formatRow),
            filterStatus,
            summary,
            totalCount,
            pendingAmount: toMoney(amounts.pending),
            completedAmount: toMoney(amounts.completed),
        });
    } catch (error) {
        console.error('Admin getWithdrawalRequests error:', error);
        req.flash('red', error.message);
        res.redirect('/admin');
    }
};

/**
 * POST /admin/withdrawals/:id/approve
 * COMPLETE via Stripe — driver ke connected account me transfer, status completed, driver ko notification
 */
exports.approveWithdrawal = async (req, res) => {
    const back = backUrl(req);
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            req.flash('red', 'Invalid withdrawal ID');
            return res.redirect(back);
        }

        const withdrawal = await Wallet.findOne({ _id: id, type: 'withdrawal' });
        if (!withdrawal) {
            req.flash('red', 'Withdrawal not found');
            return res.redirect(back);
        }

        if (withdrawal.status !== 'pending') {
            req.flash('red', `Cannot complete: status is already "${withdrawal.status}"`);
            return res.redirect(back);
        }

        const driver = await Driver.findById(withdrawal.driverId).select(
            'stripeConnectAccountId stripePayoutsEnabled name'
        );

        if (!driver) {
            req.flash('red', 'Driver not found');
            return res.redirect(back);
        }

        if (!driver.stripeConnectAccountId || !driver.stripePayoutsEnabled) {
            req.flash(
                'red',
                `Driver "${driver.name}" Stripe account is not ready. Use "Mark as paid" if you paid them manually.`
            );
            return res.redirect(back);
        }

        await withdrawalService.processWithdrawal(id, req.admin._id);

        req.flash(
            'green',
            `Withdrawal of ${CUR}${toMoney(withdrawal.amount)} completed via Stripe. Driver has been notified.`
        );
        res.redirect(back);
    } catch (error) {
        console.error('Admin approveWithdrawal error:', error);
        req.flash('red', `Completion failed: ${error.message}`);
        res.redirect(back);
    }
};

/**
 * POST /admin/withdrawals/:id/complete
 * COMPLETE manually — admin ne bank transfer / cash etc. se payout kar diya, bas status completed + notification
 */
exports.completeWithdrawalManually = async (req, res) => {
    const back = backUrl(req);
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            req.flash('red', 'Invalid withdrawal ID');
            return res.redirect(back);
        }

        const { reference, note } = req.body;
        const withdrawal = await withdrawalService.completeWithdrawalManually(id, {
            adminId: req.admin._id,
            reference,
            note,
        });

        req.flash(
            'green',
            `Withdrawal of ${CUR}${toMoney(withdrawal.amount)} marked as completed. Driver has been notified.`
        );
        res.redirect(back);
    } catch (error) {
        console.error('Admin completeWithdrawalManually error:', error);
        req.flash('red', `Failed: ${error.message}`);
        res.redirect(back);
    }
};

/**
 * POST /admin/withdrawals/:id/reject
 * REJECT — status cancelled (rejectedBy set), fee wapas driver ko, reason ke saath driver ko notification
 */
exports.rejectWithdrawal = async (req, res) => {
    const back = backUrl(req);
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            req.flash('red', 'Invalid withdrawal ID');
            return res.redirect(back);
        }

        const reason = String(req.body.reason || '').trim().slice(0, 300) || 'Rejected by admin';

        await withdrawalService.cancelWithdrawal(id, reason, req.admin._id);

        req.flash('green', 'Withdrawal rejected. Driver has been notified.');
        res.redirect(back);
    } catch (error) {
        console.error('Admin rejectWithdrawal error:', error);
        req.flash('red', `Rejection failed: ${error.message}`);
        res.redirect(back);
    }
};

/**
 * GET /admin/withdrawals/:id/detail  (JSON — modal)
 */
exports.getWithdrawalDetail = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ error: 'Invalid ID' });
        }

        const withdrawal = await Wallet.findOne({ _id: id, type: 'withdrawal' })
            .populate('driverId', 'name email phone stripeConnectAccountId stripePayoutsEnabled approved blocked')
            .populate('approvedBy', 'name email')
            .populate('rejectedBy', 'name email')
            .lean();

        if (!withdrawal) {
            return res.status(404).json({ error: 'Not found' });
        }

        res.json({ ...formatRow(withdrawal), currency: CUR });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};