// utils/inboxImages.js  ✅ NEW
// Inbox ke har card ka STATIC IMAGE yahan decide hota hai.
//
//   Images kahan rakhni hain :  public/img/inbox/<file>      (URL:  /img/inbox/<file>)
//   Apni image lagani ho to    :  usi naam se file replace kar do (jaise ride-completed.png banake niche path .png kar do)
//   Naya title / type add karna : niche IMAGES me ek line aur TITLE_RULES me ek rule

const IMAGES = {
    ride_completed: '/img/inbox/ride-completed.svg',
    ride_accepted: '/img/inbox/ride-accepted.svg',
    driver_arrived: '/img/inbox/driver-arrived.svg',
    ride_cancelled: '/img/inbox/ride-cancelled.svg',
    offer_unlocked: '/img/inbox/offer-unlocked.svg',
    price_drop: '/img/inbox/price-drop.svg',
    wallet_topup: '/img/inbox/wallet-topup.svg',
    payment: '/img/inbox/payment.svg',
    tip: '/img/inbox/tip.svg',
    general: '/img/inbox/general.svg',
};

// Stored notification ka type "general" ho to TITLE se type nikalte hain (upar se neeche, pehla match)
const TITLE_RULES = [
    [/price\s*drop/i, 'price_drop'],
    [/ride\s*(request\s*)?cancel|cancel+ed/i, 'ride_cancelled'],
    [/ride\s*accept|driver.*(accept|on the way)/i, 'ride_accepted'],
    [/arriv/i, 'driver_arrived'],
    [/ride\s*complete|trip\s*complete/i, 'ride_completed'],
    [/offer|coupon|reward/i, 'offer_unlocked'],
    [/wallet|top-?up|added/i, 'wallet_topup'],
    [/tip/i, 'tip'],
    [/payment|paid/i, 'payment'],
];

function resolveType(storedType, title) {
    if (storedType && IMAGES[storedType]) return storedType;     // price_drop, offer_unlocked ...
    const t = String(title || '');
    for (const [rx, type] of TITLE_RULES) if (rx.test(t)) return type;
    return 'general';
}

const imageFor = type => IMAGES[type] || IMAGES.general;

// "/img/inbox/x.svg" -> "https://domain/img/inbox/x.svg" (APP_BASE_URL set ho to)
// const toFullUrl = p => {
//     if (!p) return null;
//     if (/^https?:\/\//i.test(p)) return p;
//     const base = (process.env.APP_BASE_URL || '').replace(/\/+$/, '');
//     return base ? `${base}${p}` : p;
// };

const toFullUrl = p => {
    if (!p) return null;
    return p.replace(/^\/+/, '');
};

module.exports = { IMAGES, resolveType, imageFor, toFullUrl };