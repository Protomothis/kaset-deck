/**
 * Dial acceleration for long lists: a slow turn moves one item per tick, a sustained fast spin
 * moves several, so long lists can be crossed quickly without losing precision.
 */
export class Accel {
	private last = 0;
	private streak = 0;

	/** Events closer together than this count as a fast spin. */
	static readonly FAST_MS = 70;

	/** Scaled ticks for a rotate event of `ticks` in a list of `length` items. */
	ticks(ticks: number, length: number, now = Date.now()): number {
		const fast = now - this.last < Accel.FAST_MS;
		this.last = now;
		this.streak = fast ? this.streak + 1 : 0;
		if (length < 20) return ticks;
		const mult = this.streak >= 8 ? 5 : this.streak >= 3 ? 2 : 1;
		return ticks * mult;
	}
}
