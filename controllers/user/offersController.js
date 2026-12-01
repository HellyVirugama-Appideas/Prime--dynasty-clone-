// controllers/user/offersController.js
// ✅ NEW — "Offers" screen ke liye APIs
//
//   GET /api/user/offers?tab=all|coupons|rewards&status=active|upcoming|expired|completed
//                       &applicableOn=ride|rent&search=&page=1&limit=10
//   GET /api/user/offers/applicable?amount=250&type=ride     (fare / checkout screen: usable coupons)
//   GET /api/user/offers/:id                                  (offer detail screen)
//
// Purana  GET /api/user/rewards  jaisa tha waisa hi chalega — usme koi change nahi.

const createError = require('http-errors');
const mongoose = require('mongoose');

const Offer = require('../../models/offerModel');
const OfferRedemption = require('../../models/offerRedemptionModel');
const UserOfferProgress = require('../../models/userOfferProgressModel');
const Wallet = require('../../models/wallet');
const AppliedOffer = require('../../models/appliedOfferModel'); // ✅ NEW
const { autoApplyProgressRewards, getRideCountInPeriod } = require('../../utils/rewardAutoApply');

const CUR = '$';

// ------------------------------------------------------------------ helpers
const fullUrl = p => {
    if (!p) return null;
    if (/^https?:\/\//i.test(p)) return p;
    const base = (process.env.APP_BASE_URL || '').replace(/\/+$/, '');
    return base ? `${base}${p.startsWith('/') ? '' : '/'}${p}` : p;
};

const toInt = (v, d, min, max) => {
    const n = parseInt(v, 10);
    if (Number.isNaN(n)) return d;
    return Math.min(Math.max(n, min), max);
};

const calcDiscount = (offer, amount) => {
    let d = offer.discountType === 'flat'
        ? offer.discountValue
        : (amount * offer.discountValue) / 100;
    if (offer.discountType === 'percentage' && offer.maxDiscount > 0) d = Math.min(d, offer.maxDiscount);
    d = Math.min(d, amount);
    return Number(d.toFixed(2));
};

const discountLabel = offer => {
    if (offer.offerType === 'progress') return `${CUR}${offer.rewardValue || offer.discountValue || 0} bonus`;
    return offer.discountType === 'flat'
        ? `${CUR}${offer.discountValue} OFF`
        : `${offer.discountValue}% OFF${offer.maxDiscount > 0 ? ` (up to ${CUR}${offer.maxDiscount})` : ''}`;
};

const parseTerms = offer =>
    String(offer.terms || '')
        .split(/\r?\n/)
        .map(t => t.trim())
        .filter(Boolean);

const getWalletBalance = async userId => {
    const agg = await Wallet.aggregate([
        { $match: { userId, status: 'completed', type: { $in: ['add', 'use'] } } },
        {
            $group: {
                _id: null,
                total: { $sum: { $cond: [{ $eq: ['$type', 'add'] }, '$amount', { $multiply: ['$amount', -1] }] } },
            },
        },
    ]);
    return (agg[0]?.total || 0) / 100;
};

// Ek offer ko app-ready object me convert karta hai
async function formatOffer(offer, userId, ctx) {
    const now = new Date();
    const id = offer._id.toString();
    const usedByUser = ctx.usedMap[id] || 0;
    const isProgress = offer.offerType === 'progress';

    let status = 'active';
    let reason = null;

    if (!offer.isActive) { status = 'expired'; reason = 'Inactive'; }
    else if (now < new Date(offer.validFrom)) { status = 'upcoming'; reason = 'Not started yet'; }
    else if (now > new Date(offer.validTo)) { status = 'expired'; reason = 'Offer expired'; }
    else if (!isProgress) {
        if (offer.usageLimitPerUser > 0 && usedByUser >= offer.usageLimitPerUser) { status = 'expired'; reason = 'Already used'; }
        if (offer.totalUsageLimit > 0 && offer.totalUsedCount >= offer.totalUsageLimit) { status = 'expired'; reason = 'Offer fully redeemed'; }
    }

    const msLeft = new Date(offer.validTo) - now;
    const item = {
        _id: offer._id,
        title: offer.title,
        code: offer.code,
        image: offer.image || null,
        imageUrl: fullUrl(offer.image),
        description: offer.description || '',
        offerType: offer.offerType || 'coupon',
        category: isProgress ? 'rewards' : 'coupons',
        discountType: offer.discountType,
        discountValue: offer.discountValue,
        maxDiscount: offer.maxDiscount || 0,
        minOrderAmount: offer.minOrderAmount || 0,
        applicableOn: offer.applicableOn,
        discountLabel: discountLabel(offer),
        validFrom: offer.validFrom,
        validTo: offer.validTo,
        daysLeft: msLeft > 0 ? Math.ceil(msLeft / 86400000) : 0,
        isFeatured: !!offer.isFeatured,
        usedByUser,
        // ✅ NEW — isApply: apply kiya hua ya use ho chuka = true
        isApply: ctx.appliedId === id || usedByUser > 0,
        isApplied: ctx.appliedId === id,
        isUsed: usedByUser > 0,
        usageLimitPerUser: offer.usageLimitPerUser,
        status,
        reason,
    };

    if (isProgress) {
        const target = offer.targetCount || 0;
        const prog = ctx.progressMap[id];
        let current = 0;

        if (offer.progressType === 'rides_in_period') {
            current = await getRideCountInPeriod(userId, offer.periodType, offer.validFrom, offer.validTo);
        } else if (offer.progressType === 'consecutive_days') {
            current = prog?.consecutiveDays || 0;
        } else if (offer.progressType === 'rides_in_time_window') {
            current = prog?.currentCount || 0;
        }

        const claimed = !!prog?.rewardClaimed;
        if (claimed) current = target;
        const remaining = Math.max(0, target - current);
        const reward = offer.rewardValue || offer.discountValue || 0;
        const unit = offer.progressType === 'consecutive_days' ? (remaining === 1 ? 'day' : 'days') : 'rides';

        item.progressType = offer.progressType;
        item.periodType = offer.periodType || null;
        item.timeWindowStart = offer.timeWindowStart || null;
        item.timeWindowEnd = offer.timeWindowEnd || null;
        item.rewardValue = reward;
        item.rewardType = offer.rewardType || 'wallet_credit';
        item.rewardClaimed = claimed;
        item.progress = {
            current,
            target,
            remaining,
            percent: target > 0 ? Math.min(100, Math.round((current / target) * 100)) : 0,
            display: `${String(current).padStart(2, '0')} / ${String(target).padStart(2, '0')}`,
            progressText: claimed
                ? 'Reward credited to your wallet'
                : `${remaining} more ${unit} to earn ${CUR}${reward} bonus`,
        };

        if (current >= target && target > 0) {
            item.status = 'completed';
            item.reason = claimed ? 'Reward credited to your wallet' : 'Reward earned';
        }
    }

    return item;
}

async function buildContext(userId, offers) {
    const offerIds = offers.map(o => o._id);

    const redemptions = await OfferRedemption.aggregate([
        { $match: { userId, offerId: { $in: offerIds } } },
        { $group: { _id: '$offerId', count: { $sum: 1 } } },
    ]);
    const usedMap = {};
    redemptions.forEach(r => { usedMap[r._id.toString()] = r.count; });

    const progressDocs = await UserOfferProgress.find({ userId, offerId: { $in: offerIds } }).lean();
    const progressMap = {};
    progressDocs.forEach(p => { progressMap[p.offerId.toString()] = p; });

    const appliedDoc = await AppliedOffer.findOne({ userId }).lean();
    const appliedId = appliedDoc ? appliedDoc.offerId.toString() : null;

    return { usedMap, progressMap, appliedId };
}

// ------------------------------------------------------------------ GET /offers
exports.getOffersList = async (req, res, next) => {
    try {
        const userId = req.user._id;
        const tab = ['all', 'coupons', 'rewards'].includes(req.query.tab) ? req.query.tab : 'all';
        const status = req.query.status;                       // optional
        const applicableOn = req.query.applicableOn;           // optional: ride | rent
        const search = String(req.query.search || '').trim();
        const page = toInt(req.query.page, 1, 1, 100000);
        const limit = toInt(req.query.limit, 10, 1, 50);

        // jo progress rewards earn ho chuke hain wo wallet me auto-credit
        try { await autoApplyProgressRewards(userId); } catch (e) { console.error('autoApplyProgressRewards error:', e); }

        const filter = { isDeleted: false, isActive: true };
        if (['ride', 'rent'].includes(applicableOn)) filter.applicableOn = { $in: [applicableOn, 'all'] };
        if (search) {
            const rx = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
            filter.$or = [{ title: rx }, { code: rx }, { description: rx }];
        }

        const offers = await Offer.find(filter).sort({ isFeatured: -1, createdAt: -1 }).lean();
        const ctx = await buildContext(userId, offers);

        let formatted = await Promise.all(offers.map(o => formatOffer(o, userId, ctx)));

        const counts = {
            all: formatted.length,
            coupons: formatted.filter(o => o.category === 'coupons').length,
            rewards: formatted.filter(o => o.category === 'rewards').length,
        };

        if (tab !== 'all') formatted = formatted.filter(o => o.category === tab);
        if (['active', 'upcoming', 'expired', 'completed'].includes(status)) {
            formatted = formatted.filter(o => o.status === status);
        }

        // Order: active/completed pehle, phir upcoming, phir expired
        const rank = { active: 0, completed: 1, upcoming: 2, expired: 3 };
        formatted.sort((a, b) => (rank[a.status] - rank[b.status]) || (b.isFeatured - a.isFeatured));

        const total = formatted.length;
        const data = formatted.slice((page - 1) * limit, page * limit);
        const walletBalance = await getWalletBalance(userId);

        res.json({
            code: '1',
            message: req.t ? req.t('success') : 'success',
            walletBalance,
            counts,
            offers: data,
            pagination: { page, limit, total, totalPages: Math.ceil(total / limit) || 1, hasMore: page * limit < total },
        });
    } catch (error) {
        next(error);
    }
};

// ------------------------------------------------------------------ GET /offers/applicable
// Fare / checkout screen: is amount par kaunse coupons lag sakte hain + kitna discount milega
exports.getApplicableOffers = async (req, res, next) => {
    try {
        const userId = req.user._id;
        const amount = Number(req.query.amount);
        const type = req.query.type;

        if (!amount || amount <= 0) return next(createError.BadRequest('Invalid amount.'));
        if (!['ride', 'rent'].includes(type)) return next(createError.BadRequest('type must be "ride" or "rent".'));

        const now = new Date();
        const offers = await Offer.find({
            isDeleted: false,
            isActive: true,
            offerType: { $ne: 'progress' },
            validFrom: { $lte: now },
            validTo: { $gte: now },
            applicableOn: { $in: [type, 'all'] },
        }).lean();

        const ctx = await buildContext(userId, offers);

        const list = offers.map(o => {
            const used = ctx.usedMap[o._id.toString()] || 0;
            let applicable = true;
            let reason = null;

            if (amount < (o.minOrderAmount || 0)) { applicable = false; reason = `Minimum amount is ${CUR}${o.minOrderAmount}`; }
            else if (o.totalUsageLimit > 0 && o.totalUsedCount >= o.totalUsageLimit) { applicable = false; reason = 'Offer fully redeemed'; }
            else if (o.usageLimitPerUser > 0 && used >= o.usageLimitPerUser) { applicable = false; reason = 'Already used'; }

            const discount = applicable ? calcDiscount(o, amount) : 0;
            return {
                _id: o._id,
                title: o.title,
                code: o.code,
                imageUrl: fullUrl(o.image),
                description: o.description || '',
                discountLabel: discountLabel(o),
                minOrderAmount: o.minOrderAmount || 0,
                validTo: o.validTo,
                applicable,
                reason,
                discount,
                finalAmount: Number((amount - discount).toFixed(2)),
            };
        });

        // applicable wale pehle, unme sabse zyada discount upar
        list.sort((a, b) => (Number(b.applicable) - Number(a.applicable)) || (b.discount - a.discount));

        res.json({ code: '1', message: req.t ? req.t('success') : 'success', amount, type, offers: list });
    } catch (error) {
        next(error);
    }
};

// ------------------------------------------------------------------ GET /offers/:id
exports.getOfferDetail = async (req, res, next) => {
    try {
        const userId = req.user._id;
        const { id } = req.params;
        if (!mongoose.Types.ObjectId.isValid(id)) return next(createError.BadRequest('Invalid offer id.'));

        const offer = await Offer.findOne({ _id: id, isDeleted: false }).lean();
        if (!offer) return next(createError.NotFound('Offer not found.'));

        const ctx = await buildContext(userId, [offer]);
        const item = await formatOffer(offer, userId, ctx);

        // How it works + Terms
        const howItWorks = [];
        if (offer.offerType === 'progress') {
            if (offer.progressType === 'rides_in_period') howItWorks.push(`Complete ${offer.targetCount} rides in a ${offer.periodType || 'period'}.`);
            if (offer.progressType === 'consecutive_days') howItWorks.push(`Ride on ${offer.targetCount} consecutive days.`);
            if (offer.progressType === 'rides_in_time_window') howItWorks.push(`Complete ${offer.targetCount} rides between ${offer.timeWindowStart} and ${offer.timeWindowEnd}.`);
            howItWorks.push(`${CUR}${offer.rewardValue || offer.discountValue} is credited to your wallet automatically.`);
        } else {
            howItWorks.push(`Enter code ${offer.code} on the payment screen.`);
            if (offer.minOrderAmount > 0) howItWorks.push(`Minimum order amount ${CUR}${offer.minOrderAmount}.`);
            howItWorks.push(`Discount is applied on your total fare.`);
        }

        const terms = parseTerms(offer);
        if (!terms.length) {
            terms.push(`Valid from ${new Date(offer.validFrom).toDateString()} to ${new Date(offer.validTo).toDateString()}.`);
            terms.push(offer.usageLimitPerUser > 0
                ? `Can be used ${offer.usageLimitPerUser} time(s) per user.`
                : 'No usage limit per user.');
            if (offer.applicableOn !== 'all') terms.push(`Applicable on ${offer.applicableOn} bookings only.`);
        }

        res.json({
            code: '1',
            message: req.t ? req.t('success') : 'success',
            offer: { ...item, howItWorks, terms },
        });
    } catch (error) {
        next(error);
    }
};