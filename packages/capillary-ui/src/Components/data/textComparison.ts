/** No I/O or decoding: completeness describes the caller's supplied snapshot. */
export interface TextSnapshot { readonly text: string; readonly complete?: boolean }
export interface TextComparisonLimits {
    readonly maxCharacters: number
    readonly maxLines: number
    readonly maxCells: number
}
/** Hard ceilings; callers can lower these budgets, never raise them. */
export const TEXT_COMPARISON_LIMITS: TextComparisonLimits = Object.freeze({
    maxCharacters: 200_000, maxLines: 2_000, maxCells: 250_000,
})
export type TextLineEnding = 'lf' | 'crlf' | 'cr' | 'none'
export interface TextComparisonLine {
    readonly kind: 'context' | 'addition' | 'deletion'
    readonly beforeLine: number | null
    readonly afterLine: number | null
    readonly text: string
    readonly ending: TextLineEnding
}
export interface TextSnapshotInfo {
    readonly characters: number
    readonly lines: number | null
    readonly finalNewline: boolean | null
}
export type TextComparisonReason = 'incomplete-input' | 'character-limit' | 'line-limit' | 'computation-limit'
interface ComparisonBase {
    readonly before: TextSnapshotInfo
    readonly after: TextSnapshotInfo
    readonly limits: TextComparisonLimits
    readonly rows: readonly TextComparisonLine[]
}
export type TextComparisonResult = ComparisonBase & (
    | {readonly complete: true; readonly reason: null; readonly equal: boolean; readonly additions: number; readonly deletions: number}
    | {readonly complete: false; readonly reason: TextComparisonReason; readonly equal: null; readonly additions: null; readonly deletions: null}
)
interface Line { text: string; ending: TextLineEnding }

function snapshot(value: string | TextSnapshot): TextSnapshot {
    const result = typeof value === 'string' ? {text: value} : value
    if (result == null || typeof result.text !== 'string'
        || (result.complete !== undefined && typeof result.complete !== 'boolean')) {
        throw new TypeError('Text comparison requires text snapshots with optional boolean completeness')
    }
    return result
}
function lines(text: string, limit: number): Line[] | null {
    const result: Line[] = []
    let start = 0
    for (let i = 0; i < text.length; i++) {
        const char = text[i]
        if (char !== '\n' && char !== '\r') continue
        const crlf = char === '\r' && text[i + 1] === '\n'
        result.push({text: text.slice(start, i), ending: crlf ? 'crlf' : char === '\r' ? 'cr' : 'lf'})
        if (result.length > limit) return null
        if (crlf) i++
        start = i + 1
    }
    if (start < text.length) result.push({text: text.slice(start), ending: 'none'})
    return result.length > limit ? null : result
}
function same(a: Line, b: Line): boolean { return a.text === b.text && a.ending === b.ending }

/** Exact, deterministic bounded line comparison. Unavailable never means equal. */
export function compareText(beforeInput: string | TextSnapshot, afterInput: string | TextSnapshot,
    requested: Partial<TextComparisonLimits> = {}): TextComparisonResult {
    const limits = {...TEXT_COMPARISON_LIMITS, ...requested}
    for (const key of Object.keys(TEXT_COMPARISON_LIMITS) as (keyof TextComparisonLimits)[]) {
        if (!Number.isSafeInteger(limits[key]) || limits[key] < 1 || limits[key] > TEXT_COMPARISON_LIMITS[key]) {
            throw new RangeError(`Text comparison ${key} must be a positive integer at most ${TEXT_COMPARISON_LIMITS[key]}`)
        }
    }
    const before = snapshot(beforeInput), after = snapshot(afterInput)
    const info = (text: string, parsed: Line[] | null): TextSnapshotInfo => ({
        characters: text.length, lines: parsed?.length ?? null,
        finalNewline: parsed == null ? null : /[\r\n]$/.test(text),
    })
    let beforeLines: Line[] | null = null, afterLines: Line[] | null = null
    const unavailable = (reason: TextComparisonReason): TextComparisonResult => ({
        complete: false, reason, equal: null, additions: null, deletions: null, rows: [],
        before: info(before.text, beforeLines), after: info(after.text, afterLines), limits,
    })
    if (before.complete === false || after.complete === false) return unavailable('incomplete-input')
    if (before.text.length > limits.maxCharacters || after.text.length > limits.maxCharacters) return unavailable('character-limit')
    beforeLines = lines(before.text, limits.maxLines); afterLines = lines(after.text, limits.maxLines)
    if (beforeLines == null || afterLines == null) return unavailable('line-limit')
    const a = beforeLines, b = afterLines
    let prefix = 0, suffix = 0
    while (prefix < a.length && prefix < b.length && same(a[prefix]!, b[prefix]!)) prefix++
    while (suffix < a.length - prefix && suffix < b.length - prefix
        && same(a[a.length - suffix - 1]!, b[b.length - suffix - 1]!)) suffix++
    const n = a.length - prefix - suffix, m = b.length - prefix - suffix
    if (n > 0 && m > 0 && (n + 1) * (m + 1) > limits.maxCells) return unavailable('computation-limit')
    const rows: TextComparisonLine[] = []
    let ai = 0, bi = 0, additions = 0, deletions = 0
    const context = () => {
        const line = a[ai]!
        rows.push({kind: 'context', beforeLine: ++ai, afterLine: ++bi, ...line})
    }
    const deletion = () => { rows.push({kind: 'deletion', beforeLine: ai + 1, afterLine: null, ...a[ai++]!}); deletions++ }
    const addition = () => { rows.push({kind: 'addition', beforeLine: null, afterLine: bi + 1, ...b[bi++]!}); additions++ }
    while (ai < prefix) context()
    if (n > 0 && m > 0) {
        const width = m + 1, matrix = new Uint32Array((n + 1) * width)
        for (let i = n - 1; i >= 0; i--) {
            for (let j = m - 1; j >= 0; j--) {
                matrix[i * width + j] = same(a[prefix + i]!, b[prefix + j]!)
                    ? matrix[(i + 1) * width + j + 1]! + 1
                    : Math.max(matrix[(i + 1) * width + j]!, matrix[i * width + j + 1]!)
            }
        }
        while (ai < prefix + n && bi < prefix + m) {
            const i = ai - prefix, j = bi - prefix
            if (same(a[ai]!, b[bi]!)) context()
            else if (matrix[(i + 1) * width + j]! >= matrix[i * width + j + 1]!) deletion()
            else addition()
        }
    }
    while (ai < prefix + n) deletion()
    while (bi < prefix + m) addition()
    while (ai < a.length) context()
    return {complete: true, reason: null, equal: before.text === after.text, additions, deletions, rows,
        before: info(before.text, a), after: info(after.text, b), limits}
}
