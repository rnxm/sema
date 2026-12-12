/** Error raised by any SEMA pipeline stage. `start`/`end` are character offsets into the input. */
export class SemaError extends Error {
  /**
   * @param {string} message human-readable diagnostic
   * @param {{start?: number, end?: number, stage?: string}} [where]
   */
  constructor(message, where = {}) {
    super(message);
    this.name = 'SemaError';
    this.start = where.start ?? null;
    this.end = where.end ?? null;
    this.stage = where.stage ?? null;
  }
}
