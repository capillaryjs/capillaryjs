import assert from 'node:assert/strict'
import {after, before, test} from 'node:test'
import {Window} from 'happy-dom'

import {
    MemoryNavigationAdapter,
    createBrowserRouter,
    createCapillaryUiRuntime,
} from '@capillaryjs/capillary-ui'

import {GalleryApp} from './GalleryApp.js'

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

after(() => window.close())

test('gallery shell mounts the line-inputs page with islands and toolbar', async () => {
    const adapter = new MemoryNavigationAdapter('/line-inputs')
    const router = createBrowserRouter({adapter})
    const runtime = createCapillaryUiRuntime({router})
    const app = runtime.mount(runtime.create(GalleryApp), document.body)
    await waitUntil(() => router.transition.get().state === 'idle')

    // Island landmarks
    assert.ok(document.querySelector('header.gallery-masthead'), 'masthead island')
    assert.ok(document.querySelector('footer.gallery-footer'), 'footer island')
    assert.ok(document.querySelector('nav'), 'page navbar')
    assert.ok(document.querySelector('cap-toolbar.gallery-controls'), 'control toolbar')
    assert.ok(document.querySelector('cap-sidebar'), 'page sidebar')
    assert.ok(document.querySelector('cap-panel'), 'content panel')

    // Appearance controls are separate from the interactive gallery toolbar.
    const appearanceControls = document.querySelector('.gallery-appearance-controls')
    assert.ok(appearanceControls, 'appearance-control area')
    assert.ok(appearanceControls.querySelector('cap-dropdown.cap-theme-picker'), 'theme picker')
    assert.ok(appearanceControls.querySelector('cap-dropdown.cap-colors-picker'), 'color picker')
    assert.equal(document.querySelector('.gallery-controls .cap-theme-picker'), null,
        'theme picker is outside toolbar')
    assert.equal(document.querySelector('.gallery-controls .cap-colors-picker'), null,
        'color picker is outside toolbar')
    assert.ok(document.querySelector('cap-navigationbar + cap-toolbar.gallery-controls'),
        'navbar remains immediately followed by toolbar for theme styling')

    // Toolbar controls
    const headerToggles = document.querySelectorAll('.gallery-controls cap-toggle')
    assert.equal(headerToggles.length, 2, 'layout and data-state toggles')
    const flagInputs = document.querySelectorAll('.gallery-flag-group input')
    assert.equal(flagInputs.length, 6, 'component-state flags')

    // The line-inputs page renders its state matrix
    assert.ok(document.querySelector('#gallery-checkboxes'), 'checkbox panel')
    assert.ok(document.querySelector('#gallery-basic-inputs'), 'basic inputs panel')
    assert.ok(document.querySelector('#gallery-date-time'), 'date/time panel')
    assert.equal(document.querySelectorAll('#gallery-line-inputs cap-formfield').length, 31, 'suggestible line inputs')
    assert.ok(document.querySelector('cap-tricheckbox'), 'tri-state checkbox')
    assert.ok(document.querySelector('cap-quadcheckbox'), 'quad-state checkbox')
    assert.ok(document.querySelector('cap-datepicker'), 'date picker')
    assert.ok(document.querySelector('cap-timepicker'), 'time picker')
    assert.ok(document.querySelector('cap-datetimepicker'), 'datetime picker')
    assert.ok(document.querySelector('cap-progressbar'), 'progress bar')
    assert.equal(document.querySelectorAll('cap-panel').length, 1, 'one content island')
    assert.equal(document.querySelectorAll('cap-panel cap-toolbar').length, 1, 'one panel toolbar')
    assert.ok(
        document.querySelector('.gallery-data-state')?.textContent?.includes('ready'),
        'data-state readout',
    )

    // Rows share one form-context panel; the sidebar explicitly uses control context.
    for (const id of ['#gallery-checkboxes', '#gallery-basic-inputs', '#gallery-date-time']) {
        assert.equal(document.querySelector(id)?.tagName, 'CAP-GROUPBOX', `${id} section groupbox`)
        assert.ok(document.querySelector(id)?.classList.contains('cap-groupbox-section'),
            `${id} section variant`)
        assert.ok(
            document.querySelector(`${id}.gallery-group-row > cap-content`),
            `${id} horizontal group body`,
        )
        assert.ok(
            document.querySelector(`${id} > cap-content > cap-groupbox.cap-groupbox-column`),
            `${id} column variant`,
        )
        assert.equal(
            document.querySelector(id)?.closest('cap-panel')?.getAttribute('data-cap-context'),
            'form',
            `${id} form context`,
        )
    }
    assert.equal(
        document.querySelector('.gallery-control-demo')?.getAttribute('data-cap-context'),
        'control',
        'sidebar demo control context',
    )
    assert.ok(
        document.querySelector('.gallery-control-demo cap-groupbox'),
        'sidebar demo groupbox',
    )

    app.destroy()
    router.dispose()
})

