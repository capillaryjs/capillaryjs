import {OptionGroup, OptionGroupHeaderEnd, css, readDeclarativeRegions} from '@capillaryjs/capillary-ui'
import type {CapillaryUiChild, OptionGroupBaseProps} from '@capillaryjs/capillary-ui'

export interface CollapsibleOptionGroupProps extends OptionGroupBaseProps {
    /** Start collapsed instead of expanded. */
    collapsed?: boolean
}

/** OptionGroup with an expand/collapse toggle button in the legend. */
export class CollapsibleOptionGroup<
    TProps extends CollapsibleOptionGroupProps = CollapsibleOptionGroupProps,
> extends OptionGroup<TProps> {
    readonly contentId: string
    private collapsed: boolean

    constructor(props: TProps) {
        super(props)
        this.collapsed = props.collapsed ?? false
        this.contentId = `${this.groupId}-content`
    }

    override render(): CapillaryUiChild {
        if (this.props.headerEnd != null) {
            throw new Error(
                'CollapsibleOptionGroup trailing header content must use a direct OptionGroupHeaderEnd child',
            )
        }
        const {content, regions} = readDeclarativeRegions(
            'CollapsibleOptionGroup',
            this.props.children,
            {headerEnd: OptionGroupHeaderEnd},
        )
        return this.renderOptionGroup(content, regions.headerEnd ?? null)
    }

    private toggle(): void {
        this.collapsed = !this.collapsed
        this.update()
    }

    protected override renderOptionGroup(content: CapillaryUiChild, headerEnd: CapillaryUiChild): CapillaryUiChild {
        return super.renderOptionGroup(<div id={this.contentId} hidden={this.collapsed}>{content}</div>, headerEnd)
    }

    protected override optionGroupFieldsetClass(): string { return 'cap-working' }

    protected override renderOptionGroupLegend(label: CapillaryUiChild, headerEnd: CapillaryUiChild, disabled: boolean): CapillaryUiChild {
        const {ariaLabel} = this.props
        return <legend inert={disabled}>
            <button type="button" className="cap-collapse-toggle" disabled={disabled}
                aria-label={ariaLabel ?? (label == null ? 'Toggle options' : null)}
                aria-labelledby={ariaLabel == null && label != null ? `${this.groupId}-label` : null}
                aria-expanded={String(!this.collapsed)} aria-controls={this.contentId}
                onClick={() => {if (!this.props.disabled) this.toggle()}}>
                {this.collapsed ? '▸' : '▾'}
            </button>
            {label != null ? <span id={`${this.groupId}-label`}>{label}</span> : null}
            {headerEnd}
        </legend>
    }

    static override hostName = 'collapsible-option-group'

    static override css = css`
        & > fieldset > legend > button.cap-collapse-toggle {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            width: 1.2em;
            height: 1.2em;
            padding: 0;
            border: 0;
            border-radius: var(--ui-border-radius);
            background: transparent;
            color: inherit;
            font: inherit;
            cursor: pointer;
            flex: 0 0 auto;
            user-select: none;
        }

        & > fieldset > legend > button.cap-collapse-toggle:hover {
            background: var(--button-background-hover, rgba(0, 0, 0, 0.05));
        }

        & > fieldset > legend > button.cap-collapse-toggle:focus-visible {
            outline: 2px solid var(--focus-color, var(--ui-accent-color));
            outline-offset: 1px;
        }

        & > fieldset > div {
            display: contents;
        }

        & > fieldset > div[hidden] {
            display: none;
        }
    `
}
