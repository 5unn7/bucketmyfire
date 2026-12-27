/**
 * Evens out frame times before anything moves by them. A phone's frame timestamps wobble (8, 17, 9, 24 ms...) even when the
 * picture is shown at a steady beat, and stepping the world by the raw gaps makes fast flight look jerky. Each step is the
 * recent average plus a little of whatever time is still owed, so the game never drifts from real time.
 */
export class FramePacer {
  private mean = 1 / 60;
  private owed = 0;

  next(raw: number): number {
    // A real stall: catch up is not wanted, just carry on from here.
    if (raw >= 0.1) {
      this.owed = 0;
      return this.mean;
    }
    this.mean += (raw - this.mean) * 0.08;
    this.owed += raw;
    const dt = Math.min(1 / 20, Math.max(0.002, this.mean + (this.owed - this.mean) * 0.08));
    this.owed -= dt;
    if (Math.abs(this.owed) > 0.1) this.owed = 0;
    return dt;
  }
}
