import {AnchoredTooltip} from '../../dialog/tooltip.js'
import {disabledHost, disabledReason, disabledTooltip} from '../../dialog/disabled.js'
import type {Disabled} from '../../dialog/disabled.js'
import {css} from '../../component.js'
import type {ComponentDependency, ComponentProps, CapillaryUiChild, LivePropContract} from '../../component.js'
import {CheckableControl} from '../CheckableControl.js'
import {inputDescription} from '../inputDescription.js'
import type {InputDescriptionProps} from '../inputDescription.js'
import {
    componentClass,
    controlId,
    createValueEmitter,
    describeState,
    invoke,
} from '../../controlUtils.js'
import type {ValueControlProps, ValueEmitter} from '../../controlUtils.js'
import {ErrorMessage} from '../../status/statusPresentation.js'
import {FilterMode} from '../../../util/filterMode.js'
import type {FilterModeValue} from '../../../util/filterMode.js'
import {
    CommandInvocationPresentation,
    commandSource,
    validateCommandInteractionOptions,
} from '../../commandSupport.js'
import type {CommandAction, CommandInteractionOptions} from '../../commandSupport.js'

export type CheckboxValue = string | number | boolean
export type CheckboxSymbol<TValue extends CheckboxValue = FilterModeValue> = readonly [
    symbol: CapillaryUiChild,
    value: TValue,
]

/** Semantic-state paint belongs only to the tri- and quad-state controls.
 * A two-state Checkbox also uses `prefer` for its checked value, but its
 * selected surface is an ordinary theme selection, not a semantic-neutral
 * filter state. */
export const semanticCheckboxCss = css`
    & > label > input[value="require"] + cap-checkshell {
        color: var(--checkbox-positive-color);
        background: var(--checkbox-positive-background);
        background-color: var(--palette-status-positive);
        border: var(--checkbox-positive-border);
        box-shadow: var(--checkbox-positive-shadow);
    }

    & > label > input[value="deny"] + cap-checkshell {
        color: var(--checkbox-negative-color);
        background: var(--checkbox-negative-background);
        background-color: var(--palette-status-negative);
        border: var(--checkbox-negative-border);
        box-shadow: var(--checkbox-negative-shadow);
    }

    & > label > input[value="prefer"] + cap-checkshell {
        color: var(--checkbox-neutral-color);
        background: var(--checkbox-neutral-background);
        background-color: var(--palette-status-neutral);
        border: var(--checkbox-neutral-border);
        box-shadow: var(--checkbox-neutral-shadow);
    }
`

const checkboxLiveProps = ['disabled', 'required', 'readOnly', 'busy', 'error'] as const

interface CheckboxCommonProps<TValue extends CheckboxValue = FilterModeValue>
    extends ValueControlProps<TValue>, LivePropContract<(typeof checkboxLiveProps)[number]>, CommandInteractionOptions, InputDescriptionProps {
    id?: string | number | null
    symbols?: readonly CheckboxSymbol<TValue>[]
    initialSemanticState?: TValue
    label?: CapillaryUiChild
    /** Text alternative used by Capillary UI's state announcement when `label` is rich content. */
    ariaLabel?: string
    disabled?: Disabled
    required?: boolean
    /** Keeps the checkbox focusable while preventing state changes. */
    readOnly?: boolean
    busy?: boolean
    error?: unknown
    name?: string
    /** Defaults to true when `changeCommand` is supplied. */
    disableWhileRunning?: boolean
}

export type CheckboxProps<TValue extends CheckboxValue = FilterModeValue> =
    CheckboxCommonProps<TValue> & (
        | {changeCommand: CommandAction<TValue>; onChange?: never}
        | {changeCommand?: never; onChange?: (value: TValue, event: Event | null) => void}
    )

