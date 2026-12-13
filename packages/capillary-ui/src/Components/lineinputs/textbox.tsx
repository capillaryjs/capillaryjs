import {AnchoredTooltip} from '../dialog/tooltip.js'
import {disabledHost, disabledReason, disabledTooltip} from '../dialog/disabled.js'
import type {Disabled} from '../dialog/disabled.js'
import {FetchState} from '@capillaryjs/capillary'
import {css} from '../component.js'
import type {ComponentDependency, CapillaryUiChild, LivePropContract, Ref} from '../component.js'
import {
    componentClass,
    controlId,
    createValueEmitter,
    invoke,
} from '../controlUtils.js'
import type {ValueControlProps, ValueEmitter} from '../controlUtils.js'
import {ErrorMessage} from '../status/statusPresentation.js'
import {LabeledInputControl} from './LabeledInputControl.js'
import {inputDescription} from './inputDescription.js'
import type {InputDescriptionProps} from './inputDescription.js'
import {requiredInputInvalidSelector, requiredPresentationCss} from './requiredPresentation.js'
import {
    CommandInvocationPresentation,
    commandSource,
    validateCommandInteractionOptions,
} from '../commandSupport.js'
import type {CommandAction, CommandInteractionOptions} from '../commandSupport.js'

const textboxLiveProps = ['disabled', 'required', 'readOnly', 'busy', 'error'] as const

interface TextboxCommonProps extends ValueControlProps<string>,
    LivePropContract<(typeof textboxLiveProps)[number]>, CommandInteractionOptions, InputDescriptionProps {
    id?: string | number | null
    label?: CapillaryUiChild
    placeholder?: string
    type?: string
    list?: string
    name?: string
    disabled?: Disabled
    required?: boolean
    readOnly?: boolean
    busy?: boolean
    error?: unknown
    autoComplete?: string
    autoCapitalize?: string
    spellCheck?: boolean
    inputMode?: string
    min?: number | string
    max?: number | string
    step?: number | string
    minLength?: number
    maxLength?: number
    pattern?: string
    ariaLabel?: string
    inputRef?: Ref<HTMLInputElement>
    /** Defaults to true when `changeCommand` is supplied. */
    disableWhileRunning?: boolean
    onInput?: (value: string, event: Event) => void
}

export type TextboxProps = TextboxCommonProps & (
    | {changeCommand: CommandAction<string>; onChange?: never}
    | {changeCommand?: never; onChange?: (value: string, event: Event) => void}
)

export class Textbox extends LabeledInputControl<TextboxProps> {
    static override liveProps = textboxLiveProps
    static override dependencies: ComponentDependency[] = [AnchoredTooltip, ErrorMessage]
    readonly inputId: string
    readonly errorId: string
    readonly valueEmitter: ValueEmitter<string>
    private lastCommittedValue: string
    private readonly commandPresentation = new CommandInvocationPresentation(() => this.update())

    constructor(props: TextboxProps = {}) {
        super(props)
        this.inputId = controlId('textbox', props.id)
        this.errorId = `${this.inputId}-error`
        if (props.changeCommand != null && props.onChange != null) {
            throw new TypeError('Textbox changeCommand and onChange are mutually exclusive')
        }
        validateCommandInteractionOptions(props)
        this.valueEmitter = createValueEmitter(this, props, '', 'textbox value')
        this.lastCommittedValue = this.valueEmitter.get() ?? ''
    }

    initialize(): void {
        this.watch(this.valueEmitter)
    }

    render(): CapillaryUiChild {
        const {
            label,
            placeholder,
            type = 'text',
            list,
            name,
            disabled = false,
            required = false,
            readOnly = false,
            busy = false,
            error = null,
            autoComplete,
            autoCapitalize,
            spellCheck,
            inputMode,
            min,
            max,
            step,
            minLength,
            maxLength,
            pattern,
            ariaLabel,
            inputRef,
            changeCommand,
            disableWhileRunning = true,
            commandErrors = 'inline',
            onCommandInvocationError,
            onInput,
            onChange,
        } = this.props
        this.commandPresentation.reconcile(changeCommand)
        const value = this.valueEmitter.get() ?? ''
        const command = commandSource(changeCommand)
        const commandRunning = command == null ? false : this.read(command.isRunning)
        const valueFetchState = this.valueEmitter.getFetchState()
        const valueLoading = valueFetchState === FetchState.Initial || valueFetchState === FetchState.Loading
        const commandError = commandErrors === 'external' || command == null
            ? null : this.snapshot(command).error
        const invocationError = this.commandPresentation.error(commandErrors)
        const isBusy = busy || valueLoading || commandRunning
        const displayedError = error ?? invocationError ?? commandError
        const reason = disabledReason(disabled)
        const isDisabled = reason != null || (commandRunning && disableWhileRunning)

        const reasonId = `${this.inputId}-disabled`
        const Host = this.Host
        return <Host {...disabledHost(reason, reasonId, label == null ? {label: ariaLabel} : {labelledBy: `${this.inputId}-label`})} className={componentClass(this.props) || null}>
            {label == null ? null : <label id={`${this.inputId}-label`} htmlFor={this.inputId}>{label}</label>}
            <input
                id={this.inputId}
                name={name}
                type={type}
                list={list}
                value={value}
                placeholder={placeholder}
                disabled={isDisabled}
                required={required}
                readOnly={readOnly}
                autoComplete={autoComplete}
                autoCapitalize={autoCapitalize}
                spellcheck={spellCheck}
                inputMode={inputMode}
                min={min}
                max={max}
                step={step}
                minLength={minLength}
                maxLength={maxLength}
                pattern={pattern}
                ref={inputRef}
                aria-label={label == null ? ariaLabel : null}
                aria-busy={isBusy ? 'true' : null}
                data-cap-busy-visible={this.presentBusy(isBusy && displayedError == null) ? '' : null}
                {...inputDescription(this.props, displayedError, this.errorId)}
                onInput={(event: Event) => {
                    if (readOnly || isDisabled) {
                        ;(event.currentTarget as HTMLInputElement).value = value
                        return
                    }
                    const nextValue = eventValue(event, 'textbox input')
                    this.valueEmitter.set(nextValue, 'textbox input')
                    invoke(onInput, nextValue, event)
                }}
                onChange={(event: Event) => {
                    if (readOnly || isDisabled) return
                    const nextValue = eventValue(event, 'textbox change')
                    invoke(onChange, nextValue, event)
                    if (changeCommand != null && nextValue !== this.lastCommittedValue) {
                        this.lastCommittedValue = nextValue
                        this.commandPresentation.invoke(changeCommand, nextValue, event, {
                            commandErrors,
                            onCommandInvocationError,
                        })
                    }
                }}
            />
            {displayedError == null ? null : <ErrorMessage id={this.errorId} error={displayedError} />}
            {disabledTooltip(reason, reasonId)}
        </Host>
    }

