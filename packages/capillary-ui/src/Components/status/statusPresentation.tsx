import {Component, css} from '../component.js'
import type {ComponentProps, CapillaryUiChild} from '../component.js'
import {componentClass} from '../controlUtils.js'

/** Shared structural keyframe dependency for loading-capable Capillary UI components. */
export class StatusPresentation extends Component {
    static override hostName = null

    static override css = css`
        @keyframes cap-working-progress {
            from { background-position: 0 0, 0 0; }
            to { background-position: 2rem 0, 0 0; }
        }
        .cap-working[data-cap-busy-visible]:not([aria-invalid="true"]) {
            background-image: var(--working-background-image);
            background-size: 2rem 2rem;
            animation: cap-working-progress .55s linear infinite;
        }
        @media (prefers-reduced-motion: reduce) {
            .cap-working[data-cap-busy-visible] { animation: none; }
        }
    `
}

export interface ErrorMessageProps extends ComponentProps {
    id?: string
    error: unknown
    fallback?: string
}

/** Accessible error text exposed visually from an overlay icon on hover or focus. */
export class ErrorMessage extends Component<ErrorMessageProps> {
    render(): CapillaryUiChild {
        const message = formatErrorMessage(this.props.error, this.props.fallback ?? '')
        const Host = this.Host
        return <Host
            id={this.props.id}
            className={componentClass(this.props) || null}
            role="alert"
            tabIndex={0}
            aria-label={message}
        >
            <cap-erroricon aria-hidden="true" />
            <cap-errortext>{message}</cap-errortext>
        </Host>
    }

    static override hostName = 'error'
    static override dependencies = [StatusPresentation]

    static override css = css`
        & {
            position: absolute;
            z-index: 1200;
            inset-block-start: -.5rem;
            inset-inline-end: -.5rem;
            display: block;
            width: 1.25em;
            height: 1.25em;
            margin: 0;
            color: var(--error-color);
            font-size: .875em;
            line-height: 1.35;
            outline: none;
            box-sizing: border-box;
        }

        cap-error > cap-erroricon {
            position: absolute;
            display: flex;
            inline-size: var(--status-icon-size, 1rem);
            block-size: var(--status-icon-size, 1rem);
            font-size: .9rem;
            color: var(--error-contrast);
            background: var(--error-color);
            border: var(--error-icon-border);
            border-radius: 50%;
            box-shadow: var(--error-icon-shadow);
            box-sizing: border-box;
            font-weight: bold;
            justify-content: center;
            align-items: center;

        }

        & > cap-erroricon::before {
            content: "!";
        }

        & > cap-errortext {
            position: absolute;
            z-index: 1;
            inset-block-start: calc(100% + .25em);
            inset-inline-end: 0;
            display: block;
            visibility: hidden;
            width: max-content;
            max-width: min(22rem, 80vw);
            padding: var(--space-xs) var(--space-sm);
            color: var(--ui-color);
            background: var(--error-bg-neutral, var(--application-background));
            border: 1px solid var(--error-control-border);
            border-radius: var(--ui-border-radius);
            box-shadow: var(--ui-shadow);
            opacity: 0;
            overflow-wrap: anywhere;
            pointer-events: none;
            transform: translateY(-.2em);
            transition: opacity var(--motion-fast), transform var(--motion-fast), visibility 0s linear var(--motion-fast);
        }

        & > cap-erroricon:hover + cap-errortext,
        &:focus-visible > cap-errortext {
            visibility: visible;
            opacity: 1;
            transform: translateY(0);
            transition-delay: 0s;
        }

        &:focus-visible > cap-erroricon {
            outline: 2px solid transparent;
            outline-offset: 1px;
            box-shadow: var(--focus-ring);
        }

        @media (forced-colors: active) {
            & > cap-erroricon,
            & > cap-errortext {
                color: CanvasText;
                background: Canvas;
                border-color: Mark;
                forced-color-adjust: auto;
            }
        }
    `
}

export function formatErrorMessage(error: unknown, fallback: string): string {
    if (error instanceof Error) return error.message
    if (isMessageError(error)) return error.message
    if (isDerivedErrors(error)) {
        const messages = error
            .map((entry) => formatErrorMessage(entry.error, ''))
            .filter((message) => message.length > 0)
        if (messages.length > 0) return [...new Set(messages)].join('; ')
    }
    return error == null ? fallback : String(error)
}

function isMessageError(error: unknown): error is {message: string} {
    return error != null
        && typeof error === 'object'
        && typeof Reflect.get(error, 'message') === 'string'
}

function isDerivedErrors(error: unknown): error is readonly {error: unknown}[] {
    return Array.isArray(error) && error.every((entry) =>
        entry != null && typeof entry === 'object' && Object.hasOwn(entry, 'error'))
}
