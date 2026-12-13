/** @jsxRuntime classic */
/** @jsx h */
import {Emitter} from '@capillaryjs/capillary'
import {Button, Panel, RadioGroup, Sidebar, h, live} from '@capillaryjs/capillary-ui'

const tree = <Panel header="Classic"><Button label="Save" /></Panel>
const sidebar = <Sidebar header="Requests">Request one</Sidebar>
const radioOptions = new Emitter([['one', 'One']] as const)
const radioDisabled = new Emitter(false)
const radioAvailability = radioDisabled.map(value => value ? {reason: 'Selection is locked.'} : false as const)
const radio = <RadioGroup
    options={radioOptions.get()}
    disabled={live(radioAvailability)}
    required={live(radioDisabled)}
/>

// @ts-expect-error Packed classic JSX declarations reject invalid props.
const invalid = <Button disabled="yes" />
// @ts-expect-error Packed classic declarations reject live RadioGroup options.
const invalidRadioOptions = <RadioGroup options={live(radioOptions)} />

void tree
void sidebar
void radio
void invalid
void invalidRadioOptions