    static override hostName = 'textbox'

    static override css = css`
        & {
            display: grid;
            grid-template-columns: minmax(var(--input-min-width, 6rem), 1fr);
            align-items: center;
            min-width: 0;
        }

        &:has(> label) {
            grid-template-columns: max-content minmax(var(--input-min-width, 6rem), 1fr);
        }

        & > input {
            min-height: var(--control-min-height, 2em);
            width: var(--input-width, 15rem);
            max-width: 100%;
            min-width: var(--input-min-width, 6rem);
            margin: 0;
            padding: var(--ui-control-padding);
            color: var(--input-color);
            background: var(--input-background);
            border: var(--input-border);
            border-radius: var(--ui-border-radius);
            box-shadow: var(--input-shadow);
            box-sizing: border-box;
            font: inherit;
            appearance: none;
            pointer-events: all;
            user-select: text;
            white-space: nowrap;
            cursor: text;
            margin-left: auto;
        }

        & > input:disabled {
            color: var(--input-color-disabled);
            background: var(--input-background-disabled);
            border-color: var(--ui-input-border-disabled);
            cursor: not-allowed;
        }

        & > input[type="range"] {
            appearance: auto;
            padding: 0;
            background: transparent;
            border: 0;
            box-shadow: none;
            accent-color: var(--ui-accent-color, auto);
            cursor: pointer;
        }

        & > input[type="range"]:disabled { cursor: not-allowed; }

        & > input[readonly]:not(:disabled) {
            color: var(--input-color-readonly);
            background: var(--input-background-readonly);
            border: var(--input-border-readonly);
            box-shadow: var(--input-shadow-readonly);
            cursor: text;
        }

${requiredPresentationCss({
            outlineSelector: `& > input${requiredInputInvalidSelector}`,
            indicatorSelector: `&:has(> input${requiredInputInvalidSelector})`,
            indicatorInsetBlockStart: 'max(calc(var(--control-row-padding-block, .25em) + .15em), .3em)',
            indicatorInsetInlineEnd: '.35em',
        })}
        & > input:focus-visible {
            outline: 2px solid transparent;
            outline-offset: 1px;
            box-shadow: var(--focus-ring);
        }

        & > input[data-cap-busy-visible]:not([aria-invalid="true"]) {
            background: var(--working-background-image), var(--input-background);
            background-repeat: repeat, no-repeat;
            background-size: 2rem 2rem, 100% 100%;
            animation: cap-working-progress .55s linear infinite;
        }

        & > input:disabled[data-cap-busy-visible]:not([aria-invalid="true"]) {
            background: var(--working-background-image), var(--input-background-disabled);
            background-repeat: repeat, no-repeat;
            background-size: 2rem 2rem, 100% 100%;
        }

        & > input[readonly]:not(:disabled)[data-cap-busy-visible]:not([aria-invalid="true"]) {
            background: var(--working-background-image), var(--input-background-readonly);
            background-repeat: repeat, no-repeat;
            background-size: 2rem 2rem, 100% 100%;
        }

        & > input[aria-invalid="true"] {
            border-color: var(--error-control-border);
            box-shadow: var(--error-control-shadow);
        }

        @media (prefers-reduced-motion: reduce) {
            & > input[data-cap-busy-visible] {
                animation: none !important;
            }
        }

        @media (forced-colors: active) {
            & > input[aria-invalid="true"] {
                outline: 2px solid Mark;
                outline-offset: 1px;
            }
        }
    `
}

function eventValue(event: Event, purpose: string): string {
    const target = event.currentTarget
    if (target == null || typeof Reflect.get(target, 'value') !== 'string') {
        throw new TypeError(`${purpose} requires a value-bearing event target`)
    }
    return Reflect.get(target, 'value') as string
}