test('toolbar toggles switch layout variant and shared data state', async () => {
    const adapter = new MemoryNavigationAdapter('/line-inputs')
    const router = createBrowserRouter({adapter})
    const runtime = createCapillaryUiRuntime({router})
    const app = runtime.mount(runtime.create(GalleryApp), document.body)
    await waitUntil(() => router.transition.get().state === 'idle')

    const root = document.querySelector('cap-app')
    assert.ok(root?.classList.contains('gallery-shell'), 'app shell variant')

    // Layout toggle → website variant
    const websiteOption = [...document.querySelectorAll<HTMLElement>(
        'cap-toggle button[role="radio"]',
    )].find((button) => button.textContent === 'Website')
    assert.ok(websiteOption, 'website layout option')
    websiteOption.click()
    assert.ok(root?.classList.contains('gallery-website'), 'website variant')

    // The shared emitter's loading state drives control busy presentation.
    const loadingOption = [...document.querySelectorAll<HTMLElement>(
        'cap-toggle button[role="radio"]',
    )].find((button) => button.textContent === 'Loading (refresh)')
    assert.ok(loadingOption, 'refresh-loading data-state option')
    loadingOption.click()
    const pageTextbox = document.querySelector<HTMLInputElement>(
        '#gallery-basic-inputs cap-textbox input',
    )
    assert.ok(pageTextbox, 'page textbox input')
    assert.equal(pageTextbox.getAttribute('aria-busy'), 'true', 'emitter loading applies busy')

    // The shared emitter's error state drives both the readout and control chrome.
    const errorOption = [...document.querySelectorAll<HTMLElement>(
        'cap-toggle button[role="radio"]',
    )].find((button) => button.textContent === 'Error')
    assert.ok(errorOption, 'error data-state option')
    errorOption.click()
    assert.ok(
        document.querySelector('.gallery-data-state')?.textContent?.includes('error'),
        'error state readout',
    )
    assert.equal(pageTextbox.getAttribute('aria-busy'), null, 'error supersedes loading')
    assert.equal(pageTextbox.getAttribute('aria-invalid'), 'true', 'emitter error applies chrome')
    assert.match(
        document.querySelector('#gallery-basic-inputs cap-error')?.textContent ?? '',
        /Simulated data service failure/,
    )

    // Component-state flag → checkbox binding updates the model
    const disabledFlag = document.querySelector<HTMLInputElement>(
        '.gallery-flag-group input',
    )
    assert.ok(disabledFlag, 'disabled flag checkbox')
    disabledFlag.click()
    assert.equal(disabledFlag.checked, true, 'disabled flag applied')

    // The global disabled flag reaches showcased page controls
    assert.equal(pageTextbox.disabled, true, 'global disabled flag applied to page control')

    app.destroy()
    router.dispose()
})

