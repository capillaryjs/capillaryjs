import {TextComparison, compareText} from '@capillaryjs/capillary-ui'
import type {TextComparisonResult, TextSnapshot} from '@capillaryjs/capillary-ui'
const original: TextSnapshot = {text: 'same\nbefore\nsame\n', complete: true}
const result: TextComparisonResult = compareText(original, 'same\nafter\nextra\nsame\n')
const view = <TextComparison result={result} label="Changes" beforeLabel="Original" afterLabel="Proposed" initialView="split"/>
void view
