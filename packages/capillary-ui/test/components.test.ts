import type {Disabled} from '../src/index.js'
import assert from 'node:assert/strict'
import {after, afterEach, before, describe, test} from 'node:test'
import {Window} from 'happy-dom'

import {AsyncCommand, bindCommand, Emitter, FetchState} from '@capillaryjs/capillary'
import {
    Breadcrumb,
    Button,
    Checkbox,
    ColorPicker,
    Component,
    DeclarativeRegion,
    DescriptionItem,
    DescriptionList,
    Dropdown,
    InfoField,
    InfoPanel,
    FilterMode,
    GroupBox,
    Header,
    Label,
    Layout,
    ListView,
    OptionGroup,
    OptionGroupHeaderEnd,
    Panel,
    PanelToolbar,
    Placeholder,
    ProgressBar,
    QuadCheckbox,
    RadioButton,
    RadioGroup,
    Sidebar,
    SidebarToolbar,
    SplitPrimary,
    SplitSecondary,
    SplitView,
    Tab,
    TabLine,
    TabPanel,
    Textbox,
    ThemePicker,
    Toggle,
    Toolbar,
    TriCheckbox,
    createCapillaryUiRuntime,
    h,
    live,
    readDeclarativeRegions,
} from '../src/index.js'
import type {RadioOption} from '../src/index.js'
import {requiredAt, requiredQuery} from './testUtils.js'

let window: Window

before(() => {
    window = new Window({url: 'https://example.test/'})
    Object.assign(globalThis, {
        window,
        document: window.document,
        Node: window.Node,
        Element: window.Element,
        HTMLElement: window.HTMLElement,
        EventTarget: window.EventTarget,
        Event: window.Event,
        MouseEvent: window.MouseEvent,
        KeyboardEvent: window.KeyboardEvent,
        DocumentFragment: window.DocumentFragment,
    })
})

afterEach(() => {
    document.body.replaceChildren()
    document.head.replaceChildren()
})

after(() => window.close())

describe('action and text controls', () => {
    test('Label keeps native association while supporting live and rich content', () => {
        const text = new Emitter('Search the change register')
        class LabelOwner extends Component {
            render() {
                return h(Label, {htmlFor: 'register-search', text: live(text)})
            }
        }
        LabelOwner.new().attachTo(document.body)
        const label = requiredQuery<HTMLLabelElement>('label')

        assert.equal(label.htmlFor, 'register-search')
        assert.equal(label.textContent, 'Search the change register')
        assert.equal(label.dataset.capComponent, 'label')

        text.set('Search active Meridian changes')
        assert.equal(label.textContent, 'Search active Meridian changes')

        Label.new({
            htmlFor: 'register-search',
            children: h('strong', null, 'A deliberately long native-label description'),
        }).attachTo(document.body)
        assert.equal(requiredAt(document.querySelectorAll<HTMLLabelElement>('label'), 1).innerHTML,
            '<strong data-cap="">A deliberately long native-label description</strong>')
    })

    test('Button uses a fixed host around its native, disableable action', () => {
        let calls = 0
        const button = Button.new({label: 'Save', onClick: () => calls += 1})
            .attachTo(document.body)
        const host = requiredQuery<HTMLElement>('cap-button')
        const element = requiredQuery<HTMLButtonElement>('button', host)

        assert.equal(element.type, 'button')
        assert.equal(host.dataset.capComponent, 'button')
        assert.equal(host.hasAttribute('data-cap'), true)
        assert.equal(host.hasAttribute('data-cap-surface'), false)
        assert.equal(host.hasAttribute('class'), false)
        assert.equal(element.hasAttribute('data-cap-component'), false)
        assert.equal(element.textContent, 'Save')
        element.click()
        assert.equal(calls, 1)

        button.setProps({label: 'Save', disabled: {reason: 'This action is disabled for this test.'}, onClick: () => calls += 1})
        assert.equal(element.disabled, true)
        element.click()
        assert.equal(calls, 1)
    })

    test('Button rejects missing, empty, and whitespace-only reasons at the runtime boundary', () => {
        const button = Button.new({disabled: {reason: 'Select a saved record.'}}).attachTo(document.body)
        try {
            for (const invalid of [true, null, {}, {reason: ''}, {reason: '  \n'}]) {
                assert.throws(() => button.setProps({disabled: invalid as Disabled}), /nonempty reason/)
                assert.equal(requiredQuery<HTMLButtonElement>('button').disabled, true)
            }
        } finally {
            button.destroy()
        }
    })

    test('Button busy state preserves its native node and blocks activation', () => {
        let calls = 0
        const button = Button.new({
            label: 'Refresh',
            busy: true,
            busyLabel: 'Refreshing…',
            onClick: () => calls += 1,
        }).attachTo(document.body)
        const host = requiredQuery<HTMLElement>('cap-button')
        const element = requiredQuery<HTMLButtonElement>('button', host)
        assert.equal(element.disabled, true)
        assert.equal(element.getAttribute('aria-busy'), 'true')
        assert.equal(element.textContent, 'Refresh', 'brief pending work keeps the ordinary label')
        element.click()
        assert.equal(calls, 0)

        button.setProps({
            label: 'Refresh',
            busy: true,
            error: new Error('Refresh failed'),
            onClick: () => calls += 1,
        })
        assert.equal(element.getAttribute('aria-invalid'), 'true')
        assert.equal(element.getAttribute('aria-describedby'),
            requiredQuery<HTMLElement>('cap-error[role="alert"]', host).id)
        assert.equal(requiredQuery('cap-erroricon', host).getAttribute('aria-hidden'), 'true')
        assert.equal(requiredQuery('cap-errortext', host).textContent, 'Refresh failed')

        button.setProps({label: 'Refresh', onClick: () => calls += 1})
        assert.equal(requiredQuery('button', host), element)
        assert.equal(element.disabled, false)
        assert.equal(element.hasAttribute('aria-busy'), false)
        element.click()
        assert.equal(calls, 1)
    })

    test('Button invokes direct and bound commands with automatic busy state', async () => {
        let directRuns = 0
        let release!: () => void
        const direct = new AsyncCommand<void, void>({
            execute: () => new Promise<void>((resolve) => {
                directRuns += 1
                release = resolve
            }),
        })
        Button.new({label: 'Refresh', command: direct, busyLabel: 'Refreshing…'})
            .attachTo(document.body)
        const button = requiredQuery<HTMLButtonElement>('button')
        button.click()
        await Promise.resolve()
        assert.equal(directRuns, 1)
        assert.equal(button.disabled, true)
        assert.equal(button.textContent, 'Refresh', 'command feedback uses the shared visual delay')
        release()
        await Promise.resolve()
        await Promise.resolve()
        assert.equal(button.disabled, false)

        document.body.replaceChildren()
        const draft = new Emitter('first')
        const received: string[] = []
        const save = new AsyncCommand<{draft: string}, void>({
            execute: ({draft: value}) => { received.push(value) },
        })
        Button.new({label: 'Save', command: bindCommand(save, {draft})}).attachTo(document.body)
        draft.set('second')
        requiredQuery<HTMLButtonElement>('button').click()
        await Promise.resolve()
        assert.deepEqual(received, ['second'])
        direct.dispose()
        save.dispose()
        draft.dispose()
    })

    test('command controls present or explicitly report invocation failures', async () => {
        const command = new AsyncCommand<{draft: string}, void>({execute: () => undefined})
        const reports: unknown[] = []
        const broken = bindCommand(command, () => {
            throw new Error('Draft is unavailable')
        })
        const button = Button.new({
            label: 'Save',
            command: broken,
            onCommandInvocationError: (error) => reports.push(error),
        }).attachTo(document.body)
        requiredQuery<HTMLButtonElement>('button').click()
        await Promise.resolve()
        assert.equal((reports[0] as Error).message, 'Draft is unavailable')
        assert.equal(requiredQuery<HTMLElement>('cap-error[role="alert"]', button.dom as Element)
            .getAttribute('aria-label'), 'Draft is unavailable')

        button.setProps({
            label: 'Save',
            command: broken,
            commandErrors: 'external',
            onCommandInvocationError: (error) => reports.push(error),
        })
        assert.equal(button.dom instanceof Element
            ? button.dom.querySelector('cap-error[role="alert"]') : null, null)
        const noArguments = new AsyncCommand<void, void>({execute: () => undefined})
        assert.throws(() => Button.new({label: 'Save', command: noArguments, commandErrors: 'external'}),
            /requires onCommandInvocationError/)
        command.dispose()
        noArguments.dispose()
    })

    test('Toolbar supplies role, name, orientation, and children', () => {
        Toolbar.new({
            label: 'Document actions',
            orientation: 'vertical',
            children: [h(Button, {label: 'Save'})],
        }).attachTo(document.body)

        const toolbar = requiredQuery<HTMLElement>('[role="toolbar"]')
        assert.equal(toolbar.localName, 'cap-toolbar')
        assert.equal(toolbar.className, '')
        assert.equal(toolbar.getAttribute('aria-label'), 'Document actions')
        assert.equal(toolbar.getAttribute('aria-orientation'), 'vertical')
        assert.equal(toolbar.hasAttribute('data-orientation'), false)
        assert.equal(toolbar.querySelector('div'), null)
        assert.equal(requiredQuery('button', toolbar).textContent, 'Save')
    })

    test('Textbox supports internal state, callbacks, labels, and errors', () => {
        const inputs: string[] = []
        const changes: string[] = []
        const textbox = Textbox.new({
            label: 'Name',
            defaultValue: 'Ada',
            required: true,
            error: 'Use a full name',
            onInput: (value) => inputs.push(value),
            onChange: (value) => changes.push(value),
        }).attachTo(document.body)
        const input = requiredQuery<HTMLInputElement>('input')
        const label = requiredQuery<HTMLLabelElement>('label')

        assert.equal(input.parentElement?.localName, 'cap-textbox')
        assert.equal(input.parentElement?.hasAttribute('data-disabled'), false)
        assert.equal(input.parentElement?.hasAttribute('data-required'), false)
        assert.equal(input.parentElement?.hasAttribute('data-error'), false)
        assert.equal(label.htmlFor, input.id)
        assert.equal(input.value, 'Ada')
        assert.equal(input.required, true)
        assert.equal(input.getAttribute('aria-invalid'), 'true')
        assert.equal(input.parentElement?.hasAttribute('data-error'), false)
        assert.equal(
            input.getAttribute('aria-describedby'),
            requiredQuery<HTMLElement>('[role="alert"]').id,
        )

        input.value = 'Ada Lovelace'
        input.dispatchEvent(new Event('input', {bubbles: true}))
        assert.equal(textbox.valueEmitter.get(), 'Ada Lovelace')
        assert.deepEqual(inputs, ['Ada Lovelace'])
        assert.deepEqual(changes, [])

        input.dispatchEvent(new Event('change', {bubbles: true}))
        assert.deepEqual(changes, ['Ada Lovelace'])
    })

    test('Textbox follows an external emitter and releases it on destroy', () => {
        const valueEmitter = new Emitter('first')
        const textbox = Textbox.new({label: 'Value', valueEmitter})
            .attachTo(document.body)
        const input = requiredQuery<HTMLInputElement>('input')

        valueEmitter.set('second')
        assert.equal(input.value, 'second')
        assert.equal(valueEmitter.subscriberCount, 1)
        textbox.destroy()
        assert.equal(valueEmitter.subscriberCount, 0)
    })

    test('Textbox forwards native input modes and live availability', () => {
        const value = new Emitter('CR-104')
        const disabled = new Emitter<Disabled>(false)
        const required = new Emitter(false)
        const readOnly = new Emitter(false)
        const busy = new Emitter(false)
        const error = new Emitter<string | null>(null)
        class TextboxOwner extends Component {
            render() {
                return h(Textbox, {
                    label: 'Search changes',
                    valueEmitter: value,
                    type: 'search',
                    placeholder: 'Search by title or change ID',
                    minLength: 2,
                    maxLength: 80,
                    pattern: '[A-Za-z0-9 -]*',
                    autoComplete: 'off',
                    inputMode: 'search',
                    disabled: live(disabled),
                    required: live(required),
                    readOnly: live(readOnly),
                    busy: live(busy),
                    error: live(error),
                })
            }
        }
        TextboxOwner.new().attachTo(document.body)
        const input = requiredQuery<HTMLInputElement>('input')

        assert.equal(input.type, 'search')
        assert.equal(input.placeholder, 'Search by title or change ID')
        assert.equal(input.getAttribute('minlength'), '2')
        assert.equal(input.getAttribute('maxlength'), '80')
        assert.equal(input.pattern, '[A-Za-z0-9 -]*')
        assert.equal(input.getAttribute('autocomplete'), 'off')
        assert.equal(input.getAttribute('inputmode'), 'search')
        value.set('A deliberately very long external Meridian search value')
        assert.equal(input.value, 'A deliberately very long external Meridian search value')
        value.setWithState(value.get(), FetchState.Loading)
        assert.equal(input.value, 'A deliberately very long external Meridian search value')
        assert.equal(input.parentElement?.hasAttribute('data-loading'), false)

        busy.set(true)
        assert.equal(input.getAttribute('aria-busy'), 'true')

        disabled.set({reason: 'This control is disabled for this test.'})
        required.set(true)
        readOnly.set(true)
        error.set('Search is temporarily unavailable')
        assert.equal(input.disabled, true)
        assert.equal(input.required, true)
        assert.equal(input.readOnly, true)
        assert.equal(input.getAttribute('aria-invalid'), 'true')
        assert.equal(requiredQuery<HTMLElement>('[role="alert"]').textContent,
            'Search is temporarily unavailable')
    })
})

