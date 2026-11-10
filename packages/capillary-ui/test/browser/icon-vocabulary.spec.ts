import {expect, test} from '@playwright/test'
import {AxeBuilder} from '@axe-core/playwright'

test.beforeEach(async ({page}) => {await page.goto('/icon-vocabulary.html')})

test('record/status icons inherit size/color and preserve native names and keyboard semantics', async ({page}) => {
    const icons = page.locator('cap-icon')
    for (const icon of await icons.all()) {
        await expect(icon).toHaveAttribute('aria-hidden', 'true')
        expect(await icon.evaluate(element => getComputedStyle(element).maskImage)).not.toBe('none')
    }
    const scaled = page.locator('#scaled-icon cap-icon')
    const style = await scaled.evaluate(element => {
        const css = getComputedStyle(element)
        return {color: css.color, background: css.backgroundColor, width: element.getBoundingClientRect().width}
    })
    expect(style.color).toBe('rgb(18, 52, 86)')
    expect(style.background).toBe(style.color)
    expect(style.width).toBeCloseTo(32 * 1.15, 1)
    const inspect = page.getByRole('button', {name: 'Inspect source', exact: true})
    await inspect.focus()
    await expect(inspect).toBeFocused()
    await expect(page.getByRole('button', {name: 'Confirm selection', exact: true})).toBeDisabled()
    const busy = page.getByRole('button', {name: 'Read output', exact: true})
    await expect(busy).toHaveAttribute('aria-busy', 'true')
    await expect(busy).toBeDisabled()
    await expect(busy.locator('cap-icon')).toBeVisible()
    await expect(page.getByRole('treeitem', {name: 'notes.txt', exact: true})).toBeVisible()
    await page.getByRole('tab', {name: 'Source', exact: true}).focus()
    await page.keyboard.press('ArrowRight')
    await expect(page.getByRole('tab', {name: 'Output', exact: true})).toBeFocused()
    expect((await new AxeBuilder({page}).analyze()).violations).toEqual([])
})

test('icons remain visible in forced colors and contain no motion', async ({page}) => {
    await page.emulateMedia({forcedColors: 'active', reducedMotion: 'reduce'})
    const icon = page.locator('#scaled-icon cap-icon')
    expect(await icon.evaluate(element => getComputedStyle(element).backgroundColor)).not.toBe('rgba(0, 0, 0, 0)')
    expect(await icon.evaluate(element => getComputedStyle(element).maskImage)).not.toBe('none')
    expect(await icon.evaluate(element => getComputedStyle(element).animationName)).toBe('none')
})
