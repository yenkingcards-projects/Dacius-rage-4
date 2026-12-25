// Keeps play smooth. Gear 0 is the full look; each gear down costs a little sharpness or an extra you would miss least.
// [share of full resolution each way, extras dropped: 1 corner shade, 2 also smooth edges, half the grass and sparks, and shadows every other frame]
export const GEARS = [[1, 0], [.88, 0], [.88, 1], [.78, 1], [.78, 2], [.68, 2], [.58, 2]], LOW = GEARS.length - 1;
export class Pace {
  constructor(gear = 0) { this.gear = Math.max(0, Math.min(LOW, gear | 0)); this.goal = 16.7; this.n = this.sum = this.top = 0; this.calm = 0; this.bad = -1; this.age = 0; this.rest = 1; }
  // feed it every frame (seconds). Returns true when the gear changed
  tick(dt) {
    if (dt > .2) return false; if (this.rest > 0) { this.rest -= dt; return false; }
    this.n++; this.sum += dt * 1000; this.top = Math.max(this.top, dt * 1000); this.age += dt; if (this.age > 60) this.bad = -1; // a hard fight is not for ever: try again later
    if (this.sum < 700 || this.n < 12) return false;
    const ms = (this.sum - this.top) / (this.n - 1) /* one hiccup is not a slow phone */, was = this.gear, g = this.goal; this.n = this.sum = this.top = 0; this.ms = ms;
    if (ms > g * 1.2) {
      this.calm = 0; this.bad = this.gear; this.age = 0;
      if (this.gear === LOW) { // nothing left to drop. Close to 30 a second, or a phone saving battery that will not go faster: hold a steady 30 and look good doing it
        if (g < 20 && ms > 24 && ms < 40) { this.goal = 33.4; this.gear = 3; this.bad = -1; }
      } else this.gear = Math.min(LOW, this.gear + (ms > g * 1.7 ? 2 : 1));
    } else if (g > 20 && ms < 22) { this.goal = 16.7; this.calm = 0; } // it can go faster after all
    else if (ms < g * 1.06) { if (this.gear > 0 && this.gear - 1 !== this.bad && ++this.calm > 8) { this.gear--; this.calm = 0; } } else this.calm = 0;
    if (this.gear !== was) { this.rest = .5; return true; } return false;
  }
}
