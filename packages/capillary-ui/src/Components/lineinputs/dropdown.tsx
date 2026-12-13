import {AnchoredTooltip} from '../dialog/tooltip.js'
import {disabledHost, disabledReason, disabledTooltip} from '../dialog/disabled.js'
import type {Disabled} from '../dialog/disabled.js'
import {Emitter, FetchState} from '@capillaryjs/capillary'
import type {ReadableEmitter} from '@capillaryjs/capillary'
import type {CapillaryUiChild, LivePropContract, ComponentDependency} from '../component.js'
import {
    assertOptions,
    componentClass,
    controlId,
    createValueEmitter,
    invoke,
} from '../controlUtils.js'
import type {ValueControlProps, ValueEmitter} from '../controlUtils.js'
import {ErrorMessage} from '../status/statusPresentation.js'
import {SelectControl} from './SelectControl.js'
import {inputDescription} from './inputDescription.js'
import type {InputDescriptionProps} from './inputDescription.js'
import {
    CommandInvocationPresentation,
    commandSource,
    validateCommandInteractionOptions,
} from '../commandSupport.js'
import type {CommandAction, CommandInteractionOptions} from '../commandSupport.js'

export type DropdownValue = string | number

export interface DropdownOption<TValue extends DropdownValue = string> {
    value: TValue
    label?: CapillaryUiChild
    disabled?: Disabled
}

const dropdownLiveProps = ['disabled', 'required', 'readOnly', 'busy', 'error'] as const

interface DropdownCommonProps<TValue extends DropdownValue = string>
    extends ValueControlProps<TValue>, LivePropContract<(typeof dropdownLiveProps)[number]>, CommandInteractionOptions, InputDescriptionProps {
    id?: string | number | null
    options?: readonly DropdownOption<TValue>[]
        | ReadableEmitter<readonly DropdownOption<TValue>[], unknown>
    label?: CapillaryUiChild
    name?: string
    disabled?: Disabled
    required?: boolean
    /** Keeps the current selection focusable while preventing user changes. */
    readOnly?: boolean
    busy?: boolean
    error?: unknown
    placeholder?: CapillaryUiChild
    ariaLabel?: string
    /** Defaults to true when `changeCommand` is supplied. */
    disableWhileRunning?: boolean
}

export type DropdownProps<TValue extends DropdownValue = string> =
    DropdownCommonProps<TValue> & (
        | {changeCommand: CommandAction<TValue>; onChange?: never}
        | {changeCommand?: never; onChange?: (value: TValue, event: Event) => void}
    )

