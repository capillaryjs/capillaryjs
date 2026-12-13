import assert from 'node:assert/strict'
import {after, afterEach, before, test} from 'node:test'
import {Window} from 'happy-dom'
import {Button, Icon} from '../src/index.js'
import type {IconName} from '../src/index.js'

let window: Window
before(() => {
    window = new Window({url: 'https://example.test/'})
    Object.assign(globalThis, {window, document: window.document, Node: window.Node,
        Element: window.Element, HTMLElement: window.HTMLElement, Event: window.Event,
        EventTarget: window.EventTarget, MouseEvent: window.MouseEvent,
        KeyboardEvent: window.KeyboardEvent, DocumentFragment: window.DocumentFragment})
})
afterEach(() => document.body.replaceChildren())
after(() => window.close())

const recordIcons: readonly IconName[] = ['file', 'package', 'code', 'terminal', 'search',
    'check', 'warning', 'info', 'error', 'sparkle', 'lightbulb']

test('record and status icons are distinct local decorative masks in the existing vocabulary', () => {
    const masks = new Set<string>()
    for (const name of recordIcons) {
        const icon = Icon.new({name}).attachTo(document.body)
        const host = icon.dom as HTMLElement
        assert.equal(host.tagName.toLowerCase(), 'cap-icon')
        assert.equal(host.getAttribute('aria-hidden'), 'true')
        const mask = host.style.getPropertyValue('--_cap-icon-mask')
        assert.match(mask, /data:image\/svg\+xml/)
        assert.equal(host.querySelector('svg'), null, 'mask never injects an SVG DOM subtree')
        masks.add(mask)
        icon.destroy()
    }
    assert.equal(masks.size, recordIcons.length)
    assert.throws(() => Icon.new({name: 'diagnosis' as IconName}).attachTo(document.body), /Unknown icon/)
    assert.throws(() => Icon.new({name: '__proto__' as IconName}).attachTo(document.body), /Unknown icon/)
})

test('new status icons keep accessible native action and explicit disabled/busy behavior', () => {
    let clicks = 0
    const props = {icon: 'check' as const, ariaLabel: 'Confirm selection', appearance: 'subtle' as const,
        onClick: () => clicks++}
    const action = Button.new(props).attachTo(document.body)
    const button = document.querySelector<HTMLButtonElement>('button')!
    assert.equal(button.getAttribute('aria-label'), 'Confirm selection')
    assert.equal(button.querySelector('cap-icon')?.getAttribute('aria-hidden'), 'true')
    button.focus()
    assert.equal(document.activeElement, button)
    button.click()
    assert.equal(clicks, 1)
    action.setProps({...props, busy: true})
    assert.equal(button.getAttribute('aria-busy'), 'true')
    assert.equal(button.disabled, true)
    button.click()
    assert.equal(clicks, 1)
    assert.ok(button.querySelector('cap-icon'))
    action.setProps({...props, disabled: {reason: 'This action is disabled for this test.'}})
    assert.equal(button.hasAttribute('aria-busy'), false)
    assert.equal(button.disabled, true)
    action.destroy()
})
