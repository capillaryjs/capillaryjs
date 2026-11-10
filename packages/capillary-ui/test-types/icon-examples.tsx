import {Button, Icon, Panel, Tab, TabPanel, TreeView} from '@capillaryjs/capillary-ui'
import type {IconName} from '@capillaryjs/capillary-ui'

const recordNames: readonly IconName[] = ['file', 'package', 'code', 'terminal', 'search',
    'check', 'warning', 'info', 'error']
const records = <TreeView label="Files" nodes={[{id: 'notes', label: 'notes.txt', textValue: 'notes.txt'}]}
    renderItem={node => <><Icon name="file" /> <span>{node.label}</span></>} />
const heading = <Panel header={<><Icon name="package" /> Source snapshot</>}>{records}</Panel>
const tabs = <TabPanel label="Views">
    <Tab id="source" label={<><Icon name="code" /> Source</>}>{heading}</Tab>
    <Tab id="output" label={<><Icon name="terminal" /> Output</>}>Read-only output</Tab>
</TabPanel>
const action = <Button icon="search" ariaLabel="Inspect source" appearance="subtle" />
// @ts-expect-error The vocabulary is closed; applications map their roles to generic names.
const unknownName: IconName = 'diagnosis'
// @ts-expect-error Buttons use the same closed icon vocabulary.
const unknownAction = <Button icon="workflow-checkpoint" ariaLabel="Inspect" />
void [recordNames, tabs, action, unknownName, unknownAction]