describe('choice controls', () => {
    test('theme and color pickers update independent stylesheet links', () => {
        const theme = new Emitter('minimal')
        const colors = new Emitter('iceblue')
        ThemePicker.new({label: 'Theme', valueEmitter: theme}).attachTo(document.body)
        ColorPicker.new({label: 'Colors', valueEmitter: colors}).attachTo(document.body)

        assert.equal(document.querySelectorAll('select').length, 2)
        assert.ok([...document.querySelectorAll('.cap-theme-picker, .cap-colors-picker')]
            .every((picker) => picker.querySelector(':scope > cap-selectshell > select') != null))
        assert.ok([...document.querySelectorAll('.cap-theme-picker, .cap-colors-picker')]
            .every((picker) => !picker.hasAttribute('data-kind') && !picker.hasAttribute('data-disabled')))
        assert.equal(document.documentElement.dataset.theme, 'minimal')
        assert.equal(document.documentElement.dataset.color, 'iceblue')
        assert.equal(document.head.querySelectorAll('link[data-cap-stylesheet]').length, 2)

        theme.set('shiny')
        colors.set('purple')
        assert.equal(document.documentElement.dataset.theme, 'shiny')
        assert.equal(document.documentElement.dataset.color, 'purple')
        assert.equal(
            document.head.querySelector<HTMLLinkElement>(
                'link[data-cap-stylesheet="theme"]',
            )?.dataset.capSelection,
            'shiny',
        )
    })

    test('Dropdown tracks options, typed values, and external updates', () => {
        const options = new Emitter([
            {value: 1, label: 'One'},
            {value: 2, label: 'Two'},
        ])
        const value = new Emitter(1)
        const changes: number[] = []
        Dropdown.new({
            label: 'Number',
            options,
            valueEmitter: value,
            onChange: (next) => {
                if (typeof next !== 'number') throw new TypeError('Expected a numeric option')
                changes.push(next)
            },
        }).attachTo(document.body)
        const select = requiredQuery<HTMLSelectElement>('select')

        assert.equal(select.parentElement?.localName, 'cap-selectshell')
        assert.equal(select.parentElement?.parentElement?.localName, 'cap-dropdown')
        assert.equal(select.parentElement?.parentElement?.hasAttribute('data-disabled'), false)
        assert.equal(select.parentElement?.parentElement?.hasAttribute('data-required'), false)
        assert.equal(select.parentElement?.parentElement?.hasAttribute('data-error'), false)
        assert.equal(select.value, '1')
        select.value = '2'
        select.dispatchEvent(new Event('change', {bubbles: true}))
        assert.equal(value.get(), 2)
        assert.deepEqual(changes, [2])

        options.set([{value: 2, label: 'Second'}])
        assert.equal(select.options.length, 1)
        assert.equal(requiredAt(select.options, 0).textContent, 'Second')
    })

    test('value controls run commands only for changed committed user values', async () => {
        const selected: number[] = []
        const selectCommand = new AsyncCommand<number, void>({
            execute: (value) => { selected.push(value) },
        })
        Dropdown.new({
            label: 'Priority',
            options: [{value: 1, label: 'Low'}, {value: 2, label: 'High'}],
            value: 1,
            changeCommand: selectCommand,
        }).attachTo(document.body)
        const select = requiredQuery<HTMLSelectElement>('select')
        select.value = '2'
        select.dispatchEvent(new Event('change', {bubbles: true}))
        await Promise.resolve()
        assert.deepEqual(selected, [2])
        select.dispatchEvent(new Event('change', {bubbles: true}))
        await Promise.resolve()
        assert.deepEqual(selected, [2])

        document.body.replaceChildren()
        const names: string[] = []
        const saveName = new AsyncCommand<string, void>({
            execute: (value) => { names.push(value) },
        })
        Textbox.new({label: 'Name', value: 'Before', changeCommand: saveName})
            .attachTo(document.body)
        const input = requiredQuery<HTMLInputElement>('input')
        input.value = 'After'
        input.dispatchEvent(new Event('input', {bubbles: true}))
        input.dispatchEvent(new Event('change', {bubbles: true}))
        await Promise.resolve()
        assert.deepEqual(names, ['After'])
        input.dispatchEvent(new Event('change', {bubbles: true}))
        await Promise.resolve()
        assert.deepEqual(names, ['After'])
        selectCommand.dispose()
        saveName.dispose()
    })

    test('Dropdown uses its native select for live availability and validation', () => {
        const value = new Emitter('all')
        const disabled = new Emitter<Disabled>(false)
        const required = new Emitter(false)
        const readOnly = new Emitter(false)
        const error = new Emitter<string | null>(null)
        class DropdownOwner extends Component {
            render() {
                return h(Dropdown, {
                    label: 'Risk focus',
                    valueEmitter: value,
                    options: [
                        {value: 'all', label: 'All risks'},
                        {value: 'Critical', label: 'Critical'},
                    ],
                    disabled: live(disabled),
                    required: live(required),
                    readOnly: live(readOnly),
                    error: live(error),
                })
            }
        }
        DropdownOwner.new().attachTo(document.body)
        const host = requiredQuery<HTMLElement>('cap-dropdown')
        const select = requiredQuery<HTMLSelectElement>('select', host)

        assert.equal(host.querySelector('div, .selectshell'), null)
        assert.equal(host.hasAttribute('data-disabled'), false)
        assert.equal(host.hasAttribute('data-required'), false)
        assert.equal(host.hasAttribute('data-error'), false)
        assert.equal(select.disabled, false)
        assert.equal(select.required, false)

        readOnly.set(true)
        assert.equal(select.disabled, false)
        assert.equal(select.getAttribute('aria-readonly'), 'true')
        select.value = 'Critical'
        select.dispatchEvent(new Event('change', {bubbles: true}))
        assert.equal(value.get(), 'all')
        assert.equal(select.value, 'all')

        disabled.set({reason: 'This control is disabled for this test.'})
        required.set(true)
        error.set('Choose a permitted risk focus')
        value.set('Critical')

        assert.equal(select.disabled, true)
        assert.equal(select.required, true)
        assert.equal(select.value, 'Critical')
        assert.equal(select.getAttribute('aria-invalid'), 'true')
        const alert = requiredQuery<HTMLElement>('[role="alert"]', host)
        assert.equal(select.getAttribute('aria-describedby'), alert.id)
        assert.equal(alert.textContent, 'Choose a permitted risk focus')
    })

    test('read-only choice controls preserve their current value without becoming disabled', () => {
        const dropdownValue = new Emitter('all')
        let dropdownChanges = 0
        Dropdown.new({
            label: 'Risk',
            options: [{value: 'all', label: 'All'}, {value: 'critical', label: 'Critical'}],
            valueEmitter: dropdownValue,
            readOnly: true,
            onChange: () => dropdownChanges += 1,
        }).attachTo(document.body)
        const select = requiredQuery<HTMLSelectElement>('select')
        assert.equal(select.disabled, false)
        assert.equal(select.getAttribute('aria-readonly'), 'true')
        select.value = 'critical'
        select.dispatchEvent(new Event('change', {bubbles: true}))
        assert.equal(dropdownValue.get(), 'all')
        assert.equal(select.value, 'all')
        assert.equal(dropdownChanges, 0)

        document.body.replaceChildren()
        const checkbox = Checkbox.new({label: 'Archived', readOnly: true})
            .attachTo(document.body)
        const checkboxInput = requiredQuery<HTMLInputElement>('input[type="checkbox"]')
        checkboxInput.checked = true
        checkboxInput.dispatchEvent(new Event('change', {bubbles: true}))
        assert.equal(checkboxInput.getAttribute('aria-readonly'), 'true')
        assert.equal(checkbox.valueEmitter.get(), FilterMode.Neutral)
        assert.equal(checkboxInput.checked, false)

        document.body.replaceChildren()
        let radioChanges = 0
        RadioButton.new({
            label: 'Enabled',
            name: 'setting',
            value: 'enabled',
            checked: false,
            readOnly: true,
            onChange: () => radioChanges += 1,
        }).attachTo(document.body)
        const radioInput = requiredQuery<HTMLInputElement>('input[type="radio"]')
        radioInput.click()
        assert.equal(radioInput.getAttribute('aria-readonly'), 'true')
        assert.equal(radioInput.checked, false)
        assert.equal(radioChanges, 0)

        document.body.replaceChildren()
        const radioValue = new Emitter('list')
        RadioGroup.new({
            label: 'View',
            options: [['list', 'List'], ['grid', 'Grid']],
            valueEmitter: radioValue,
            readOnly: true,
        }).attachTo(document.body)
        const fieldset = requiredQuery<HTMLFieldSetElement>('fieldset')
        const radios = [...fieldset.querySelectorAll<HTMLInputElement>('input[type="radio"]')]
        const gridRadio = requiredAt(radios, 1)
        gridRadio.checked = true
        gridRadio.dispatchEvent(new Event('change', {bubbles: true}))
        assert.equal(fieldset.disabled, false)
        assert.equal(fieldset.getAttribute('aria-readonly'), 'true')
        assert.equal(radioValue.get(), 'list')
        assert.equal(requiredAt(radios, 0).checked, true)
        assert.equal(gridRadio.checked, false)

        document.body.replaceChildren()
        const toggleValue = new Emitter('list')
        Toggle.new({
            label: 'View',
            options: [['list', 'List'], ['grid', 'Grid']],
            valueEmitter: toggleValue,
            readOnly: true,
        }).attachTo(document.body)
        const options = requiredQuery<HTMLElement>('cap-options')
        const toggleRadios = [...options.querySelectorAll<HTMLButtonElement>('[role="radio"]')]
        requiredAt(toggleRadios, 1).click()
        assert.equal(options.getAttribute('aria-readonly'), 'true')
        assert.equal(toggleValue.get(), 'list')
        assert.equal(requiredAt(toggleRadios, 0).getAttribute('aria-checked'), 'true')
    })

    test('Dropdown retains an empty selection when required becomes live', () => {
        const value = new Emitter('')
        const required = new Emitter(false)
        class DropdownOwner extends Component {
            render() {
                return h(Dropdown, {
                    label: 'Risk focus',
                    valueEmitter: value,
                    options: [{value: 'all', label: 'All risks'}],
                    required: live(required),
                })
            }
        }
        DropdownOwner.new().attachTo(document.body)
        const select = requiredQuery<HTMLSelectElement>('select')

        assert.equal(select.value, '')
        required.set(true)
        assert.equal(select.value, '', 'required must not select the first real option')
        assert.equal(select.validity.valueMissing, true)
    })

    test('Dropdown derives busy and error feedback from a caller-owned options source', () => {
        const options = new Emitter<readonly {value: string; label: string}[], Error>([], {
            fetchState: FetchState.Initial,
        })
        Dropdown.new({label: 'Service', options}).attachTo(document.body)
        const select = requiredQuery<HTMLSelectElement>('select')

        assert.equal(select.getAttribute('aria-busy'), 'true')
        assert.equal(select.getAttribute('aria-invalid'), null)

        options.setWithState([{value: 'api', label: 'API'}], FetchState.Loading)
        assert.equal(select.getAttribute('aria-busy'), 'true')
        assert.equal(select.querySelectorAll('option[value="api"]').length, 1)

        options.setWithState(
            [{value: 'api', label: 'API'}],
            FetchState.Error,
            new Error('Options unavailable'),
        )
        assert.equal(select.getAttribute('aria-busy'), null)
        assert.equal(select.getAttribute('aria-invalid'), 'true')
        assert.equal(requiredQuery('cap-error[role="alert"]').textContent, 'Options unavailable')

        options.setWithState([{value: 'api', label: 'API'}], FetchState.Error, null)
        assert.equal(requiredQuery('cap-error[role="alert"]').textContent,
            'Unable to load options')
    })

    test('Toggle is a keyboard-operable radio group', () => {
        const value = new Emitter('a')
        const toggle = Toggle.new({
            label: 'Mode',
            options: [['a', 'Alpha'], ['b', 'Beta'], ['c', 'Gamma']],
            valueEmitter: value,
        }).attachTo(document.body)
        const radios = [...document.querySelectorAll<HTMLElement>('[role="radio"]')]

        const host = requiredQuery<HTMLElement>('cap-toggle')
        const label = requiredQuery<HTMLElement>('cap-label', host)
        const radiogroup = requiredQuery<HTMLElement>('cap-options[role="radiogroup"]', host)
        assert.equal(host.dataset.capComponent, 'toggle')
        assert.equal(host.id.startsWith('cap-toggle-'), true)
        assert.equal(label.textContent, 'Mode')
        assert.equal(radiogroup.getAttribute('aria-labelledby'), label.id)
        assert.equal(host.querySelector('fieldset, div'), null)
        assert.equal(host.querySelector('[data-part]'), null)
        assert.deepEqual(radios.map((node) => node.getAttribute('aria-checked')),
            ['true', 'false', 'false'])
        requiredAt(radios, 0).focus()
        requiredAt(radios, 0).dispatchEvent(new KeyboardEvent('keydown', {
            key: 'ArrowRight',
            bubbles: true,
        }))
        assert.equal(value.get(), 'b')
        assert.equal(document.activeElement, requiredAt(radios, 1))
        assert.equal(requiredAt(radios, 1).getAttribute('aria-checked'), 'true')
        value.set('c')
        assert.equal(requiredAt(radios, 2).getAttribute('aria-checked'), 'true')
        toggle.setProps({
            label: 'Mode',
            options: [['d', 'Delta'], ['e', 'Epsilon']],
            valueEmitter: value,
        })
        const replacedRadios = [...document.querySelectorAll<HTMLElement>('[role="radio"]')]
        assert.equal(value.get(), 'd')
        assert.deepEqual(replacedRadios.map((node) => node.getAttribute('aria-checked')),
            ['true', 'false'])
        toggle.destroy()
    })

    test('Toggle follows live availability and validation state through native semantics', () => {
        const disabled = new Emitter<Disabled>(false)
        const required = new Emitter(false)
        const readOnly = new Emitter(false)
        const busy = new Emitter(false)
        const error = new Emitter<unknown>(null)
        class ToggleOwner extends Component {
            render() {
                return h(Toggle, {
                    label: 'Status focus',
                    options: [['all', 'All'], ['active', 'Active']],
                    disabled: live(disabled),
                    required: live(required),
                    readOnly: live(readOnly),
                    busy: live(busy),
                    error: live(error),
                })
            }
        }
        ToggleOwner.new().attachTo(document.body)

        const host = requiredQuery<HTMLElement>('cap-toggle')
        const radiogroup = requiredQuery<HTMLElement>('cap-options[role="radiogroup"]', host)
        const radios = [...host.querySelectorAll<HTMLButtonElement>('[role="radio"]')]
        assert.equal(host.hasAttribute('data-disabled'), false)
        assert.equal(host.hasAttribute('data-error'), false)
        assert.equal(radiogroup.getAttribute('aria-required'), null)

        readOnly.set(true)
        assert.equal(radiogroup.getAttribute('aria-readonly'), 'true')
        assert.equal(radios.every((radio) => !radio.disabled), true)

        disabled.set({reason: 'This control is disabled for this test.'})
        required.set(true)
        busy.set(true)
        error.set('Choose a status')
        assert.equal(radiogroup.getAttribute('aria-required'), 'true')
        assert.equal(radiogroup.getAttribute('aria-busy'), 'true')
        assert.equal(radiogroup.getAttribute('aria-invalid'), 'true')
        assert.equal(radios.every((radio) => radio.disabled), true)
        assert.equal(requiredQuery<HTMLElement>('cap-error[role="alert"]', host).textContent,
            'Choose a status')
    })

    test('RadioGroup renders native grouped radio inputs', () => {
        const value = new Emitter('list')
        const group = RadioGroup.new({
            label: 'View',
            options: [['list', 'List'], ['grid', 'Grid']],
            valueEmitter: value,
        }).attachTo(document.body)
        const radios = [...document.querySelectorAll<HTMLInputElement>('input[type="radio"]')]

        assert.equal(requiredQuery('cap-radiogroup').dataset.capComponent, 'radio-group')
        assert.equal(radios.length, 2)
        assert.equal(radios[0]?.checked, true)
        assert.equal(radios[0]?.name, radios[1]?.name)
        const fieldset = requiredQuery<HTMLFieldSetElement>('fieldset')
        assert.equal(requiredQuery('legend', fieldset).textContent, 'View')
        assert.equal(fieldset.querySelector(':scope > div, [role="radiogroup"], [data-part]'), null)
        assert.equal(requiredQuery('cap-radiobutton', fieldset).localName, 'cap-radiobutton')

        requiredAt(radios, 1).checked = true
        requiredAt(radios, 1).dispatchEvent(new Event('change', {bubbles: true}))
        assert.equal(value.get(), 'grid')
        assert.equal(requiredAt(radios, 1).checked, true)
        group.destroy()
    })

    test('RadioGroup binds only its declared live boolean props', () => {
        const disabled = new Emitter<Disabled>(false)
        const required = new Emitter(false)
        const readOnly = new Emitter(false)
        const busy = new Emitter(false)
        const error = new Emitter<unknown>(null)
        let parentRenders = 0

        class RadioOwner extends Component {
            render() {
                parentRenders += 1
                return h(RadioGroup, {
                    label: 'View',
                    options: [['list', 'List'], ['grid', 'Grid']],
                    disabled: live(disabled),
                    required: live(required),
                    readOnly: live(readOnly),
                    busy: live(busy),
                    error: live(error),
                })
            }
        }

        const owner = RadioOwner.new().attachTo(document.body)
        const host = requiredQuery<HTMLElement>('cap-radiogroup')
        const fieldset = requiredQuery<HTMLFieldSetElement>('fieldset')
        const inputs = [...document.querySelectorAll<HTMLInputElement>('input[type="radio"]')]

        assert.equal(parentRenders, 1)
        assert.equal(host.hasAttribute('data-disabled'), false)
        assert.equal(host.hasAttribute('data-required'), false)
        assert.equal(host.hasAttribute('data-error'), false)
        assert.equal(fieldset.disabled, false)
        assert.equal(fieldset.getAttribute('aria-required'), null)

        readOnly.set(true)
        assert.equal(fieldset.getAttribute('aria-readonly'), 'true')
        assert.equal(fieldset.disabled, false)

        disabled.set({reason: 'This control is disabled for this test.'})
        required.set(true)
        busy.set(true)
        error.set('Choose a view')

        assert.equal(parentRenders, 1)
        assert.equal(host.hasAttribute('data-disabled'), false)
        assert.equal(host.hasAttribute('data-required'), false)
        assert.equal(host.hasAttribute('data-error'), false)
        assert.equal(fieldset.disabled, true)
        assert.equal(fieldset.getAttribute('aria-required'), 'true')
        assert.equal(fieldset.getAttribute('aria-busy'), 'true')
        assert.equal(fieldset.getAttribute('aria-invalid'), 'true')
        const alert = requiredQuery<HTMLElement>('[role="alert"]')
        assert.equal(fieldset.getAttribute('aria-describedby'), alert.id)
        assert.match(alert.textContent ?? '', /Choose a view/)
        assert.ok(inputs.every(input => input.required))

        owner.destroy()
        assert.equal(disabled.subscriberCount, 0)
        assert.equal(required.subscriberCount, 0)
        assert.equal(busy.subscriberCount, 0)
        assert.equal(error.subscriberCount, 0)
    })

    test('RadioGroup rejects a live options binding at runtime', () => {
        const options = new Emitter([
            ['list', 'List'],
            ['grid', 'Grid'],
        ] as const)

        class InvalidRadioOwner extends Component {
            render() {
                return h(RadioGroup, {
                    options: live(options),
                } as never)
            }
        }

        const owner = new InvalidRadioOwner()
        assert.throws(
            () => owner.mount(),
            /RadioGroup prop "options" does not support live\(\)/,
        )
        owner.destroy()
        assert.equal(options.subscriberCount, 0)
    })

    test('an owner can explicitly rerender RadioGroup with changing options', () => {
        const options = new Emitter<readonly RadioOption[]>([
            ['list', 'List'],
            ['grid', 'Grid'],
        ])
        let ownerRenders = 0

        class RadioOwner extends Component {
            render() {
                ownerRenders += 1
                return h(RadioGroup, {
                    label: 'View',
                    options: this.read(options),
                })
            }
        }

        const owner = RadioOwner.new().attachTo(document.body)
        assert.equal(ownerRenders, 1)
        assert.deepEqual(
            [...document.querySelectorAll('cap-radiobutton')]
                .map(({textContent}) => textContent),
            ['List', 'Grid'],
        )

        options.set([['cards', 'Cards']])

        assert.equal(ownerRenders, 2)
        assert.deepEqual(
            [...document.querySelectorAll('cap-radiobutton')]
                .map(({textContent}) => textContent),
            ['Cards'],
        )
        assert.equal(requiredQuery<HTMLInputElement>('input[type="radio"]').checked, true)

        owner.destroy()
        assert.equal(options.subscriberCount, 0)
    })

    test('RadioButton exposes a native standalone input', () => {
        const radio = RadioButton.new({label: 'Enabled', name: 'setting', value: 'enabled'})
            .attachTo(document.body)
        const input = requiredQuery<HTMLInputElement>('input[type="radio"]')
        const host = requiredQuery<HTMLElement>('cap-radiobutton')

        assert.equal(input.name, 'setting')
        assert.equal(input.value, 'enabled')
        assert.equal(input.parentElement?.parentElement?.localName, 'cap-radiobutton')
        assert.equal(input.nextElementSibling?.localName, 'cap-checkshell')
        assert.equal(host.querySelector('div, span, [data-disabled], [data-required], [data-error]'), null)
        radio.destroy()
    })

    test('Checkbox variants expose semantic state and keyboard cycling', () => {
        const basic = Checkbox.new({label: 'Basic', required: true}).attachTo(document.body)
        const control = requiredQuery<HTMLInputElement>('input[type="checkbox"]')
        const host = requiredQuery<HTMLElement>('cap-checkbox')
        assert.equal(host.dataset.capComponent, 'check-box')
        assert.equal(control.closest('cap-checkbox'), host)
        assert.equal(control.nextElementSibling?.localName, 'cap-checkshell')
        assert.equal(control.nextElementSibling?.textContent, '')
        assert.equal(host.querySelector('div, span, [data-state]'), null)
        assert.equal(host.hasAttribute('data-disabled'), false)
        assert.equal(host.hasAttribute('data-required'), false)
        assert.equal(host.hasAttribute('data-error'), false)
        assert.equal(host.dataset.state, 'neutral')
        assert.equal(control.required, true, 'two-state checkbox supports native required validity')
        assert.equal(control.validity.valueMissing, true, 'unchecked required checkbox is empty')
        assert.equal(basic.valueEmitter.get(), FilterMode.Neutral)
        control.dispatchEvent(new Event('change', {bubbles: true}))
        assert.equal(basic.valueEmitter.get(), FilterMode.Prefer)
        assert.equal(control.checked, true)
        assert.equal(control.nextElementSibling?.textContent, '✓')
        assert.equal(host.dataset.state, 'prefer')
        assert.equal(control.getAttribute('aria-label'), 'Basic: prefer')
        assert.match(control.closest('label')?.textContent ?? '', /Basic/)

        basic.setProps({label: 'Basic', busy: true, error: 'Selection unavailable'})
        assert.equal(control.getAttribute('aria-busy'), 'true')
        assert.equal(control.getAttribute('aria-invalid'), 'true')
        assert.equal(requiredQuery('cap-error[role="alert"]').textContent,
            'Selection unavailable')

        basic.destroy()
        document.body.replaceChildren()
        const tri = TriCheckbox.new({label: 'Tri', required: true}).attachTo(document.body)
        assert.equal(requiredQuery('cap-tricheckbox').dataset.capComponent, 'tricheckbox')
        assert.equal(requiredQuery<HTMLInputElement>('input[type="checkbox"]').required, false,
            'multi-state checkbox has no native required value')
        assert.equal(tri.valueEmitter.get(), FilterMode.Neutral)
        requiredQuery<HTMLInputElement>('input[type="checkbox"]').dispatchEvent(
            new KeyboardEvent('keydown', {key: 'ArrowLeft', bubbles: true}),
        )
        assert.equal(tri.valueEmitter.get(), FilterMode.Deny)

        tri.destroy()
        document.body.replaceChildren()
        const quad = QuadCheckbox.new({label: 'Quad'}).attachTo(document.body)
        assert.equal(requiredQuery('cap-quadcheckbox').dataset.capComponent, 'quadcheckbox')
        const quadControl = requiredQuery<HTMLInputElement>('input[type="checkbox"]')
        const nativeClick = () => {
            quadControl.checked = !quadControl.checked
            quadControl.dispatchEvent(new Event('change', {bubbles: true}))
        }
        nativeClick()
        assert.equal(quad.valueEmitter.get(), FilterMode.Prefer)
        assert.equal(quadControl.checked, true)
        nativeClick()
        assert.equal(quad.valueEmitter.get(), FilterMode.Require)
        assert.equal(quadControl.checked, true)
        nativeClick()
        assert.equal(quad.valueEmitter.get(), FilterMode.Deny)
        assert.equal(quadControl.checked, false)
        nativeClick()
        assert.equal(quad.valueEmitter.get(), FilterMode.Neutral)
        assert.equal(quadControl.checked, false)
        quadControl.dispatchEvent(new KeyboardEvent('keydown', {key: 'ArrowLeft', bubbles: true}))
        assert.equal(quad.valueEmitter.get(), FilterMode.Deny)
        assert.equal(quadControl.checked, false)
    })
})

