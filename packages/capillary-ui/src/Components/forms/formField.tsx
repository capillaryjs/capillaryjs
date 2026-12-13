import {Component, css} from '../component.js'
import type {CapillaryUiChild, ComponentProps, LivePropContract} from '../component.js'
import {componentClass} from '../controlUtils.js'
import {Tooltip} from '../dialog/tooltip.js'
import {Icon} from '../menu/icon.js'
import {formatErrorMessage} from '../status/statusPresentation.js'

const checkableControl = `:is(cap-checkbox, cap-tricheckbox, cap-quadcheckbox, cap-radiobutton, cap-radiogroup,
    input[type="checkbox"], input[type="radio"], fieldset:has(input[type="radio"]))`

export interface FormFieldControlProps {
    readonly id: string
    readonly ariaDescribedBy?: string
    readonly ariaInvalid: boolean
    readonly required: boolean
}
export interface FormFieldProps extends ComponentProps, LivePropContract<'error' | 'required' | 'suggested'> {
    controlId: string
    /** Use null when the associated control supplies its own label. */
    label: CapillaryUiChild
    help?: CapillaryUiChild
    error?: unknown
    required?: boolean
    /** Marks a proposed value independently of required validation. */
    suggested?: boolean
    /** Pass these associations to one control; values stay app-owned. */
    control: (props: FormFieldControlProps) => CapillaryUiChild
    children?: never
}
export class FormField extends Component<FormFieldProps> {
    static override hostName = 'formfield'
    static override liveProps = ['error', 'required', 'suggested'] as const
    static override dependencies = [Icon, Tooltip]
    render(): CapillaryUiChild {
        const {controlId, label, help, error, required = false, suggested = false, control} = this.props
        if (!controlId?.trim() || typeof control !== 'function') throw new TypeError('FormField requires controlId and control')
        const suggestedId = suggested ? `${controlId}-suggested` : null
        const suggestedLabel = this.capillaryUiMessage('formFieldSuggested')
        const description = [
            suggestedId,
            help == null ? null : `${controlId}-help`,
            error == null ? null : `${controlId}-field-error`,
        ].filter(Boolean).join(' ') || undefined
        const Host = this.Host
        return <Host className={componentClass(this.props) || null} data-cap-suggested={suggested ? '' : null}>
            {label == null ? null : <label htmlFor={controlId}>{label}</label>}
            <div className="cap-field-control">
                {control({id: controlId, ...(description ? {ariaDescribedBy: description} : {}), ariaInvalid: error != null, required})}
                {suggestedId == null ? null : <Tooltip id={`${controlId}-suggestion-review`}
                    text={this.capillaryUiMessage('formFieldSuggestionReview')}
                    trigger={({ariaDescribedBy, triggerRef}) =>
                        <span className="cap-field-suggestion-icon" role="img" tabIndex={0}
                            aria-label={suggestedLabel} aria-describedby={ariaDescribedBy} ref={triggerRef}>
                            <Icon name="lightbulb" />
                        </span>
                    } />}
            </div>
            {suggestedId == null ? null : <span id={suggestedId} hidden>{suggestedLabel}</span>}
            {help == null ? null : <div id={`${controlId}-help`} className="cap-field-help">{help}</div>}
            {error == null ? null : <div id={`${controlId}-field-error`} className="cap-field-error" role="alert">{formatErrorMessage(error, '')}</div>}
        </Host>
    }
    static override css = css`
        & { display: grid; grid-template-columns: minmax(0, 1fr); gap: .25rem .75rem; min-inline-size: 0; }
        & > label { align-self: center; overflow-wrap: anywhere; }
        & > .cap-field-control {
            position: relative;
            min-inline-size: 0;
            anchor-scope: --cap-suggestion-edge;
            --_cap-suggestion-size: var(--status-icon-size, 1rem);
            --_cap-suggestion-error-offset: 0px;
        }
        & > .cap-field-control:has(> ${checkableControl}) {
            padding-inline-end: calc(var(--_cap-suggestion-size) + max(var(--space-xs, 0px), .25rem));
        }
        &:has(> label) > .cap-field-control { --input-width: 100%; --input-min-width: 0px; }
        &:has(> label) > .cap-field-control > :first-child { inline-size: 100%; }
        &[data-cap-suggested] > .cap-field-control {
            --input-background: var(--input-background-suggested);
            --dropdown-underlay-background: var(--input-background-suggested);
        }
        &[data-cap-suggested] > .cap-field-control:has(> ${checkableControl}) {
            background-color: var(--input-background-suggested);
            border-radius: var(--radius-sm);
        }
        &[data-cap-suggested] > .cap-field-control >
            :is(input:not([type="hidden"], [type="checkbox"], [type="radio"]), select, textarea):not(:disabled, [readonly]) {
            background-color: var(--input-background-suggested);
        }
        &[data-cap-suggested] > .cap-field-control > :is(cap-textbox, cap-datepicker, cap-timepicker, cap-datetimepicker) > input,
        &[data-cap-suggested] > .cap-field-control > cap-textarea > textarea,
        &[data-cap-suggested] > .cap-field-control > cap-dropdown > cap-selectshell,
        &[data-cap-suggested] > .cap-field-control > cap-combobox > .cap-combo-shell,
        &[data-cap-suggested] > .cap-field-control > cap-toggle > cap-options,
        &[data-cap-suggested] > .cap-field-control > cap-button > button,
        &[data-cap-suggested] > .cap-field-control > cap-progressbar > cap-content,
        &[data-cap-suggested] > .cap-field-control > cap-radiogroup > fieldset > cap-radiobutton:has(input:checked),
        &[data-cap-suggested] > .cap-field-control >
            :is(input:not([type="hidden"], [type="checkbox"], [type="radio"]), select, textarea) {
            anchor-name: --cap-suggestion-edge;
        }
        & > .cap-field-control:has(cap-error):not(:has(> ${checkableControl})) {
            --_cap-suggestion-error-offset: calc(var(--_cap-suggestion-size) + .125rem);
        }
        & > .cap-field-control > cap-tooltip > .cap-field-suggestion-icon {
            position: absolute;
            position-anchor: --cap-suggestion-edge;
            z-index: 3;
            inset-block-start: -.375rem;
            inset-block-start: calc(anchor(start, .25rem) - var(--_cap-suggestion-size) * .625);
            inset-inline-end: var(--_cap-suggestion-error-offset);
            inset-inline-end: calc(anchor(end, 0px) - var(--_cap-suggestion-size) / 2 + var(--_cap-suggestion-error-offset));
            display: grid;
            place-items: center;
            inline-size: var(--_cap-suggestion-size);
            block-size: var(--_cap-suggestion-size);
            box-sizing: border-box;
            border-radius: 50%;
            cursor: help;
            color: var(--palette-contrast-light, #fff);
            background-color: color-mix(in srgb, var(--ui-accent-color) 65%, var(--palette-dark));
        }
        & > .cap-field-control:has(> ${checkableControl}) > cap-tooltip > .cap-field-suggestion-icon {
            inset-block-start: calc(50% - var(--_cap-suggestion-size) / 2);
            inset-block-start: calc(anchor(center, 50%) - var(--_cap-suggestion-size) / 2);
            inset-inline-end: 0;
        }
        & .cap-field-suggestion-icon > cap-icon { font-size: calc(var(--status-icon-size, 1rem) * .68); }
        & .cap-field-suggestion-icon:focus-visible {
            outline: 2px solid var(--focus-color, currentColor);
            outline-offset: 2px;
        }
        @media (forced-colors: active) {
            & > .cap-field-control > cap-tooltip > .cap-field-suggestion-icon {
                background-color: Canvas;
                border: 1px solid CanvasText;
            }
        }
        & .cap-field-help { font-size: .9em; overflow-wrap: anywhere; }
        & .cap-field-error { color: var(--error-color); white-space: pre-wrap; overflow-wrap: anywhere; }
    `
}

export interface FormLayoutProps extends ComponentProps {}
/** Responsive aligned fields; no form values, validation or submission policy. */
export class FormLayout extends Component<FormLayoutProps> {
    static override hostName = 'formlayout'
    static override dependencies = [FormField]
    render(): CapillaryUiChild {
        const Host = this.Host
        return <Host className={componentClass(this.props) || null}><div>{this.props.children}</div></Host>
    }
    static override css = css`
        & { display: block; container-type: inline-size; min-inline-size: 0; }
        & > div { display: grid; grid-template-columns: fit-content(40%) minmax(0, 1fr); gap: .5rem .75rem; }
        & > div > * { grid-column: 1 / -1; }
        & > div > cap-formfield { grid-template-columns: subgrid; }
        & > div > cap-formfield > :is(.cap-field-help, .cap-field-error) { grid-column: 2; }
        @container (max-width: 30rem) {
            & > div { grid-template-columns: minmax(0, 1fr); }
            & > div > cap-formfield > :is(.cap-field-help, .cap-field-error) { grid-column: 1; }
        }
    `
}
