import {Component, css} from '../component.js'
import type {ComponentProps, CapillaryUiChild} from '../component.js'
import {componentClass} from '../controlUtils.js'
import {Button} from '../menu/button.js'
import type {TextComparisonLine, TextComparisonResult} from './textComparison.js'

export type TextComparisonView = 'unified' | 'split'
export interface TextComparisonProps extends ComponentProps {
    result: TextComparisonResult
    label: string
    beforeLabel: string
    afterLabel: string
    /** Initial local presentation only; the comparison result is caller-owned. */
    initialView?: TextComparisonView
}

/** Read-only, inert line comparison. No filesystem, mutation or patch actions. */
export class TextComparison extends Component<TextComparisonProps> {
    static override liveProps: readonly string[] = []
    static override hostName = 'text-comparison'
    static override dependencies = [Button]
    private view: TextComparisonView

    constructor(props: TextComparisonProps) {
        super(props)
        this.view = props.initialView ?? 'unified'
        if (this.view !== 'unified' && this.view !== 'split') throw new TypeError('Unknown text comparison view')
    }
    private select(view: TextComparisonView): void { this.view = view; this.update() }
    private scrollKey(event: KeyboardEvent): void {
        if (event.target !== event.currentTarget || event.altKey || event.ctrlKey || event.metaKey
            || (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight')) return
        const owner = event.currentTarget as HTMLElement
        if (owner.scrollWidth <= owner.clientWidth) return
        owner.scrollLeft += event.key === 'ArrowRight' ? 40 : -40
        event.preventDefault()
    }
    private text(line: TextComparisonLine | undefined): CapillaryUiChild {
        return line == null ? null : <>{line.text}{line.ending === 'none'
            ? <small className="no-newline">{this.capillaryUiMessage('textComparisonNoNewline')}</small>
            : line.kind !== 'context' ? <small className="line-ending">{this.capillaryUiMessage('textComparisonEnding')(line.ending.toUpperCase())}</small> : null}</>
    }
    private unified(): CapillaryUiChild {
        return <table className="unified"><caption>{this.props.beforeLabel} → {this.props.afterLabel}</caption>
            <thead><tr><th scope="col">{this.props.beforeLabel}</th><th scope="col">{this.props.afterLabel}</th>
                <th scope="col">{this.capillaryUiMessage('textComparisonChange')}</th><th scope="col">{this.capillaryUiMessage('textComparisonText')}</th></tr></thead>
            <tbody>{this.props.result.rows.map((line, index) => <tr key={index} data-kind={line.kind}>
                <td className="number">{line.beforeLine}</td><td className="number">{line.afterLine}</td>
                <td className="sign">{line.kind === 'addition' ? '+' : line.kind === 'deletion' ? '−' : ' '}</td>
                <td className="text">{this.text(line)}</td></tr>)}</tbody></table>
    }
    private split(): CapillaryUiChild {
        const aligned: {before: TextComparisonLine | undefined; after: TextComparisonLine | undefined}[] = []
        const rows = this.props.result.rows
        for (let i = 0; i < rows.length;) {
            if (rows[i]!.kind === 'context') {
                aligned.push({before: rows[i], after: rows[i]}); i++; continue
            }
            const deleted: TextComparisonLine[] = [], added: TextComparisonLine[] = []
            while (i < rows.length && rows[i]!.kind !== 'context') {
                const line = rows[i++]!
                if (line.kind === 'deletion') deleted.push(line)
                else added.push(line)
            }
            for (let j = 0; j < Math.max(deleted.length, added.length); j++) aligned.push({before: deleted[j], after: added[j]})
        }
        return <table className="split"><colgroup><col className="gutter"/><col className="marker"/><col/><col className="gutter"/><col className="marker"/><col/></colgroup><caption>{this.props.beforeLabel} → {this.props.afterLabel}</caption>
            <thead><tr><th scope="colgroup" colspan={3}>{this.props.beforeLabel}</th><th scope="colgroup" colspan={3}>{this.props.afterLabel}</th></tr></thead>
            <tbody>{aligned.map((row, index) => <tr key={index}>
                <td className="number" data-kind={row.before?.kind}>{row.before?.beforeLine}</td>
                <td className="sign" data-kind={row.before?.kind}>{row.before?.kind === 'deletion' ? '−' : ' '}</td>
                <td className="text" data-kind={row.before?.kind}>{this.text(row.before)}</td>
                <td className="number" data-kind={row.after?.kind}>{row.after?.afterLine}</td>
                <td className="sign" data-kind={row.after?.kind}>{row.after?.kind === 'addition' ? '+' : ' '}</td>
                <td className="text" data-kind={row.after?.kind}>{this.text(row.after)}</td>
            </tr>)}</tbody></table>
    }
    render(): CapillaryUiChild {
        const {result, label} = this.props
        const Host = this.Host
        const summary = result.complete
            ? this.capillaryUiMessage('textComparisonComplete')(result.additions, result.deletions, result.before.lines!, result.after.lines!)
            : this.capillaryUiMessage('textComparisonUnavailable')(this.capillaryUiMessage({
                'incomplete-input': 'textComparisonIncompleteInput', 'character-limit': 'textComparisonCharacterLimit',
                'line-limit': 'textComparisonLineLimit', 'computation-limit': 'textComparisonComputationLimit',
            }[result.reason] as 'textComparisonIncompleteInput' | 'textComparisonCharacterLimit' | 'textComparisonLineLimit' | 'textComparisonComputationLimit'))
        return <Host role="group" aria-label={label} data-view={this.view} className={componentClass(this.props) || null}>
            <div className="summary">{summary}</div>
            <div className="limits">{this.capillaryUiMessage('textComparisonLimits')(result.limits.maxCharacters, result.limits.maxLines, result.limits.maxCells)}</div>
            {result.complete ? <>
                <div className="views" role="group" aria-label={this.capillaryUiMessage('textComparisonView')}>
                    <Button label={this.capillaryUiMessage('textComparisonUnified')} pressed={this.view === 'unified'} onClick={() => this.select('unified')} />
                    <Button label={this.capillaryUiMessage('textComparisonSplit')} pressed={this.view === 'split'} onClick={() => this.select('split')} />
                </div>
                <p className="narrow-fallback">{this.capillaryUiMessage('textComparisonNarrow')}</p>
                <div className="scroll" dir="ltr" onKeyDown={(event: KeyboardEvent) => this.scrollKey(event)} role="region" aria-label={this.capillaryUiMessage('textComparisonRegion')(label)} tabIndex={0}>
                    {this.unified()}{this.view === 'split' ? this.split() : null}
                </div>
            </> : null}
        </Host>
    }
    static override css = css`
        & { display: block; min-inline-size: 0; max-inline-size: 100%; container-type: inline-size; color: var(--ui-text-color); }
        & .summary { font-weight: 600; }
        & .limits { color: var(--ui-muted-text-color); font-size: .875em; margin-block: .25rem .5rem; }
        & .views { display: flex; gap: .25rem; margin-block-end: .5rem; }
        & .scroll { max-block-size: 28rem; overflow: auto; border: 1px solid var(--ui-border-color, currentColor); user-select: text; }
        & .scroll:focus-visible { outline: 2px solid var(--focus-color, currentColor); outline-offset: 2px; }
        & table { border-collapse: collapse; min-inline-size: 100%; font: inherit; }
        & caption { text-align: start; padding: .375rem; }
        & th { text-align: start; font-weight: 600; background: var(--panel-background); padding: .25rem .5rem; }
        & td { vertical-align: top; padding: 0 .375rem; line-height: 1.6; }
        & .number, & .sign { font-family: monospace; direction: ltr; text-align: end; color: var(--ui-muted-text-color); user-select: none; white-space: nowrap; }
        & .text { font-family: monospace; white-space: pre; unicode-bidi: plaintext; direction: ltr; }
        & .split { table-layout: fixed; inline-size: 100%; }
        & .split .gutter { inline-size: 4ch; }
        & .split .marker { inline-size: 2ch; }
        & .split .text { white-space: pre-wrap; overflow-wrap: anywhere; }
        & [data-kind="addition"] { background: color-mix(in srgb, var(--positive-color) 12%, transparent); }
        & [data-kind="deletion"] { background: color-mix(in srgb, var(--negative-color) 12%, transparent); }
        & .line-ending { margin-inline-start: 1rem; font-size: .8em; }
        & .no-newline { display: block; font: inherit; font-style: italic; white-space: normal; }
        & .narrow-fallback { display: none; }
        &[data-view="split"] .unified { display: none; }
        @container (max-width: 44rem) {
            &[data-view="split"] .unified { display: table; }
            &[data-view="split"] .split { display: none; }
            &[data-view="split"] .narrow-fallback { display: block; }
        }
        @media (forced-colors: active) {
            & .scroll { border-color: CanvasText; }
            & [data-kind="addition"], & [data-kind="deletion"] { background: Canvas; color: CanvasText; }
            & .number, & .sign { color: CanvasText; }
        }
    `
}