describe('layout controls', () => {
    test('Placeholder renders one hidden fixed host with a bounded width', () => {
        Placeholder.new({width: 4}).attachTo(document.body)
        const lowerBound = requiredQuery<HTMLElement>('cap-placeholder')
        assert.equal(lowerBound.style.width, '10%')
        assert.equal(lowerBound.getAttribute('aria-hidden'), 'true')
        assert.equal(lowerBound.querySelector('div, [data-part], [data-state]'), null)

        document.body.replaceChildren()
        Placeholder.new({width: '140'}).attachTo(document.body)
        assert.equal(requiredQuery<HTMLElement>('cap-placeholder').style.width, '100%')

        document.body.replaceChildren()
        Placeholder.new().attachTo(document.body)
        assert.equal(requiredQuery<HTMLElement>('cap-placeholder').style.width, '65%')
        assert.throws(
            () => Placeholder.new({width: 'not a width'}).attachTo(document.body),
            /Placeholder width must be numeric/,
        )
    })

    test('DescriptionList renders native term/value semantics', () => {
        DescriptionList.new({
            label: 'Record details',
            children: [
                h(DescriptionItem, {term: 'Severity', value: 'High'}),
                h(DescriptionItem, {term: 'Owner'}, 'Example team'),
            ],
        }).attachTo(document.body)

        const host = requiredQuery('cap-descriptionlist')
        const list = requiredQuery<HTMLDListElement>('dl', host)
        assert.equal(host.querySelector('div, [data-cap-component]'), null)
        assert.equal(list.getAttribute('aria-label'), 'Record details')
        assert.equal(list.querySelector('div'), null)
        assert.deepEqual([...list.querySelectorAll('dt')].map(({textContent}) => textContent), [
            'Severity',
            'Owner',
        ])
        assert.deepEqual([...list.querySelectorAll('dd')].map(({textContent}) => textContent), [
            'High',
            'Example team',
        ])
    })

    test('InfoPanel renders panel chrome with optional title and key-value fields', () => {
        InfoPanel.new({
            title: 'Employee',
            label: 'Employee details',
            children: [
                h(InfoField, {label: 'Name', value: 'Arthur Morgan'}),
                h(InfoField, {label: 'Role'}, 'Project Manager'),
            ],
        }).attachTo(document.body)

        const host = requiredQuery('cap-infopanel')
        assert.equal(host.getAttribute('role'), 'region')
        assert.ok(host.getAttribute('aria-labelledby'))
        const header = requiredQuery('cap-header', host)
        assert.ok(header, 'header rendered when title is provided')
        const list = requiredQuery<HTMLDListElement>('dl', host)
        assert.equal(list.getAttribute('aria-label'), 'Employee details')
        assert.deepEqual([...list.querySelectorAll('dt')].map(({textContent}) => textContent), [
            'Name',
            'Role',
        ])
        assert.deepEqual([...list.querySelectorAll('dd')].map(({textContent}) => textContent), [
            'Arthur Morgan',
            'Project Manager',
        ])
    })

    test('InfoPanel without title omits header and region role', () => {
        InfoPanel.new({
            children: [
                h(InfoField, {label: 'Team', value: 'Accounting'}),
            ],
        }).attachTo(document.body)

        const host = requiredQuery('cap-infopanel')
        assert.equal(host.getAttribute('role'), null)
        assert.equal(host.querySelector('cap-header'), null)
        const list = requiredQuery<HTMLDListElement>('dl', host)
        assert.equal(list.querySelector('dt')?.textContent, 'Team')
        assert.equal(list.querySelector('dd')?.textContent, 'Accounting')
    })

    test('Breadcrumb renders an ordered path with the last item current', () => {
        let clicked = 0
        Breadcrumb.new({
            items: [
                {id: 'a', label: 'Projects', onClick: () => clicked++},
                {id: 'b', label: 'Factory East 1', onClick: () => clicked++},
                {id: 'c', label: 'Tower A'},
            ],
        }).attachTo(document.body)

        const host = requiredQuery('cap-breadcrumb')
        const nav = requiredQuery('nav', host)
        assert.equal(nav.getAttribute('aria-label'), 'Breadcrumb')
        const items = [...nav.querySelectorAll('ol > li')]
        assert.equal(items.length, 3)
        // ancestors are anchors, the last item is current text
        assert.ok(requiredAt(items, 0).querySelector('a'))
        assert.ok(requiredAt(items, 1).querySelector('a'))
        const current = requiredAt(items, 2).querySelector('[aria-current="page"]')
        assert.ok(current, 'last item is marked current')
        assert.equal(current?.textContent, 'Tower A')
        assert.equal(requiredAt(items, 2).querySelector('a'), null)
        requiredAt(items, 0).querySelector('a')!.click()
        assert.equal(clicked, 1)
    })

    test('Layout owns generic direction, allocation, and explicit scrolling', () => {
        Layout.new({
            horizontal: true,
            allocation: 'flexible',
            scroll: true,
            ariaLabel: 'Comparison layout',
            children: h('p', null, 'Content'),
        }).attachTo(document.body)

        const layout = requiredQuery<HTMLElement>('cap-layout')
        assert.equal(
            layout.className,
            'cap-layout-horizontal cap-size-flexible cap-scroll',
        )
        assert.equal(layout.getAttribute('role'), 'region')
        assert.equal(layout.getAttribute('aria-label'), 'Comparison layout')
        assert.equal(layout.getAttribute('tabindex'), '0')
        assert.equal(layout.textContent, 'Content')
        assert.throws(
            () => Layout.new({horizontal: true, vertical: true} as never).mount(),
            /cannot be both horizontal and vertical/,
        )
        assert.throws(() => Layout.new().mount(), /requires either horizontal or vertical/)
    })

    test('Layout scrolling owns a default focus entry and preserves explicit tab order', () => {
        const layout = Layout.new({vertical: true, scroll: true}).attachTo(document.body)
        const host = requiredQuery<HTMLElement>('cap-layout')
        assert.equal(host.getAttribute('tabindex'), '0')
        layout.setProps({vertical: true, scroll: false})
        assert.equal(host.hasAttribute('tabindex'), false)
        layout.setProps({vertical: true, scroll: true, tabIndex: -1})
        assert.equal(host.getAttribute('tabindex'), '-1')
        layout.setProps({vertical: true, scroll: false, tabIndex: 0})
        assert.equal(host.getAttribute('tabindex'), '0')
        layout.setProps({vertical: true})
        assert.equal(host.hasAttribute('tabindex'), false)
        Panel.new({header: 'Scrollable text', children: 'Read-only content'}).attachTo(document.body)
        assert.equal(requiredQuery<HTMLElement>('cap-panel > cap-layout').getAttribute('tabindex'), '0')
    })

    test('Layout and Panel render presentation-context markers', () => {
        Layout.new({horizontal: true, context: 'form', children: 'Form'})
            .attachTo(document.body)
        assert.equal(
            requiredQuery<HTMLElement>('cap-layout').getAttribute('data-cap-context'),
            'form',
        )

        Panel.new({header: 'Details', context: 'control', children: 'Body'})
            .attachTo(document.body)
        const panel = requiredQuery<HTMLElement>('cap-panel')
        assert.equal(panel.getAttribute('data-cap-context'), 'control')
        assert.equal(
            requiredQuery<HTMLElement>('cap-layout', panel)
                .getAttribute('data-cap-context'),
            null,
        )
    })

    test('SplitView owns two Layout panes, an accessible separator, and validation', () => {
        let resizedTo = ''
        SplitView.new({
            horizontal: true,
            primarySize: '18rem',
            onResize: (size) => resizedTo = size,
            children: [
                h(SplitPrimary, {label: 'Project navigation'}, h('p', null, 'Tree')),
                h(SplitSecondary, {label: 'Project details'}, h('p', null, 'Details')),
            ],
        }).attachTo(document.body)

        const split = requiredQuery<HTMLElement>('cap-splitview')
        assert.equal(split.className, 'horizontal')
        assert.equal(split.style.getPropertyValue('--split-primary-size'), '18rem')
        assert.equal(requiredQuery('cap-primary', split).textContent, 'Tree')
        assert.equal(
            requiredQuery('cap-secondary', split).getAttribute('aria-label'),
            'Project details',
        )
        assert.equal(requiredQuery('cap-primary', split).getAttribute('role'), 'region')
        assert.equal(requiredQuery<HTMLElement>('cap-primary', split).tabIndex, 0)
        assert.equal(requiredQuery<HTMLElement>('cap-secondary', split).tabIndex, 0)
        assert.equal(split.querySelector('div'), null)
        assert.match(requiredQuery('cap-primary', split).className, /cap-layout-vertical/)
        const separator = requiredQuery<HTMLElement>('cap-separator', split)
        assert.equal(separator.getAttribute('role'), 'separator')
        assert.equal(separator.getAttribute('aria-orientation'), 'vertical')
        assert.equal(separator.tabIndex, 0)

        Object.defineProperty(split, 'clientWidth', {configurable: true, value: 600})
        Object.defineProperty(separator, 'offsetWidth', {configurable: true, value: 8})
        const primary = requiredQuery<HTMLElement>('cap-primary', split)
        primary.getBoundingClientRect = () => ({
            x: 0, y: 0, width: 240, height: 400,
            top: 0, right: 240, bottom: 400, left: 0,
            toJSON: () => ({}),
        })
        separator.dispatchEvent(new KeyboardEvent('keydown', {key: 'ArrowRight'}))
        assert.equal(split.style.getPropertyValue('--split-primary-size'), '256px')
        assert.equal(resizedTo, '256px')

        SplitView.new({
            direction: 'vertical',
            primarySize: '45%',
            children: [
                h(SplitPrimary, null, 'Navigation'),
                h(SplitSecondary, null, 'Details from children'),
            ],
        }).attachTo(document.body)
        const vertical = requiredQuery<HTMLElement>('cap-splitview.vertical')
        assert.equal(vertical.style.getPropertyValue('--split-primary-size'), '45%')
        assert.equal(requiredQuery('cap-primary', vertical).textContent, 'Navigation')
        assert.equal(requiredQuery('cap-secondary', vertical).textContent, 'Details from children')
        assert.equal(requiredQuery('cap-primary', vertical).hasAttribute('role'), false)
        assert.equal(requiredQuery('cap-secondary', vertical).hasAttribute('aria-label'), false)

        assert.throws(() => SplitView.new().mount(), /requires SplitPrimary/)
        assert.throws(() => SplitView.new({primarySize: ''}).mount(), /primarySize/)
        assert.throws(() => SplitView.new({direction: 'diagonal' as 'horizontal'}).mount(),
            /direction/)
        assert.throws(
            () => SplitView.new({children: 'Unnamed'}).mount(),
            /only direct SplitPrimary and SplitSecondary/,
        )
        assert.throws(
            () => SplitView.new({primary: 'Legacy'} as never).mount(),
            /SplitPrimary and SplitSecondary/,
        )
        assert.throws(
            () => SplitPrimary.new({allocation: 'flexible'} as never).mount(),
            /SplitView owns.*allocation/,
        )
    })

    test('ProgressBar tracks an emitter in determinate and indeterminate modes', () => {
        const value = new Emitter<number | null>(null)
        const progressBar = ProgressBar.new({
            label: 'Project refresh',
            valueEmitter: value,
            max: 4,
        }).attachTo(document.body)
        const progress = requiredQuery<HTMLProgressElement>('progress')
        const host = requiredQuery<HTMLElement>('cap-progressbar')
        assert.equal(host.querySelector('div'), null)
        assert.equal(requiredQuery<HTMLLabelElement>('label', host).htmlFor, progress.id)
        assert.equal(requiredQuery('cap-content', host).getAttribute('aria-hidden'), 'true')
        assert.equal(requiredQuery('cap-label', host).textContent, 'Project refresh')
        assert.equal(requiredQuery('cap-inverse', host).textContent, 'Project refresh')
        assert.equal(progress.hasAttribute('value'), false)
        assert.equal(progress.getAttribute('aria-busy'), null)
        assert.equal(progress.getAttribute('aria-valuetext'), 'In progress')

        value.setWithState(null, FetchState.Loading)
        assert.equal(progress.getAttribute('aria-busy'), 'true')
        value.set(2)
        assert.equal(progress.value, 2)
        assert.equal(progress.getAttribute('aria-busy'), null)
        assert.equal(progress.getAttribute('aria-valuetext'), '50%')
        const visualProgress = requiredQuery<HTMLElement>('cap-progress', host)
        assert.equal(visualProgress.style.getPropertyValue('--progress-width'), '50%')
        assert.equal(visualProgress.style.getPropertyValue('--progress-inverse-width'), '200%')
        progressBar.destroy()
        assert.equal(value.subscriberCount, 0)

        ProgressBar.new({
            label: h('strong', null, 'Rich refresh label'),
        }).attachTo(document.body)
        const richHost = requiredQuery<HTMLElement>('cap-progressbar')
        assert.equal(requiredQuery('label > strong', richHost).textContent, 'Rich refresh label')
        assert.equal(requiredQuery('cap-label > strong', richHost).textContent, 'Rich refresh label')
        assert.equal(requiredQuery('cap-inverse > strong', richHost).textContent, 'Rich refresh label')
    })

    test('Header renders native heading levels inside its component host', () => {
        Header.new({
            id: 'summary-header',
            headingId: 'summary-title',
            children: 'Portfolio summary',
        }).attachTo(document.body)
        const header = requiredQuery<HTMLElement>('cap-header')
        const defaultHeading = requiredQuery<HTMLHeadingElement>('h2', header)
        assert.equal(header.id, 'summary-header')
        assert.equal(defaultHeading.id, 'summary-title')
        assert.equal(defaultHeading.textContent, 'Portfolio summary')

        Header.new({
            level: 6,
            children: h('span', null, 'Deep heading'),
        }).attachTo(document.body)
        assert.equal(requiredQuery<HTMLHeadingElement>('cap-header h6').textContent,
            'Deep heading')
        assert.throws(() => Header.new({level: 7 as never}).mount(), /integer from 1 to 6/)
    })

    test('GroupBox labels a bordered group through a vertical Header', () => {
        GroupBox.new({
            header: 'Select and order splits',
            children: h('ol', null, h('li', null, 'Severity')),
        }).attachTo(document.body)

        const group = requiredQuery<HTMLElement>('cap-groupbox')
        const header = requiredQuery<HTMLElement>(':scope > cap-header', group)
        const title = requiredQuery<HTMLHeadingElement>(':scope > h2', header)
        const content = requiredQuery<HTMLElement>(':scope > cap-content', group)
        assert.equal(group.getAttribute('role'), 'group')
        assert.equal(group.getAttribute('aria-labelledby'), title.id)
        assert.equal(title.textContent, 'Select and order splits')
        assert.equal(content.textContent, 'Severity')
        assert.equal(group.querySelector('div'), null)
    })

    test('GroupBox exposes explicit section and column structural variants', () => {
        GroupBox.new({
            variant: 'section',
            header: 'Basic inputs',
            children: h(GroupBox, {
                variant: 'column',
                header: 'Textbox',
                children: 'Name',
            }),
        }).attachTo(document.body)

        const section = requiredQuery<HTMLElement>('cap-groupbox.cap-groupbox-section')
        const column = requiredQuery<HTMLElement>('cap-groupbox.cap-groupbox-column', section)
        assert.equal(requiredQuery('h2', section).textContent, 'Basic inputs')
        assert.equal(requiredQuery('h2', column).textContent, 'Textbox')
        assert.throws(
            () => GroupBox.new({variant: 'boxed' as never, header: 'Invalid'}).mount(),
            /variant must be section or column/,
        )
    })

    test('Panel uses a labelled component host and explicit orientation', () => {
        Panel.new({
            header: 'Profile',
            orientation: 'horizontal',
            children: [
                h(PanelToolbar, null, h(Button, {label: 'Save'})),
                h('p', null, 'Details'),
            ],
        }).attachTo(document.body)

        const section = requiredQuery<HTMLElement>('cap-panel')
        const header = requiredQuery<HTMLElement>('cap-header', section)
        const title = requiredQuery<HTMLElement>('h2', header)
        const content = requiredQuery<HTMLElement>('cap-layout', section)
        assert.equal(section.getAttribute('role'), 'region')
        assert.equal(section.className, '')
        assert.equal(section.getAttribute('aria-labelledby'), title.id)
        assert.equal(section.hasAttribute('data-orientation'), false)
        assert.equal(
            content.className,
            'panel-content cap-layout-horizontal cap-scroll',
        )
        assert.equal(content.textContent, 'Details')
        assert.equal(requiredQuery(':scope > cap-button', section).textContent, 'Save')
        assert.equal(section.querySelector('div'), null)
        assert.throws(
            () => Panel.new({toolbar: 'Legacy toolbar'} as never).mount(),
            /PanelToolbar/,
        )
    })

    test('parent-specific declarative regions expose named anatomy without string slots', () => {
        class ShellHeader extends DeclarativeRegion {}
        class ShellContent extends DeclarativeRegion {}
        class ForeignRegion extends DeclarativeRegion {}
        const result = readDeclarativeRegions('ApplicationShell', [
            h(ShellHeader, null, h('strong', null, 'Product')),
            h(ShellContent, null, h('main', null, 'Workspace')),
        ], {header: ShellHeader, content: ShellContent}, {
            allowContent: false,
            required: ['header', 'content'],
        })

        assert.equal(result.regions.header?.length, 1)
        assert.equal(result.regions.content?.length, 1)
        assert.equal(result.content.length, 0)
        assert.throws(
            () => readDeclarativeRegions('ApplicationShell', h(ForeignRegion), {
                header: ShellHeader,
            }),
            /does not support region: ForeignRegion/,
        )
        assert.throws(
            () => readDeclarativeRegions('ApplicationShell', [
                h(ShellHeader, null, 'One'),
                h(ShellHeader, null, 'Two'),
            ], {header: ShellHeader}),
            /duplicate region: header/,
        )
        assert.throws(() => ForeignRegion.new().mount(), /direct child/)
    })

    test('OptionGroup uses a named marker for trailing legend content', () => {
        OptionGroup.new({
            label: 'Severity',
            busy: true,
            error: 'Select a severity',
            children: [
                h(OptionGroupHeaderEnd, null, h('small', null, 'Required')),
                h('p', null, 'Options'),
            ],
        }).attachTo(document.body)

        const group = requiredQuery('cap-optiongroup')
        assert.equal(requiredQuery('legend', group).textContent, 'SeverityRequired')
        assert.equal(requiredQuery('fieldset > p', group).textContent, 'Options')
        assert.equal(requiredQuery('fieldset', group).getAttribute('aria-busy'), 'true')
        assert.equal(requiredQuery('fieldset', group).getAttribute('aria-invalid'), 'true')
        assert.equal(requiredQuery('cap-error[role="alert"]', group).textContent,
            'Select a severity')
        assert.throws(
            () => OptionGroup.new({label: 'Legacy', headerEnd: 'Required'} as never).mount(),
            /OptionGroupHeaderEnd/,
        )
    })

    test('shell components map explicit allocation to their intentional hosts', () => {
        const panel = Panel.new({allocation: 'flexible', children: 'Flexible'})
        panel.attachTo(document.body)
        assert.equal(requiredQuery<HTMLElement>('cap-panel').className, 'cap-size-flexible')
        assert.equal(
            requiredQuery<HTMLElement>('cap-panel > cap-layout').className,
            'panel-content cap-layout-vertical cap-scroll',
        )
        panel.destroy()

        const sidebar = Sidebar.new({allocation: 'natural', children: 'Natural'})
        sidebar.attachTo(document.body)
        assert.equal(requiredQuery<HTMLElement>('cap-sidebar').className, 'cap-size-natural')
        sidebar.destroy()

        assert.throws(
            () => Panel.new({allocation: 'fixed' as never}),
            /Layout allocation must be natural or flexible/,
        )
    })

    test('fixed component hosts opt into island treatment explicitly', () => {
        const panel = Panel.new({
            className: 'portfolio-summary',
            island: true,
            children: 'Summary',
        }).attachTo(document.body)
        const host = requiredQuery<HTMLElement>('cap-panel')

        assert.equal(host.className, 'portfolio-summary island')

        panel.setProps({className: 'portfolio-summary', island: false, children: 'Summary'})
        assert.equal(host.className, 'portfolio-summary')
    })

    test('island components reject another island anywhere below them', () => {
        class NestedIslandProbe extends Component {
            render() {
                return h(Panel, {
                    island: true,
                    children: h('div', null, h(Panel, {island: true, children: 'Nested'})),
                })
            }
        }

        assert.throws(
            () => NestedIslandProbe.new().mount(),
            /island component cannot be nested inside another island/,
        )

        const parent = Panel.new({
            children: h(Panel, {className: 'island', children: 'Existing child island'}),
        }).mount()
        assert.throws(
            () => parent.setProps({
                island: true,
                children: h(Panel, {className: 'island', children: 'Existing child island'}),
            }),
            /island component cannot contain another island/,
        )
        parent.destroy()
    })

    test('runtime leaves root sizing policy to the application', () => {
        const target = document.createElement('div')
        document.body.append(target)
        const runtime = createCapillaryUiRuntime()
        const panel = runtime.mount(runtime.create(Panel), target)
        assert.equal(target.className, '')
        panel.destroy()
    })

    test('Panel tracks a live disabled state', () => {
        const disabled = new Emitter<Disabled>(false)
        class PanelOwner extends Component {
            render() {
                return h(Panel, {
                    header: 'Review state',
                    disabled: live(disabled),
                    children: 'Panel content',
                })
            }
        }
        PanelOwner.new().attachTo(document.body)

        const panel = requiredQuery<HTMLElement>('cap-panel')
        assert.equal(panel.hasAttribute('aria-disabled'), false)
        assert.equal(panel.getAttribute('aria-disabled'), null)

        disabled.set({reason: 'This control is disabled for this test.'})
        assert.equal(panel.getAttribute('aria-disabled'), 'true')
    })

    test('Sidebar labels its complementary host and separates fixed controls from content', () => {
        Sidebar.new({
            id: 'change-requests',
            header: 'Change requests',
            ariaLabel: 'Ignored fallback',
            children: [
                h(SidebarToolbar, null,
                    h(Toolbar, {label: 'Request filters'}, h(Button, {label: 'Refresh'}))),
                h('ol', null, h('li', null, 'First request')),
            ],
        }).attachTo(document.body)

        const sidebar = requiredQuery<HTMLElement>('cap-sidebar')
        const heading = requiredQuery<HTMLElement>('h2', sidebar)
        const toolbar = requiredQuery<HTMLElement>('cap-toolbarcontent', sidebar)
        const content = requiredQuery<HTMLElement>('cap-content', sidebar)
        assert.equal(sidebar.id, 'change-requests')
        assert.equal(sidebar.getAttribute('role'), 'complementary')
        assert.equal(sidebar.getAttribute('aria-labelledby'), heading.id)
        assert.equal(sidebar.hasAttribute('aria-label'), false)
        assert.equal(requiredQuery('[role="toolbar"]', toolbar).textContent, 'Refresh')
        assert.equal(content.textContent, 'First request')
        assert.equal(content.tabIndex, 0)
        assert.equal(sidebar.children[0], heading.parentElement)
        assert.equal(sidebar.children[1], toolbar)
        assert.equal(sidebar.children[2], content)
        assert.equal(sidebar.querySelector('div'), null)
        assert.equal(sidebar.querySelector('aside'), null)
    })

    test('Sidebar uses ariaLabel when no visible header exists', () => {
        Sidebar.new({
            ariaLabel: 'Saved views',
            children: 'No saved views',
        }).attachTo(document.body)

        const sidebar = requiredQuery<HTMLElement>('cap-sidebar')
        assert.equal(sidebar.getAttribute('aria-label'), 'Saved views')
        assert.equal(sidebar.hasAttribute('aria-labelledby'), false)
        assert.equal(sidebar.querySelector('cap-header'), null)
        assert.throws(
            () => Sidebar.new({toolbar: 'Legacy toolbar'} as never).mount(),
            /SidebarToolbar/,
        )
    })

    test('TabPanel wires tab semantics, content, clicks, and arrow keys', () => {
        const active = new Emitter('first')
        TabPanel.new({
            id: 'settings',
            label: 'Settings sections',
            valueEmitter: active,
            tabs: [
                {id: 'first', label: 'First', content: h('p', null, 'First content')},
                {id: 'second', label: 'Second', content: h('p', null, 'Second content')},
            ],
        }).attachTo(document.body)

        const tabs = [...document.querySelectorAll<HTMLElement>('[role="tab"]')]
        assert.equal(requiredQuery('cap-tabpanel').dataset.capComponent, 'tab-panel')
        assert.equal(requiredQuery('cap-tabline').dataset.capComponent, 'tab-line')
        const firstPanel = requiredQuery<HTMLElement>('#settings-panel-first')
        const secondPanel = requiredQuery<HTMLElement>('#settings-panel-second')
        assert.equal(requiredAt(tabs, 0).getAttribute('aria-selected'), 'true')
        assert.equal(requiredAt(tabs, 0).getAttribute('aria-controls'), firstPanel.id)
        assert.equal(firstPanel.getAttribute('aria-labelledby'), requiredAt(tabs, 0).id)
        assert.equal(firstPanel.textContent, 'First content')
        assert.equal(firstPanel.hidden, false)
        assert.equal(secondPanel.textContent, 'Second content')
        assert.equal(secondPanel.hidden, true)

        requiredAt(tabs, 1).click()
        assert.equal(active.get(), 'second')
        assert.equal(requiredAt(tabs, 1).getAttribute('aria-selected'), 'true')
        assert.equal(firstPanel.hidden, true)
        assert.equal(secondPanel.hidden, false)
        assert.equal(secondPanel.textContent, 'Second content')

        active.set('first')
        assert.equal(firstPanel.hidden, false)
        assert.equal(secondPanel.hidden, true)
        assert.equal(requiredQuery('#settings-panel-first'), firstPanel)

        requiredAt(tabs, 1).focus()
        requiredAt(tabs, 1).dispatchEvent(new KeyboardEvent('keydown', {
            key: 'ArrowLeft',
            bubbles: true,
        }))
        assert.equal(active.get(), 'first')
        assert.equal(document.activeElement, requiredAt(tabs, 0))
    })

    test('TabPanel lazily mounts content once and retains visited components', () => {
        const active = new Emitter('first')
        const lifecycle: string[] = []
        class Probe extends Component<{name: string}> {
            initialize(): void {
                lifecycle.push(`initialize ${this.props.name}`)
            }

            render() {
                return h('p', null, this.props.name)
            }

            override onDestroy(): void {
                lifecycle.push(`destroy ${this.props.name}`)
            }
        }
        const panel = TabPanel.new({
            id: 'lazy-tabs',
            mountPolicy: 'lazy',
            valueEmitter: active,
            tabs: [
                {id: 'first', content: h(Probe, {name: 'first'})},
                {id: 'second', content: h(Probe, {name: 'second'})},
            ],
        }).attachTo(document.body)
        const firstPanel = requiredQuery<HTMLElement>('#lazy-tabs-panel-first')
        const secondPanel = requiredQuery<HTMLElement>('#lazy-tabs-panel-second')

        assert.deepEqual(lifecycle, ['initialize first'])
        assert.equal(firstPanel.textContent, 'first')
        assert.equal(secondPanel.textContent, '')
        active.set('second')
        assert.deepEqual(lifecycle, ['initialize first', 'initialize second'])
        assert.equal(firstPanel.textContent, 'first')
        assert.equal(secondPanel.textContent, 'second')
        active.set('first')
        assert.deepEqual(lifecycle, ['initialize first', 'initialize second'])

        panel.destroy()
        assert.deepEqual(lifecycle, [
            'initialize first',
            'initialize second',
            'destroy first',
            'destroy second',
        ])
    })

    test('TabPanel active-only policy destroys and recreates selected content', () => {
        const active = new Emitter('first')
        const lifecycle: string[] = []
        class Probe extends Component<{name: string}> {
            initialize(): void {
                lifecycle.push(`initialize ${this.props.name}`)
            }

            render() {
                return h('p', null, this.props.name)
            }

            override onDestroy(): void {
                lifecycle.push(`destroy ${this.props.name}`)
            }
        }
        const panel = TabPanel.new({
            id: 'active-tabs',
            mountPolicy: 'active-only',
            valueEmitter: active,
            tabs: [
                {id: 'first', content: h(Probe, {name: 'first'})},
                {id: 'second', content: h(Probe, {name: 'second'})},
            ],
        }).attachTo(document.body)
        const firstPanel = requiredQuery<HTMLElement>('#active-tabs-panel-first')
        const secondPanel = requiredQuery<HTMLElement>('#active-tabs-panel-second')

        assert.deepEqual(lifecycle, ['initialize first'])
        assert.equal(secondPanel.textContent, '')
        active.set('second')
        assert.deepEqual(lifecycle, [
            'initialize first',
            'destroy first',
            'initialize second',
        ])
        assert.equal(firstPanel.textContent, '')
        assert.equal(secondPanel.textContent, 'second')
        active.set('first')
        assert.equal(lifecycle.filter((event) => event === 'initialize first').length, 2)
        assert.equal(lifecycle.filter((event) => event === 'destroy first').length, 1)
        assert.equal(lifecycle.filter((event) => event === 'initialize second').length, 1)
        assert.equal(lifecycle.filter((event) => event === 'destroy second').length, 1)
        assert.equal(firstPanel.textContent, 'first')
        assert.equal(secondPanel.textContent, '')

        panel.destroy()
        assert.equal(lifecycle.at(-1), 'destroy first')
    })

    test('TabPanel prunes removed lazy content and applies policy changes', () => {
        const active = new Emitter('first')
        const lifecycle: string[] = []
        class Probe extends Component<{name: string}> {
            initialize(): void {
                lifecycle.push(`initialize ${this.props.name}`)
            }

            render() {
                return this.props.name
            }

            override onDestroy(): void {
                lifecycle.push(`destroy ${this.props.name}`)
            }
        }
        const tabs = [
            {id: 'first', content: h(Probe, {name: 'first'})},
            {id: 'second', content: h(Probe, {name: 'second'})},
            {id: 'third', content: h(Probe, {name: 'third'})},
        ]
        const panel = TabPanel.new({mountPolicy: 'lazy', valueEmitter: active, tabs})
            .attachTo(document.body)

        active.set('second')
        assert.deepEqual(lifecycle, ['initialize first', 'initialize second'])
        panel.setProps({mountPolicy: 'lazy', valueEmitter: active, tabs: tabs.slice(1)})
        assert.deepEqual(lifecycle, [
            'initialize first',
            'initialize second',
            'destroy first',
        ])

        panel.setProps({mountPolicy: 'active-only', valueEmitter: active, tabs: tabs.slice(1)})
        active.set('third')
        assert.equal(lifecycle.filter((event) => event === 'destroy second').length, 1)
        assert.equal(lifecycle.filter((event) => event === 'initialize third').length, 1)
        assert.equal(requiredQuery('[role="tabpanel"]:not([hidden])').textContent, 'third')

        panel.destroy()
    })

    test('TabPanel rejects unsupported mount policies', () => {
        assert.throws(() => TabPanel.new({
            // @ts-expect-error Runtime validation remains for JavaScript consumers.
            mountPolicy: 'sometimes',
            tabs: [{id: 'first', content: 'First'}],
        }), /eager, lazy, or active-only/)
    })

    test('TabLine moves focus to disabled tabs without selecting them', () => {
        const active = new Emitter('portfolio')
        TabLine.new({
            baseId: 'meridian-area',
            valueEmitter: active,
            tabs: [
                {id: 'portfolio', label: 'Portfolio'},
                {id: 'register', label: 'Register'},
                {id: 'analysis', label: 'Analysis', disabled: {reason: 'This action is disabled for this test.'}},
            ],
        }).attachTo(document.body)

        const tabs = [...document.querySelectorAll<HTMLButtonElement>('[role="tab"]')]
        assert.equal(requiredAt(tabs, 0).getAttribute('aria-selected'), 'true')
        assert.equal(requiredAt(tabs, 0).tabIndex, 0)
        assert.equal(requiredAt(tabs, 2).getAttribute('aria-disabled'), 'true')
        assert.equal(requiredAt(tabs, 2).getAttribute('aria-selected'), 'false')
        assert.equal(requiredAt(tabs, 2).tabIndex, -1)

        requiredAt(tabs, 2).click()
        assert.equal(active.get(), 'portfolio')

        requiredAt(tabs, 0).focus()
        requiredAt(tabs, 0).dispatchEvent(new KeyboardEvent('keydown', {
            key: 'End',
            bubbles: true,
        }))
        assert.equal(active.get(), 'portfolio')
        assert.equal(document.activeElement, requiredAt(tabs, 2))
    })

    test('nested components use fixed Capillary UI host names', () => {
        const runtime = createCapillaryUiRuntime()
        const panel = runtime.create(Panel, {
            children: [h(Textbox, {label: 'Name'})],
        })
        runtime.mount(panel, document.body)
        assert.ok(document.querySelector('cap-panel'))
        assert.ok(document.querySelector('cap-textbox'))
        assert.ok(document.querySelector('cap-panel[data-cap]'))
        panel.destroy()
    })
})

describe('data components', () => {
    test('ListView re-renders when its plain-array items prop changes', () => {
        const list = ListView.new({
            items: [{id: 'a', label: 'Alpha'}],
            itemKey: 'id',
            label: 'Items',
        }).attachTo(document.body)
        assert.equal(document.querySelectorAll('[role="option"]').length, 1)

        list.setProps({
            items: [{id: 'a', label: 'Alpha'}, {id: 'b', label: 'Beta'}, {id: 'c', label: 'Gamma'}],
            itemKey: 'id',
            label: 'Items',
        })
        const options = [...document.querySelectorAll('[role="option"]')]
        assert.equal(options.length, 3)
        assert.equal(requiredAt(options, 2).textContent, 'Gamma')

        list.setProps({items: [], itemKey: 'id', label: 'Items'})
        assert.equal(document.querySelectorAll('[role="option"]').length, 0)
        assert.ok(document.querySelector('cap-listview [role="status"]'))
        list.destroy()
    })
})
