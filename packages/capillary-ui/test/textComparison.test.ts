import assert from 'node:assert/strict'
import {after, afterEach, before, test} from 'node:test'
import {Window} from 'happy-dom'
import {TextComparison, compareText} from '../src/index.js'
import type {TextComparisonResult} from '../src/index.js'

const text = (rows: TextComparisonResult['rows'], side: 'before' | 'after') => rows
    .filter(row => side === 'before' ? row.kind !== 'addition' : row.kind !== 'deletion')
    .map(row => row.text + ({lf: '\n', crlf: '\r\n', cr: '\r', none: ''} as const)[row.ending]).join('')

test('comparison distinguishes empty text, addition, deletion and exact equality', () => {
    const empty = compareText('', '')
    assert.equal(empty.complete, true); assert.equal(empty.equal, true)
    assert.equal(empty.additions, 0); assert.equal(empty.deletions, 0)
    assert.deepEqual(empty.rows, [])
    assert.deepEqual(empty.before, {characters: 0, lines: 0, finalNewline: false})
    const added = compareText('', 'α\n🙂')
    assert.equal(added.equal, false); assert.equal(added.additions, 2); assert.equal(added.deletions, 0)
    assert.deepEqual(added.rows.map(row => [row.kind, row.beforeLine, row.afterLine]),
        [['addition', null, 1], ['addition', null, 2]])
    const deleted = compareText('α\n🙂', '')
    assert.equal(deleted.deletions, 2); assert.equal(deleted.additions, 0)
    assert.equal(text(deleted.rows, 'before'), 'α\n🙂')
    assert.equal(text(added.rows, 'after'), 'α\n🙂')
})

test('insertions and replacements retain correct source line numbers and bounded exact counts', () => {
    const result = compareText('start\nremoved\nrepeat\nend\n', 'start\nadded\nextra\nrepeat\nend\n')
    assert.equal(result.complete, true); assert.equal(result.equal, false)
    assert.equal(result.additions, 2); assert.equal(result.deletions, 1)
    assert.deepEqual(result.rows.map(row => [row.kind, row.beforeLine, row.afterLine, row.text]), [
        ['context', 1, 1, 'start'], ['deletion', 2, null, 'removed'],
        ['addition', null, 2, 'added'], ['addition', null, 3, 'extra'],
        ['context', 3, 4, 'repeat'], ['context', 4, 5, 'end'],
    ])
})

test('line terminators and missing final newline are exact comparison data', () => {
    const normalized = compareText('a\r\nb\r', 'a\nb\n')
    assert.equal(normalized.equal, false)
    assert.equal(normalized.deletions, 2); assert.equal(normalized.additions, 2)
    assert.equal(text(normalized.rows, 'before'), 'a\r\nb\r')
    assert.equal(text(normalized.rows, 'after'), 'a\nb\n')
    assert.equal(normalized.before.finalNewline, true)
    const final = compareText('same', 'same\n')
    assert.equal(final.equal, false); assert.equal(final.deletions, 1); assert.equal(final.additions, 1)
    assert.equal(final.before.finalNewline, false); assert.equal(final.after.finalNewline, true)
    assert.equal(final.rows[0]?.ending, 'none')
    assert.equal(compareText('\n', '\n').rows.length, 1, 'final terminator does not add a phantom line')
})

test('repeated-line comparisons are deterministic, minimal and reconstruct both originals', () => {
    const inputs = ['']
    for (let length = 1; length <= 4; length++) {
        for (let bits = 0; bits < 2 ** length; bits++) {
            inputs.push(Array.from({length}, (_, i) => (bits >> i) & 1 ? 'a\n' : 'b\n').join(''))
        }
    }
    const commonLength = (a: string[], b: string[]): number => {
        if (!a.length || !b.length) return 0
        if (a[0] === b[0]) return 1 + commonLength(a.slice(1), b.slice(1))
        return Math.max(commonLength(a.slice(1), b), commonLength(a, b.slice(1)))
    }
    for (const before of inputs) for (const after of inputs) {
        const result = compareText(before, after)
        assert.deepEqual(compareText(before, after), result)
        assert.equal(result.complete, true)
        assert.equal(text(result.rows, 'before'), before); assert.equal(text(result.rows, 'after'), after)
        const a = before.match(/[^\n]*\n/g) ?? [], b = after.match(/[^\n]*\n/g) ?? []
        const lcs = commonLength(a, b)
        assert.equal(result.deletions, a.length - lcs); assert.equal(result.additions, b.length - lcs)
    }
})

