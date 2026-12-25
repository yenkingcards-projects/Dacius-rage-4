// Pretend phones: how long a frame takes at each gear, seen through a screen that shows 60 (or 30) a second.
import { Pace, GEARS, LOW } from '../js/pace.js';
const PHONES = { // [fixed ms, picture ms at full size, extras ms, fastest frame the screen allows, worst average allowed at the end, lowest look allowed]
  'new phone': [3, 7, 1.5, 16.67, 17.2, 0], 'three years old': [5, 11, 3, 16.67, 17.6, 3], 'five years old': [6, 20, 4, 16.67, 18, LOW], 'very old': [9, 38, 5, 16.67, 34, LOW], 'saving battery': [3, 7, 1.5, 33.33, 34, 3], 'saving battery, old': [8, 26, 5, 33.33, 34, LOW],
};
let bad = 0;
for (const [name, [fix, pic, ex, cap, worst, low]] of Object.entries(PHONES)) {
  const p = new Pace(); let t = 0, moves = 0, tail = [], smooth = -1, slowRun = 0;
  while (t < 90) { const [s, l] = GEARS[p.gear], cost = fix + pic * s * s * (l > 1 ? .85 : 1) + ex * [1, .5, 0][l] + Math.random() * 1.2, ms = cost <= cap ? cap : cost <= 33.33 ? (Math.random() < (cost - cap) / (33.33 - cap) * 1.2 ? 33.33 : cap) : Math.ceil(cost / 16.67) * 16.67; t += ms / 1000; if (p.tick(ms / 1000)) { moves++; smooth = t; } if (t > 60) tail.push(ms); }
  const avg = tail.reduce((a, b) => a + b, 0) / tail.length, ok = avg <= worst && p.gear <= low && moves < 16; if (!ok) bad++;
  console.log(`${name}: gear ${p.gear}, ${avg.toFixed(1)} ms, ${moves} changes${ok ? '' : '  <-- not good'}`);
}
console.log(bad ? `${bad} bad` : 'pace all good'); process.exit(bad ? 1 : 0);
