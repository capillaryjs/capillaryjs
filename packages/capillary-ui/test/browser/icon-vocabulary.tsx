import {Button, CapillaryUiApp, Icon, Panel, Tab, TabPanel, TreeView} from '../../src/index.js'
import type {IconName} from '../../src/index.js'
import '../../themes/base.css'
import '../../colors/iceblue/colors.css'
import '../../themes/minimal/theme.css'

const names: readonly IconName[] = ['file', 'package', 'code', 'terminal', 'search', 'check', 'warning', 'info', 'error']
class IconVocabularyFixture extends CapillaryUiApp {
    protected override renderContent() {
        return <>
            <h1>Record and status icons</h1>
            <section aria-label="Icon vocabulary">
                {names.map(name => <p><Icon name={name} /> {name}</p>)}
                <span id="scaled-icon" style={{color: '#123456', fontSize: '32px'}}><Icon name="file" /> File</span>
                <Button icon="search" ariaLabel="Inspect source" appearance="subtle" />
                <Button icon="check" ariaLabel="Confirm selection" disabled={{reason: 'This action is unavailable in the preview.'}} />
                <Button icon="terminal" ariaLabel="Read output" busy />
            </section>
            <Panel header={<><Icon name="package" /> Source snapshot</>}>
                <TreeView label="Files" nodes={[{id: 'notes', label: 'notes.txt', textValue: 'notes.txt'}]}
                    renderItem={node => <><Icon name="file" /> <span>{node.label}</span></>} />
            </Panel>
            <TabPanel label="Views">
                <Tab id="source" label={<><Icon name="code" /> Source</>}>Source text</Tab>
                <Tab id="output" label={<><Icon name="terminal" /> Output</>}>Read-only output</Tab>
            </TabPanel>
        </>
    }
    static override dependencies = [Button, Icon, Panel, TreeView, TabPanel]
}
IconVocabularyFixture.new().attachTo(document.querySelector('#app')!)