/** Keyboard-operable semantic state cycler. */
export class Checkbox<TValue extends CheckboxValue = FilterModeValue>
    extends CheckableControl<CheckboxProps<TValue>> {
    static override liveProps = checkboxLiveProps
    static override dependencies: ComponentDependency[] = [AnchoredTooltip, ErrorMessage]
    static symbols: readonly CheckboxSymbol<FilterModeValue>[] = [
        ['☐', FilterMode.Neutral],
        ['✓', FilterMode.Prefer],
    ]
    static defaultSemanticState = FilterMode.Neutral

    readonly symbols: readonly CheckboxSymbol<TValue>[]
    readonly valueEmitter: ValueEmitter<TValue>
    readonly semanticStateEmitter: ValueEmitter<TValue>
    readonly inputId: string
    readonly errorId: string
    private readonly commandPresentation = new CommandInvocationPresentation(() => this.update())

    constructor(props: CheckboxProps<TValue> = {}) {
        super(props)
        this.inputId = controlId('checkbox', props.id)
        this.errorId = `${this.inputId}-error`
        if (props.changeCommand != null && props.onChange != null) {
            throw new TypeError('Checkbox changeCommand and onChange are mutually exclusive')
        }
        validateCommandInteractionOptions(props)
        const componentType = this.constructor as typeof Checkbox
        // Static members cannot carry the instance's generic state parameter;
        // subclasses validate the tuple values before this boundary is used.
        const currentValue = props.valueEmitter?.get()
        const booleanState = typeof props.initialSemanticState === 'boolean'
            || typeof props.defaultValue === 'boolean'
            || typeof props.initialValue === 'boolean'
            || typeof props.value === 'boolean'
            || typeof currentValue === 'boolean'
        const booleanSymbols = [[null, false], ['✓', true]] as const
        this.symbols = props.symbols
            ?? (booleanState
                ? booleanSymbols as unknown as readonly CheckboxSymbol<TValue>[]
                : componentType.symbols as unknown as readonly CheckboxSymbol<TValue>[])
        validateSymbols(this.symbols)
        const fallback = props.initialSemanticState
            ?? (booleanState ? false as TValue : componentType.defaultSemanticState as TValue)
            ?? this.symbols[0]![1]
        const emitterProps: CheckboxProps<TValue> = {...props}
        if (emitterProps.defaultValue == null && props.initialSemanticState != null) {
            emitterProps.defaultValue = props.initialSemanticState
        }
        this.valueEmitter = createValueEmitter<TValue>(this, emitterProps, fallback,
            'checkbox semantic state')
        // Compatibility alias used by filter controls.
        this.semanticStateEmitter = this.valueEmitter
    }

    initialize(): void {
        this.watch(this.valueEmitter)
    }

    cycleState(direction = 1, event: Event | null = null): void {
        if (this.props.disabled || this.props.readOnly) return
        const currentIndex = this.symbols.findIndex(([, state]) =>
            Object.is(state, this.valueEmitter.get()))
        const baseIndex = currentIndex < 0 ? 0 : currentIndex
        const nextIndex = (baseIndex + direction + this.symbols.length) % this.symbols.length
        const nextValue = this.symbols[nextIndex]![1]
        this.valueEmitter.set(nextValue, 'checkbox state changed')
        invoke(this.props.onChange, nextValue, event)
    }

    render(): CapillaryUiChild {
        const {
            label = this.props.value ?? this.capillaryUiMessage('checkboxOptionLabel'),
            ariaLabel,
            disabled = false,
            required = false,
            readOnly = false,
            busy = false,
            error = null,
            changeCommand,
            disableWhileRunning = true,
            commandErrors = 'inline',
            onCommandInvocationError,
        } = this.props
        this.commandPresentation.reconcile(changeCommand)
        const command = commandSource(changeCommand)
        const commandRunning = command == null ? false : this.read(command.isRunning)
        const commandError = commandErrors === 'external' || command == null
            ? null : this.snapshot(command).error
        const invocationError = this.commandPresentation.error(commandErrors)
        const isBusy = busy || commandRunning
        const displayedError = error ?? invocationError ?? commandError
        const reason = disabledReason(disabled)
        const isDisabled = reason != null || (commandRunning && disableWhileRunning)
        const semanticState = this.valueEmitter.get()
        const semanticIndex = this.symbols.findIndex(([, state]) =>
            Object.is(state, semanticState))
        const [symbol] = this.symbols[semanticIndex] ?? ['?', semanticState]
        // Bank2 uses the conventional neutral marker only to select the empty
        // checkbox surface; it is not visible glyph content.
        const shellSymbol = symbol === '☐' ? null : symbol
        const stateName = describeState(semanticState)
        const localizedStateName = this.localizedStateName(semanticState, stateName)
        const textLabel = ariaLabel ?? textAlternative(label)
        const checked = isCheckedSemanticState(this.symbols, semanticState)
        // Native required-checkbox validity means "must be checked", which
        // only maps to the two-state control. Tri/quad semantic states do not
        // have one unambiguous required value.
        const nativeRequired = required && this.symbols.length === 2

        const reasonId = `${this.inputId}-disabled`
        const Host = this.Host
        return <Host {...disabledHost(reason, reasonId, {label: textLabel ?? undefined})}
            className={componentClass(this.props) || null}
            data-state={stateName}
        >
            <label>
                <input
                    id={this.inputId}
                    type="checkbox"
                    checked={checked}
                    disabled={isDisabled}
                    required={nativeRequired}
                    aria-readonly={readOnly ? 'true' : null}
                    name={this.props.name}
                    value={String(semanticState)}
                    aria-busy={isBusy ? 'true' : null}
                data-cap-busy-visible={this.presentBusy(isBusy && displayedError == null) ? '' : null}
                    aria-label={textLabel == null
                        ? null
                        : this.capillaryUiMessage('checkboxStateLabel')(textLabel, localizedStateName)}
                    {...inputDescription(this.props, displayedError, this.errorId)}
                    onClick={(event: MouseEvent) => {
                        if (readOnly) event.preventDefault()
                    }}
                    onChange={(event: Event) => {
                        if (isDisabled) return
                        this.cycleState(1, event)
                        if (!readOnly && changeCommand != null) {
                            this.commandPresentation.invoke(changeCommand, this.valueEmitter.get(), event, {
                                commandErrors,
                                onCommandInvocationError,
                            })
                        }
                        // A native checkbox toggles its binary checked property before
                        // it emits change. Deny and Neutral both map to unchecked, so
                        // a VDOM patch can otherwise see the same checked prop as its
                        // previous render and leave that native toggle behind.
                        ;(event.currentTarget as HTMLInputElement).checked = isCheckedSemanticState(
                            this.symbols,
                            this.valueEmitter.get(),
                        )
                    }}
                    onKeyDown={(event: KeyboardEvent) => {
                        if (isDisabled || readOnly) return
                        if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
                            event.preventDefault()
                            this.cycleState(1, event)
                            if (changeCommand != null) {
                                this.commandPresentation.invoke(changeCommand, this.valueEmitter.get(), event, {
                                    commandErrors,
                                    onCommandInvocationError,
                                })
                            }
                        } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
                            event.preventDefault()
                            this.cycleState(-1, event)
                            if (changeCommand != null) {
                                this.commandPresentation.invoke(changeCommand, this.valueEmitter.get(), event, {
                                    commandErrors,
                                    onCommandInvocationError,
                                })
                            }
                        }
                    }}
                />
                <cap-checkshell aria-hidden="true">{shellSymbol}</cap-checkshell>
                {label}
            </label>
            {displayedError == null ? null : <ErrorMessage id={this.errorId} error={displayedError} />}
            {disabledTooltip(reason, reasonId)}
        </Host>
    }

    static override hostName = 'check-box'

    private localizedStateName(semanticState: TValue, fallback: string): string {
        if (semanticState === FilterMode.Deny) return this.capillaryUiMessage('filterModeDenyLabel')
        if (semanticState === FilterMode.Neutral) return this.capillaryUiMessage('filterModeNeutralLabel')
        if (semanticState === FilterMode.Prefer) return this.capillaryUiMessage('filterModePreferLabel')
        if (semanticState === FilterMode.Require) return this.capillaryUiMessage('filterModeRequireLabel')
        return fallback
    }

}

function textAlternative(label: CapillaryUiChild): string | null {
    return typeof label === 'string' || typeof label === 'number'
        ? String(label)
        : null
}

function validateSymbols<TValue extends CheckboxValue>(
    symbols: unknown,
): asserts symbols is readonly CheckboxSymbol<TValue>[] {
    if (!Array.isArray(symbols) || symbols.length === 0) {
        throw new TypeError('Checkbox symbols must be a non-empty tuple array')
    }
    for (const tuple of symbols) {
        if (!Array.isArray(tuple) || tuple.length < 2) {
            throw new TypeError('Checkbox symbols must be [symbol, state] tuples')
        }
    }
}

function isCheckedSemanticState<TValue extends CheckboxValue>(
    symbols: readonly CheckboxSymbol<TValue>[],
    semanticState: TValue,
): boolean {
    const semanticIndex = symbols.findIndex(([, state]) => Object.is(state, semanticState))
    return semanticState === FilterMode.Prefer
        || semanticState === FilterMode.Require
        || (symbols.length === 2 && semanticIndex === 1)
}
