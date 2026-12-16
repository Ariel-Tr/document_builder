/** One segment of a data path: an identifier or an array index. `__proto__` is never a segment. */
export const DATA_PATH_SEGMENT_PATTERN = /^(?!__proto__$)(?:[A-Za-z_$][\w$]*|\d+)$/;
