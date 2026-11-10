import {TextComparison, compareText} from '../src/index.js'
import type {TextComparisonResult, TextSnapshot} from '../src/index.js'

const before: TextSnapshot = {text: 'repeat\nold\nrepeat\n', complete: true}
const result: TextComparisonResult = compareText(before, 'repeat\nnew\nextra\nrepeat\n')
const unified = <TextComparison result={result} label="Changes" beforeLabel="Original" afterLabel="Proposed"/>
const split = <TextComparison result={result} label="Changes" beforeLabel="Original" afterLabel="Proposed" initialView="split"/>
// @ts-expect-error Comparisons accept retained text, not file paths with filesystem authority.
const files = compareText({path: '/private/file'}, 'text')
// @ts-expect-error Only unified and split views are supported.
const editor = <TextComparison result={result} label="Changes" beforeLabel="Original" afterLabel="Proposed" initialView="editable"/>
void [unified, split, files, editor]
