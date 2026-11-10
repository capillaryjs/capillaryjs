import {CapillaryUiApp, TextComparison, compareText} from '../../src/index.js'
import '../../themes/base.css'
import '../../colors/iceblue/colors.css'
import '../../themes/minimal/theme.css'

const before = 'first\nrepeat\nremoved\nrepeat\n' + Array.from({length: 90}, (_, i) => `retained ${i} ${i === 6 ? 'long Unicode 🙂 '.repeat(45) : ''}\n`).join('')
const after = 'first\nrepeat\nadded\nextra\nrepeat\n' + Array.from({length: 90}, (_, i) => `retained ${i} ${i === 6 ? 'long Unicode 🙂 '.repeat(45) : ''}\n`).join('') + '<img src=x onerror="window.comparisonExecuted=true">'
const result = compareText(before, after)
class ComparisonExamples extends CapillaryUiApp {
    protected override renderContent() {
        return <div data-fixture="text-comparison" style={{padding: '1rem', maxInlineSize: '76rem'}}>
            <h1>Bounded text comparison</h1>
            <section aria-label="Unified example">
                <h2>Unequal retained text</h2>
                <TextComparison result={result} label="Example comparison" beforeLabel="Original" afterLabel="Proposed"/>
            </section>
            <section aria-label="Split example section">
                <h2>Repeated lines in split view</h2>
                <TextComparison result={result} label="Split example" beforeLabel="Original" afterLabel="Proposed" initialView="split"/>
            </section>
            <section aria-label="Limited example section">
                <h2>Explicit unsupported comparison</h2>
                <TextComparison result={compareText('before\n', 'after\n', {maxCharacters: 3})}
                    label="Limited example" beforeLabel="Original" afterLabel="Proposed"/>
            </section>
        </div>
    }
    static override dependencies = [TextComparison]
}
ComparisonExamples.new().attachTo(document.querySelector('#app')!)