export class Dropdown<TValue extends DropdownValue = string>
    extends SelectControl<DropdownProps<TValue>> {
    static override liveProps = dropdownLiveProps
    static override dependencies: ComponentDependency[] = [AnchoredTooltip, ErrorMessage]
    readonly inputId: string
    readonly errorId: string
    readonly optionsEmitter: ReadableEmitter<readonly DropdownOption<TValue>[], unknown>
    readonly valueEmitter: ValueEmitter<TValue>
    private readonly ownsOptionsEmitter: boolean
    private readonly commandPresentation = new CommandInvocationPresentation(() => this.update())

    constructor(props: DropdownProps<TValue> = {}) {
        super(props)
        this.inputId = controlId('dropdown', props.id)
        this.errorId = `${this.inputId}-error`
        if (props.changeCommand != null && props.onChange != null) {
            throw new TypeError('Dropdown changeCommand and onChange are mutually exclusive')
        }
        validateCommandInteractionOptions(props)
        const suppliedOptions = props.options ?? []
        if (isReadableEmitter<readonly DropdownOption<TValue>[]>(suppliedOptions)) {
            this.optionsEmitter = suppliedOptions
            this.ownsOptionsEmitter = false
        } else {
            assertOptions<DropdownOption<TValue>>(suppliedOptions)
            this.optionsEmitter = new Emitter<readonly DropdownOption<TValue>[]>(suppliedOptions, {
                owner: this,
                purpose: 'dropdown options',
            })
            this.ownsOptionsEmitter = true
        }
        // The empty string is the DOM select's no-option sentinel. It is only
        // observed when no controlled/default value and no option are present.
        const firstValue = this.optionsEmitter.get()[0]?.value ?? '' as TValue
        this.valueEmitter = createValueEmitter<TValue>(this, props, firstValue, 'dropdown value')
    }

    initialize(): void {
        this.watch(this.valueEmitter, this.optionsEmitter)
    }

    render(): CapillaryUiChild {
        const {
            label,
            name,
            disabled = false,
            required = false,
            readOnly = false,
            busy = false,
            error = null,
            placeholder = this.capillaryUiMessage('dropdownPlaceholder'),
            ariaLabel,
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
        const options = this.optionsEmitter.get() ?? []
        assertOptions<DropdownOption<TValue>>(options)
        const currentValue = this.valueEmitter.get()
        const optionsState = this.optionsEmitter.getFetchState()
        const sourceBusy = !this.ownsOptionsEmitter
            && (optionsState === FetchState.Initial || optionsState === FetchState.Loading)
        const hasSourceError = !this.ownsOptionsEmitter && optionsState === FetchState.Error
        const sourceError = hasSourceError
            ? this.optionsEmitter.getError()
            : null
        const displayedError = error ?? invocationError ?? commandError ?? this.additionalError ?? (hasSourceError
            ? sourceError ?? this.capillaryUiMessage('dropdownLoadError')
            : null)
        const isBusy = busy || sourceBusy || commandRunning || this.additionalBusy
        const reason = disabledReason(disabled)
        const isDisabled = reason != null || (commandRunning && disableWhileRunning)

        const reasonId = `${this.inputId}-disabled`
        const optionReasons = options.flatMap(option => {
            if (option == null || !Object.hasOwn(option, 'value')) {
                throw new TypeError('Dropdown options require value and label fields')
            }
            const explanation = disabledReason(option.disabled)
            if (explanation == null) return []
            const label = this.optionLabel(option)
            return [`${typeof label === 'string' ? label : String(option.value)} — ${explanation}`]
        }).join('\n')
        const optionReasonId = `${this.inputId}-option-reasons`
        const description = inputDescription(this.props, displayedError, this.errorId)
        const Host = this.Host
        return <Host {...disabledHost(reason, reasonId, label == null ? {label: ariaLabel} : {labelledBy: `${this.inputId}-label`})}
            className={this.hostClass()}
        >
            {label == null ? null : <label id={`${this.inputId}-label`} htmlFor={this.inputId}>{label}</label>}
            <cap-selectshell>
                <select
                    id={this.inputId}
                    name={name}
                    value={currentValue == null ? '' : String(currentValue)}
                    disabled={isDisabled}
                    required={required}
                    aria-readonly={readOnly ? 'true' : null}
                    aria-label={label == null ? ariaLabel : null}
                    aria-busy={isBusy ? 'true' : null}
                data-cap-busy-visible={this.presentBusy(isBusy && displayedError == null) ? '' : null}
                    {...description}
                    aria-describedby={[description['aria-describedby'], !isDisabled && optionReasons ? optionReasonId : null].filter(Boolean).join(' ') || null}
                    onMouseDown={(event: MouseEvent) => {
                        if (!readOnly) return
                        event.preventDefault()
                        ;(event.currentTarget as HTMLSelectElement).focus()
                    }}
                    onKeyDown={(event: KeyboardEvent) => {
                        if (readOnly && event.key !== 'Tab') event.preventDefault()
                    }}
                    onChange={(event: Event) => this.selectOption(event)}
                >
                    {currentValue == null || currentValue === ''
                        // Keep the no-value sentinel disabled from its first render.
                        // Toggling `disabled` on the selected placeholder causes browsers
                        // to select the first real option, losing required-empty validity.
                        ? <option value="" disabled={true} selected={true}>{placeholder}</option>
                        : null}
                    {options.map((option) => {
                        return <option
                            key={String(option.value)}
                            value={String(option.value)}
                            disabled={Boolean(option.disabled)}
                            selected={Object.is(currentValue, option.value)}
                        >{this.optionLabel(option)}</option>
                    })}
                </select>
                {disabledTooltip(!isDisabled && optionReasons ? optionReasons : undefined, optionReasonId, 'previous')}
                {this.additionalContent}
            </cap-selectshell>
            {displayedError == null ? null
                : <ErrorMessage id={this.errorId} error={displayedError} />}
            {disabledTooltip(reason, reasonId)}
        </Host>
    }

    /** Host class list. Subclasses may prepend a stable marker class. */
    protected hostClass(): string {
        return componentClass(this.props)
    }

    /** Subclasses may present a resource lifecycle in addition to value state. */
    protected get additionalBusy(): boolean { return false }
    protected get additionalError(): unknown { return null }
    protected get additionalContent(): CapillaryUiChild { return null }

    /** Resolve the rendered label for one option. */
    protected optionLabel(option: DropdownOption<TValue>): CapillaryUiChild {
        return option.label ?? String(option.value)
    }

    /** Handle a native select change: resolve the option, update the value, emit. */
    protected selectOption(event: Event): void {
        const {
            changeCommand: action,
            commandErrors,
            onCommandInvocationError,
            readOnly,
            disabled,
            disableWhileRunning,
        } = this.props
        const command = commandSource(action)
        if (readOnly || disabled
            || (command?.isRunning.get() && disableWhileRunning !== false)) {
            const select = event.currentTarget as HTMLSelectElement
            select.value = this.valueEmitter.get() == null ? '' : String(this.valueEmitter.get())
            return
        }
        const raw = eventValue(event, 'dropdown change')
        const options = this.optionsEmitter.get() ?? []
        const option = options.find(({value}) => String(value) === raw)
        if (option?.disabled) {
            (event.currentTarget as HTMLSelectElement).value = String(this.valueEmitter.get() ?? '')
            return
        }
        // A declared option restores TValue; raw is the fallback for
        // JavaScript callers that mutate the select outside that list.
        const nextValue = option?.value ?? raw as TValue
        const changed = !Object.is(this.valueEmitter.get(), nextValue)
        this.valueEmitter.set(nextValue, 'dropdown selection')
        // Capture the command and presentation policy before the local write.
        // The emitter can synchronously rerender a parent that replaces props.
        this.emitChange(nextValue, option, event)
        if (changed && action != null) {
            this.commandPresentation.invoke(action, nextValue, event, {
                commandErrors,
                onCommandInvocationError,
            })
        }
    }

    /** Emit the public change callback. Subclasses may forward extra detail. */
    protected emitChange(
        value: TValue,
        _option: DropdownOption<TValue> | undefined,
        event: Event,
    ): void {
        invoke(this.props.onChange, value, event)
    }

    static override hostName = 'dropdown'

    static override css = ''
}

function isReadableEmitter<TValue>(value: unknown): value is ReadableEmitter<TValue, unknown> {
    return value != null
        && (typeof value === 'object' || typeof value === 'function')
        && typeof Reflect.get(value, 'get') === 'function'
        && typeof Reflect.get(value, 'subscribe') === 'function'
        && typeof Reflect.get(value, 'getFetchState') === 'function'
        && typeof Reflect.get(value, 'getError') === 'function'
}

function eventValue(event: Event, purpose: string): string {
    const target = event.currentTarget
    if (target == null || typeof Reflect.get(target, 'value') !== 'string') {
        throw new TypeError(`${purpose} requires a value-bearing event target`)
    }
    return Reflect.get(target, 'value') as string
}
