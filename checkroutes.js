// check-routes.js  ✅ NEW  (project ke root folder me rakho)
//
//   node check-routes.js                         → routes/user/rideRoutes.js check karega
//   node check-routes.js routes/driver/rideRoutes.js
//
// Batayega ki route file ki kaun si line par kaun sa handler controller me export nahi ho raha
// ("Route.post() requires a callback function but got [object Undefined]" error ki wajah).

const fs = require('fs');
const path = require('path');

const routeFile = path.resolve(process.argv[2] || 'routes/user/rideRoutes.js');
const src = fs.readFileSync(routeFile, 'utf8');
const lines = src.split(/\r?\n/);

// const xyz = require('...controllers/...')  → load karo
const mods = {};
const reqRe = /const\s+(?:\{\s*([\w\s,]+)\s*\}|(\w+))\s*=\s*require\(['"](.+?)['"]\)/g;
let m;
while ((m = reqRe.exec(src))) {
    const names = m[1] ? m[1].split(',').map(s => s.trim()).filter(Boolean) : [m[2]];
    const file = path.resolve(path.dirname(routeFile), m[3]);
    if (!/controller/i.test(m[3])) continue;
    try {
        const mod = require(file);
        if (m[2]) mods[m[2]] = mod;
        else names.forEach(n => (mods['__named__' + n] = mod[n]));
        console.log('loaded  :', path.relative(process.cwd(), file));
    } catch (e) {
        console.log('❌ LOAD ERROR:', path.relative(process.cwd(), file), '→', e.message);
    }
}

let problems = 0;
lines.forEach((line, i) => {
    if (line.trim().startsWith('//')) return;
    const re = /(\w+)\.(\w+)/g;
    let x;
    while ((x = re.exec(line))) {
        if (mods[x[1]] && typeof mods[x[1]][x[2]] !== 'function') {
            problems++;
            console.log(`❌ line ${i + 1}: ${x[1]}.${x[2]} undefined hai  →  controller me "exports.${x[2]} = ..." nahi mila`);
        }
    }
});

console.log(problems ? `\n${problems} problem mili.` : '\n✅ Saare handlers mil gaye.');