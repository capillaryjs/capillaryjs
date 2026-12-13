import {AnchoredTooltip} from './tooltip.js'

/** Application-owned control availability with a localized user-facing explanation. */
export type Disabled = false | {readonly reason: string}

export function disabledReason(state: Disabled | undefined): string | undefined {
    if (state === undefined || state === false) return undefined
    if (state === null || typeof state !== 'object' || typeof state.reason !== 'string' || !state.reason.trim()) {
        throw new TypeError('Disabled controls require a nonempty reason')
    }
    return state.reason
}

export function disabledHost(reason: string | undefined, id: string, name: {
    label?: string | undefined
    labelledBy?: string | undefined
    tabIndex?: number | undefined
} = {}) {
    return reason == null ? {} : {
        role: 'group',
        tabIndex: name.tabIndex ?? 0,
        'aria-label': name.label,
        'aria-labelledby': name.labelledBy,
        'aria-disabled': 'true',
        'aria-describedby': id,
        'data-cap-disabled-trigger': '',
    }
}

export function disabledTooltip(reason: string | undefined, id: string, anchor: 'parent' | 'previous' = 'parent') {
    return reason == null ? null : <AnchoredTooltip key={id} id={id} text={reason} anchor={anchor}/>
}