test('data page demonstrates initial skeletons, retained refreshes, errors, retry, and empty states',
    async () => {
        const adapter = new MemoryNavigationAdapter('/data-components')
        const router = createBrowserRouter({adapter})
        const runtime = createCapillaryUiRuntime({router})
        const app = runtime.mount(runtime.create(GalleryApp), document.body)
        await waitUntil(() => router.transition.get().state === 'idle')

        assert.ok(document.querySelector('#gallery-table cap-datatable'), 'table example')
        assert.ok(document.querySelector('#gallery-collections cap-listview'), 'list example')
        assert.ok(document.querySelector('#gallery-collections cap-treeview'), 'tree example')
        assert.ok(document.querySelector('#gallery-blockgraph cap-blockgraph'), 'block graph example')
        assert.match(document.querySelector('#gallery-empty')?.textContent ?? '', /No components/)

        toolbarOption('Initial').click()
        assert.ok(document.querySelectorAll('#gallery-table cap-placeholder').length > 0,
            'table placeholders')
        assert.ok(document.querySelectorAll('#gallery-collections cap-placeholder').length > 0,
            'collection placeholders')
        assert.ok(document.querySelector('#gallery-collections cap-treeview ul[aria-hidden="true"]'),
            'tree placeholder list')

        toolbarOption('Ready').click()
        assert.ok(document.querySelectorAll('#gallery-table tbody tr').length > 0,
            'ready table rows')
        assert.equal(document.querySelectorAll('#gallery-table button.sort').length, 3,
            'every gallery table column can sort')
        assert.equal(document.querySelectorAll('#gallery-table button.filter').length, 3,
            'every gallery table column can filter')
        assert.equal(document.querySelectorAll('#gallery-table > cap-toolbar[role="toolbar"]').length, 1,
            'table panel toolbar')
        document.querySelector<HTMLButtonElement>('#gallery-table button.sort')?.click()
        assert.equal(document.querySelector<HTMLTableRowElement>('#gallery-table tbody tr')
            ?.cells.item(0)?.textContent, 'Charts', 'query source sorting changes rendered rows')
        const reset = [...document.querySelectorAll<HTMLButtonElement>('#gallery-table button')]
            .find((button) => button.textContent === 'Reset table view')
        assert.ok(reset, 'table reset action')
        reset.click()
        assert.equal(document.querySelector<HTMLTableRowElement>('#gallery-table tbody tr')
            ?.cells.item(0)?.textContent, 'Runtime', 'toolbar resets derived table state')

        toolbarOption('Loading (refresh)').click()
        assert.equal(document.querySelectorAll('#gallery-table tbody > tr[aria-hidden="true"]').length, 0)
        assert.ok(document.querySelectorAll('#gallery-table tbody [data-cap-selectable-row]').length > 0)
        assert.ok(document.querySelectorAll('#gallery-collections [role="option"]').length > 0)
        assert.ok(document.querySelectorAll('#gallery-collections [role="treeitem"]').length > 0)
        assert.equal(document.querySelector('#gallery-table table')?.getAttribute('aria-busy'), 'true')
        assert.equal(document.querySelector('#gallery-collections cap-listview')
            ?.getAttribute('aria-busy'), 'true')
        assert.equal(document.querySelector('#gallery-collections cap-treeview')
            ?.getAttribute('aria-busy'), 'true')
        assert.equal(document.querySelector('#gallery-blockgraph cap-blockgraph')
            ?.getAttribute('aria-busy'), 'true')
        assert.ok(document.querySelector('#gallery-blockgraph cap-blockskeleton cap-placeholder'))
        assert.match(document.querySelector('.gallery-main')?.textContent ?? '', /Runtime/)

        toolbarOption('Loading (replace)').click()
        assert.ok(document.querySelectorAll('#gallery-table cap-placeholder').length > 0,
            'replacement table placeholders')
        assert.ok(document.querySelectorAll('#gallery-collections cap-placeholder').length > 0,
            'replacement collection placeholders')
        assert.equal(document.querySelectorAll('#gallery-table tbody [data-cap-selectable-row]').length, 0)
        assert.equal(document.querySelectorAll('#gallery-collections [role="option"]').length, 0)
        assert.equal(document.querySelectorAll('#gallery-collections [role="treeitem"]').length, 0)

        toolbarOption('Loading (refresh)').click()
        assert.ok(document.querySelectorAll('#gallery-table tbody [data-cap-selectable-row]').length > 0,
            'refresh restores retained table rows after replacement loading')
        assert.ok(document.querySelectorAll('#gallery-collections [role="option"]').length > 0,
            'refresh restores retained list rows after replacement loading')
        assert.ok(document.querySelectorAll('#gallery-collections [role="treeitem"]').length > 0,
            'refresh restores retained tree rows after replacement loading')

        toolbarOption('Error').click()
        assert.ok(document.querySelectorAll('#gallery-table cap-error[role="alert"]').length > 0)
        assert.ok(document.querySelectorAll('#gallery-collections cap-error[role="alert"]').length >= 2)
        const retry = [...document.querySelectorAll<HTMLButtonElement>('#gallery-table button')]
            .find((button) => button.textContent === 'Retry')
        assert.ok(retry, 'table retry action')
        retry.click()
        await waitUntil(() => document.querySelector('#gallery-table [role="alert"]') == null)
        assert.equal(document.querySelector('#gallery-table table')?.getAttribute('aria-busy'), null)

        app.destroy()
        router.dispose()
    })

test('data gallery exposes multi-row examples with enough rows to exercise a range', async () => {
    const adapter = new MemoryNavigationAdapter('/data-components')
    const router = createBrowserRouter({adapter})
    const runtime = createCapillaryUiRuntime({router})
    const app = runtime.mount(runtime.create(GalleryApp), document.body)
    await waitUntil(() => router.transition.get().state === 'idle')
    assert.ok(document.querySelectorAll('#gallery-table tbody [data-cap-selectable-row]').length >= 10)
    const listbox = document.querySelector('#gallery-collections [role="listbox"]')
    assert.equal(listbox?.getAttribute('aria-multiselectable'), 'true')
    assert.ok(document.querySelectorAll('#gallery-collections cap-listview [data-cap-selectable-row]')
        .length >= 10)

    app.destroy()
    router.dispose()
})

async function waitUntil(predicate: () => boolean): Promise<void> {
    for (let attempt = 0; attempt < 100; attempt += 1) {
        if (predicate()) return
        await new Promise<void>((resolve) => setImmediate(resolve))
    }
    throw new Error('Condition did not become true')
}

function toolbarOption(label: string): HTMLElement {
    const option = [...document.querySelectorAll<HTMLElement>(
        '.gallery-controls cap-toggle button[role="radio"]',
    )].find((button) => button.textContent === label)
    assert.ok(option, `${label} toolbar option`)
    return option
}
