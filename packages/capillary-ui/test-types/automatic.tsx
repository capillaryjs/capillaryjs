import {AsyncCommand, bindCommand, Emitter} from '@capillaryjs/capillary'
import {
    Button,
    DescriptionItem,
    DescriptionList,
    Layout,
    Panel,
    ProgressBar,
    RadioGroup,
    RouteLink,
    Sidebar,
    SplitPrimary,
    SplitSecondary,
    SplitView,
    Textbox,
    defineRoute,
    live,
} from '../src/index.js'

const label = new Emitter('Save')
const disabled = new Emitter(false)
const disabledReason = disabled.map(value => value ? {reason: 'A save is in progress.'} : false as const)
const inputValue = new Emitter('Ada')
const numericValue = new Emitter(1)
const refresh = new AsyncCommand<void, void>({execute: () => undefined})
const saveName = new AsyncCommand<{name: string}, void>({execute: () => undefined})
const radioOptions = new Emitter([
    ['list', 'List'],
    ['grid', 'Grid'],
] as const)

const automaticTree = (
    <Panel header="Automatic JSX">
        <Button label={label} disabled={live(disabledReason)} />
        <Button label="Refresh" command={refresh} />
        <Button label="Save name" command={bindCommand(saveName, {name: inputValue})} />
        <Textbox valueEmitter={inputValue} />
        <p>{inputValue}</p>
        <input bind:value={inputValue} />
    </Panel>
)

const inputRef: {current: HTMLInputElement | null} = {current: null}
const input = <input aria-label="Name" ref={inputRef} />
const sidebar = <Sidebar header="Requests" ariaLabel="Fallback">Request one</Sidebar>
const details = <DescriptionList><DescriptionItem term="Owner" value="Team" /></DescriptionList>
const layout = <Layout horizontal allocation="flexible" scroll>Content</Layout>
const split = <SplitView>
    <SplitPrimary>Navigation</SplitPrimary>
    <SplitSecondary>Content</SplitSecondary>
</SplitView>
const progress = <ProgressBar label="Refresh" value={2} max={4} />
const overviewRoute = defineRoute('overview')
const routedLink = <RouteLink to={overviewRoute}>Overview</RouteLink>
const liveRadioState = <RadioGroup
    options={radioOptions.get()}
    disabled={live(disabledReason)}
    required={live(disabled)}
/>

// @ts-expect-error Automatic JSX checks intrinsic ref node types.
const invalidInput = <input ref={{current: 'not-an-input'}} />
// @ts-expect-error Disabling a control requires a reason.
const invalidAutomaticTree = <Button disabled />
// @ts-expect-error A disabled state object requires a reason.
const missingDisabledReason = <Button disabled={{}} />
// @ts-expect-error A Button command needs void arguments or an explicit binding.
const invalidButtonCommand = <Button label="Save" command={saveName} />
// @ts-expect-error A declared command owns its activation callback.
const invalidButtonCommandCallback = <Button label="Refresh" command={refresh} onClick={() => {}} />
// @ts-expect-error live() retains the emitter's scalar value type.
const invalidLiveProp = <Button disabled={live(label)} />
// @ts-expect-error bind:value requires a writable string emitter.
const invalidValueBinding = <input bind:value={numericValue} />
// @ts-expect-error bind:checked requires a writable boolean emitter.
const invalidCheckedBinding = <input bind:checked={inputValue} />
// @ts-expect-error RadioGroup options are structural and do not accept live bindings.
const invalidLiveRadioOptions = <RadioGroup options={live(radioOptions)} />
// @ts-expect-error SplitView pane content uses parent-specific region children.
const invalidSplitContentProps = <SplitView primary="Navigation" secondary="Content" />
// @ts-expect-error Layout requires one explicit direction.
const invalidDirectionlessLayout = <Layout>Content</Layout>
// @ts-expect-error Direction modifiers are mutually exclusive.
const invalidDualDirectionLayout = <Layout horizontal vertical>Content</Layout>
// @ts-expect-error SplitView owns pane allocation.
const invalidSplitPaneAllocation = <SplitPrimary allocation="flexible">Content</SplitPrimary>
// @ts-expect-error Panel toolbar content uses a PanelToolbar child.
const invalidPanelToolbarProp = <Panel toolbar={<Button label="Save" />} />
// @ts-expect-error RadioGroup options do not accept a raw emitter either.
const invalidRawRadioOptions = <RadioGroup options={radioOptions} />
// @ts-expect-error RadioGroup labels are not declared live inputs.
const invalidLiveRadioLabel = <RadioGroup label={live(label)} />

void automaticTree
void input
void sidebar
void details
void layout
void split
void progress
void routedLink
void liveRadioState
void invalidInput
void invalidAutomaticTree
void missingDisabledReason
void invalidButtonCommand
void invalidButtonCommandCallback
void invalidLiveProp
void invalidValueBinding
void invalidCheckedBinding
void invalidLiveRadioOptions
void invalidSplitPaneAllocation
void invalidRawRadioOptions
void invalidLiveRadioLabel