test('input and computation limits disclose unavailable counts instead of reporting equality or zero', () => {
    const cases = [
        compareText('abcd', 'abcd', {maxCharacters: 3}),
        compareText('a\nb\n', 'a\nb\n', {maxLines: 1}),
        compareText('a\nb\nc\n', 'd\ne\nf\n', {maxCells: 4}),
        compareText({text: 'same', complete: false}, 'same'),
    ]
    assert.deepEqual(cases.map(result => result.reason),
        ['character-limit', 'line-limit', 'computation-limit', 'incomplete-input'])
    for (const result of cases) {
        assert.equal(result.complete, false); assert.equal(result.equal, null)
        assert.equal(result.additions, null); assert.equal(result.deletions, null); assert.deepEqual(result.rows, [])
    }
    assert.throws(() => compareText('', '', {maxCells: 0}), RangeError)
    assert.throws(() => compareText('', '', {maxLines: 2001}), RangeError)
    assert.throws(() => compareText('', '', {maxCharacters: Number.POSITIVE_INFINITY}), RangeError)
    assert.throws(() => compareText('', '', {maxCells: 1.5}), RangeError)
})

test('adversarial changed lines stop at the fixed cell budget while common edges avoid unnecessary work', () => {
    const before = Array.from({length: 600}, (_, i) => `before ${i}\n`).join('')
    const after = Array.from({length: 600}, (_, i) => `after ${i}\n`).join('')
    assert.equal(compareText(before, after).reason, 'computation-limit')
    const boundary = compareText(Array.from({length: 499}, (_, i) => `before ${i}\n`).join(''),
        Array.from({length: 499}, (_, i) => `after ${i}\n`).join(''))
    assert.equal(boundary.complete, true, 'exactly 250,000 sentinel-inclusive cells are admitted')
    assert.equal(boundary.additions, 499); assert.equal(boundary.deletions, 499)
    const common = Array.from({length: 1500}, (_, i) => `line ${i}\n`).join('')
    const result = compareText(common + 'old\n', common + 'new\n')
    assert.equal(result.complete, true); assert.equal(result.deletions, 1); assert.equal(result.additions, 1)
    assert.equal(result.rows[1499]?.beforeLine, 1500)
})

let window: Window
before(() => {
    window = new Window({url: 'https://example.test/'})
    Object.assign(globalThis, {window, document: window.document, Node: window.Node, Element: window.Element,
        HTMLElement: window.HTMLElement, Event: window.Event, EventTarget: window.EventTarget,
        MouseEvent: window.MouseEvent, KeyboardEvent: window.KeyboardEvent, DocumentFragment: window.DocumentFragment})
})
afterEach(() => document.body.replaceChildren())
after(() => window.close())

test('comparison renders caller text as inert text and never adds edit controls or live announcements', () => {
    const attack = '<img src=x onerror="globalThis.compromised=true"><script>alert(1)</script>&🙂'
    const comparison = new TextComparison({result: compareText('old\n', attack),
        beforeLabel: '<Before>', afterLabel: '<After>', label: 'Safe example'}).attachTo(document.body)
    const host = comparison.dom as HTMLElement
    assert.equal(host.querySelectorAll('script,img,a,input,textarea,[contenteditable=true],[role=alert],[aria-live]').length, 0)
    assert.match(host.textContent ?? '', /<img src=x/)
    assert.match(host.textContent ?? '', /<Before>/)
    const scroll = host.querySelector<HTMLElement>('[role=region][tabindex="0"]')
    assert.ok(scroll)
    assert.equal(scroll.getAttribute('aria-label'), 'Safe example text')
    assert.equal((globalThis as {compromised?: boolean}).compromised, undefined)
    comparison.destroy()
})
