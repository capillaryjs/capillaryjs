import {DerivedEmitter, Emitter, FetchState} from '@capillaryjs/capillary'
import type {ReadableEmitter} from '@capillaryjs/capillary'
import {
    FilterMode,
    createLocalTableDataSource,
} from '@capillaryjs/capillary-ui'
import type {
    FilterModeValue,
    TableFilters,
    TableSort,
} from '@capillaryjs/capillary-ui'
import {
    SeriesBuilder,
    createBlockSelection,
    createSplitSelection,
    filterByHidden,
    staticCriterion,
} from '@capillaryjs/capillary-viz'
import type {
    GroupingCriterion,
    HistoryShape,
    LineGraphRange,
} from '@capillaryjs/capillary-viz'
import {changes} from './data.js'
import type {
    AttentionFilter,
    Change,
    DemoFetchState,
    PlanningHorizon,
    RiskFocus,
    Scope,
    ScopeTreeKey,
    StatusFocus,
    WorkArea,
} from './types.js'

const horizonAnchor = Date.parse('2026-09-06T00:00:00Z')

const scopeByTreeKey: Readonly<Record<ScopeTreeKey, Scope>> = {
    all: 'all',
    'north-plant': 'north-plant',
    assembly: 'north-plant',
    packaging: 'north-plant',
    warehouse: 'warehouse',
    'south-plant': 'south-plant',
}

export class MeridianModel {
    readonly sourceChanges = new Emitter<readonly Change[], Error>(changes, {
        owner: this,
        purpose: 'Meridian source changes and demo fetch state',
    })
    readonly selectedScope = new Emitter<Scope>('all', {
        owner: this,
        purpose: 'Meridian organisational scope',
    })
    readonly selectedScopeKey = new Emitter<string | number | null>('all', {
        owner: this,
        purpose: 'Meridian selected organizational tree node',
    })
    readonly expandedScopeKeys = new Emitter<Array<string | number>>([
        'all',
        'north-plant',
    ], {
        owner: this,
        purpose: 'Meridian expanded organizational tree nodes',
    })
    readonly themeSelection = new Emitter('shiny', {
        owner: this,
        purpose: 'Meridian theme stylesheet selection',
    })
    readonly colorSelection = new Emitter('iceblue', {
        owner: this,
        purpose: 'Meridian color stylesheet selection',
    })
    readonly selectedChange = new Emitter<Change | null>(changes[0] ?? null, {
        owner: this,
        purpose: 'Meridian durable selected change',
    })
    readonly portfolioSelection = new Emitter<Change | null>(changes[0] ?? null, {
        owner: this,
        purpose: 'Portfolio projection of the durable selection',
    })
    readonly registerSelection = new Emitter<Change | null>(changes[0] ?? null, {
        owner: this,
        purpose: 'Register projection of the durable selection',
    })
    readonly activeArea = new Emitter<WorkArea>('portfolio', {
        owner: this,
        purpose: 'Meridian active work area',
    })
    readonly statusFocus = new Emitter<StatusFocus>('all', {
        owner: this,
        purpose: 'Meridian change status focus',
    })
    readonly planningHorizon = new Emitter<PlanningHorizon>('90', {
        owner: this,
        purpose: 'Meridian portfolio planning horizon',
    })
    readonly registerSearch = new Emitter('', {
        owner: this,
        purpose: 'Meridian change register search',
    })
    readonly riskFocus = new Emitter<RiskFocus>('all', {
        owner: this,
        purpose: 'Meridian change register risk focus',
    })
    readonly attentionOnly = new Emitter<AttentionFilter>('all', {
        owner: this,
        purpose: 'Meridian attention-only filter',
    })
    readonly attentionSupplierFocus = new Emitter<FilterModeValue>(FilterMode.Neutral, {
        owner: this,
        purpose: 'Portfolio attention supplier policy',
    })
    readonly attentionCompletedFocus = new Emitter<FilterModeValue>(FilterMode.Deny, {
        owner: this,
        purpose: 'Portfolio attention completed-change policy',
    })
    readonly attentionSafetyFocus = new Emitter<FilterModeValue>(FilterMode.Prefer, {
        owner: this,
        purpose: 'Portfolio attention safety-impact policy',
    })
    readonly registerApprovalFocus = new Emitter<FilterModeValue>(FilterMode.Neutral, {
        owner: this,
        purpose: 'Register approval criterion',
    })
    readonly registerHighRiskFocus = new Emitter<FilterModeValue>(FilterMode.Neutral, {
        owner: this,
        purpose: 'Register high-risk criterion',
    })
    readonly registerSupplierFocus = new Emitter<FilterModeValue>(FilterMode.Neutral, {
        owner: this,
        purpose: 'Register supplier criterion',
    })
    readonly registerCompletedFocus = new Emitter<FilterModeValue>(FilterMode.Neutral, {
        owner: this,
        purpose: 'Register completed-change criterion',
    })
    readonly registerSort = new Emitter<TableSort | null>(null, {
        owner: this,
        purpose: 'Meridian register-only table sort',
    })
    readonly registerFilters = new Emitter<TableFilters>({}, {
        owner: this,
        purpose: 'Meridian register-only table filters',
    })
    readonly demoFetchState = new Emitter<DemoFetchState>('automatic', {
        owner: this,
        purpose: 'Review harness fetch-state override',
    })
    readonly forceDisabled = new Emitter(false, {
        owner: this,
        purpose: 'Review harness disabled override',
    })
    readonly forceRequired = new Emitter(false, {
        owner: this,
        purpose: 'Review harness required override',
    })
    readonly controlAvailability = this.forceDisabled.map(value => value ? {reason: 'Controls are disabled by the demo setting.'} : false as const)
    readonly panelDisabled = new Emitter(false, {
        owner: this,
        purpose: 'Panel review disabled state',
    })
    readonly summaryAvailability = this.panelDisabled.map(value => value ? {reason: 'The summary panel is disabled by the demo setting.'} : false as const)
    readonly statusFocusError = new Emitter<string | null>(null, {
        owner: this,
        purpose: 'Toggle review error state',
    })
    readonly clearScopeDialogOpen = new Emitter(false, {
        owner: this,
        purpose: 'Meridian clear-scope confirmation',
    })
    readonly refreshing = new Emitter(false, {
        owner: this,
        purpose: 'Meridian real refresh activity',
    })
    readonly lastAction = new Emitter('Application ready', {
        owner: this,
        purpose: 'Review harness reactive consequence summary',
    })
    readonly historyStacked = new Emitter(false, {
        owner: this,
        purpose: 'Meridian history stacked-area presentation',
    })
    readonly historySmooth = new Emitter(false, {
        owner: this,
        purpose: 'Meridian history curve presentation',
    })

    readonly scopedChanges = new DerivedEmitter(
        [
            this.sourceChanges,
            this.selectedScope,
            this.statusFocus,
            this.planningHorizon,
        ] as const,
        ([source, scope, status, horizon]) => source.filter((change) =>
            (scope === 'all' || change.site === scope)
            && (status === 'all' || change.statusFocus === status)
            && fallsWithinHorizon(change, horizon)),
        {
            owner: this,
            purpose: 'Meridian changes in persistent scope',
        },
    )
    readonly attentionChanges = new DerivedEmitter(
        [
            this.scopedChanges,
            this.attentionSupplierFocus,
            this.attentionCompletedFocus,
            this.attentionSafetyFocus,
        ] as const,
        ([scoped, supplier, completed, safety]) => scoped.filter((change) =>
            change.risk !== 'Low'
            && permitsBooleanMode(change.supplierInvolvement, supplier)
            && permitsCompletedMode(change, completed)
            && permitsBooleanMode(change.safetyImpact, safety))
            .sort((left, right) =>
                comparePreference(left.supplierInvolvement, right.supplierInvolvement, supplier)
                || comparePreference(
                    left.statusFocus === 'completed',
                    right.statusFocus === 'completed',
                    completed,
                )
                || comparePreference(left.safetyImpact, right.safetyImpact, safety)),
        {owner: this, purpose: 'Portfolio attention queue'},
    )
    readonly registerChanges = new DerivedEmitter(
        [
            this.scopedChanges,
            this.registerSearch,
            this.riskFocus,
            this.attentionOnly,
            this.registerApprovalFocus,
            this.registerHighRiskFocus,
            this.registerSupplierFocus,
            this.registerCompletedFocus,
        ] as const,
        ([
            scoped,
            search,
            risk,
            attentionOnly,
            approval,
            highRisk,
            supplier,
            completed,
        ]) => scoped.filter((change) =>
            matchesSearch(change, search)
            && (risk === 'all' || change.risk === risk)
            && (attentionOnly === 'all' || needsAttention(change))
            && permitsBooleanMode(needsApproval(change), approval)
            && permitsBooleanMode(isHighRisk(change), highRisk)
            && permitsBooleanMode(change.supplierInvolvement, supplier)
            && permitsCompletedMode(change, completed))
            .sort((left, right) =>
                comparePreference(needsApproval(left), needsApproval(right), approval)
                || comparePreference(isHighRisk(left), isHighRisk(right), highRisk)
                || comparePreference(left.supplierInvolvement, right.supplierInvolvement, supplier)
                || comparePreference(
                    left.statusFocus === 'completed',
                    right.statusFocus === 'completed',
                    completed,
                )),
        {
            owner: this,
            purpose: 'Meridian Register result set',
        },
    )
    readonly groupingCriteria: readonly GroupingCriterion<Change>[] = createGroupingCriteria()
    readonly visualizationChanges = filterByHidden(this.scopedChanges, this.groupingCriteria)
    readonly splitSelection = createSplitSelection(this.groupingCriteria, {
        active: ['risk', 'lifecycle', 'site'],
        presets: [
            {key: 'risk-lifecycle', label: 'Risk → lifecycle', active: ['risk', 'lifecycle']},
            {key: 'site-type', label: 'Site → type', active: ['site', 'type']},
            {key: 'safety-supplier', label: 'Safety → supplier', active: ['safety', 'supplier']},
        ],
    })
    readonly blockSelection = createBlockSelection(
        this.visualizationChanges,
        this.splitSelection.activeSplits$,
        {rootLabel: 'Visible changes', readabilityThreshold: 0.008},
    )
    readonly historyRange = new DerivedEmitter<
        LineGraphRange,
        readonly [typeof this.planningHorizon]
    >(
        [this.planningHorizon] as const,
        ([horizon]) => ({
            minX: '2026-08-01',
            maxX: addDays('2026-09-06', Number(horizon)),
        }),
        {owner: this, purpose: 'Meridian history range from planning horizon'},
    )
    readonly historyShapes = new DerivedEmitter<
        readonly HistoryShape[],
        readonly [typeof this.visualizationChanges]
    >(
        [this.visualizationChanges] as const,
        ([visible]) => buildHistoryShapes(visible),
        {owner: this, purpose: 'Meridian in-flight risk history'},
    )
    readonly changeTable = createLocalTableDataSource<Change>({
        data: this.registerChanges,
        sortEmitter: this.registerSort,
        filtersEmitter: this.registerFilters,
        owner: this,
    })

    private refreshTimer: ReturnType<typeof setTimeout> | null = null
    private readonly stopSelectionReconciliation: () => void
    private readonly stopScopeReconciliation: () => void
    private readonly stopSelectionProjections: readonly (() => void)[]

    constructor() {
        this.stopScopeReconciliation = this.selectedScope.subscribe(({value}) => {
            const selectedKey = this.selectedScopeKey.get()
            if (isScopeTreeKey(selectedKey) && scopeByTreeKey[selectedKey] === value) return
            this.selectedScopeKey.set(value, 'tree selection reconciled with scope')
        }, {emitCurrent: false})
        this.stopSelectionReconciliation = this.sourceChanges.subscribe(({value}) => {
            const selected = this.selectedChange.get()
            const retained = selected == null
                ? null
                : value.find((change) => change.id === selected.id) ?? null
            const next = retained ?? value[0] ?? null
            if (!Object.is(next, selected)) {
                this.selectedChange.set(next, 'selection reconciled with source population')
            }
        }, {emitCurrent: true})
        this.stopSelectionProjections = [
            ...projectSelection(
                this.selectedChange,
                this.attentionChanges,
                this.portfolioSelection,
                'Portfolio',
            ),
            ...projectSelection(
                this.selectedChange,
                this.registerChanges,
                this.registerSelection,
                'Register',
            ),
        ]
    }

    setDemoFetchState(mode: DemoFetchState): void {
        this.demoFetchState.set(mode, 'demo fetch state changed')
        this.applyDemoFetchState(mode)
        this.note(`Fetch-state override → ${mode}`)
    }

    selectScopeNode(key: ScopeTreeKey, scope: Scope): void {
        this.selectedScopeKey.set(key, 'organizational tree node selected')
        this.selectedScope.set(scope, 'organizational scope selected')
        this.note(`Scope → ${scope}`)
    }

    clearScopeFilters(): void {
        this.selectedScope.set('all', 'scope filters cleared')
        this.statusFocus.set('all', 'scope filters cleared')
        this.clearScopeDialogOpen.set(false, 'scope filters cleared')
        this.note('Scope and status filters cleared')
    }

    clearRegisterFilters(): void {
        this.registerSearch.set('', 'register filters cleared')
        this.riskFocus.set('all', 'register filters cleared')
        this.attentionOnly.set('all', 'register filters cleared')
        this.registerApprovalFocus.set(FilterMode.Neutral, 'register filters cleared')
        this.registerHighRiskFocus.set(FilterMode.Neutral, 'register filters cleared')
        this.registerSupplierFocus.set(FilterMode.Neutral, 'register filters cleared')
        this.registerCompletedFocus.set(FilterMode.Neutral, 'register filters cleared')
        this.registerFilters.set({}, 'register filters cleared')
        this.registerSort.set(null, 'register filters cleared')
        this.note('Register filters and table state cleared')
    }

    selectNextCritical(): void {
        const critical = this.registerChanges.get().filter((change) => change.risk === 'Critical')
        if (critical.length === 0) {
            this.note('No critical change is visible')
            return
        }
        const currentIndex = critical.findIndex((change) =>
            change.id === this.selectedChange.get()?.id)
        const next = critical[(currentIndex + 1) % critical.length]!
        this.selectedChange.set(next, 'next critical change selected')
        this.note(`Selected ${next.id}`)
    }

    refreshData(): void {
        if (this.refreshTimer != null) return
        this.refreshing.set(true, 'refresh requested')
        this.sourceChanges.setWithState(
            this.sourceChanges.get(),
            FetchState.Loading,
            null,
            'refresh requested',
        )
        this.note('Refreshing the shared change population')
        this.refreshTimer = setTimeout(() => {
            this.refreshTimer = null
            this.refreshing.set(false, 'refresh completed')
            this.applyDemoFetchState(this.demoFetchState.get())
            this.note('Shared change population refreshed')
        }, 900)
    }

    note(message: string): void {
        this.lastAction.set(message, 'reactive consequence recorded')
    }

    dispose(): void {
        if (this.refreshTimer != null) clearTimeout(this.refreshTimer)
        this.stopScopeReconciliation()
        this.stopSelectionReconciliation()
        for (const stop of this.stopSelectionProjections) stop()
        this.changeTable.dispose()
        this.blockSelection.dispose()
        this.splitSelection.dispose()
        this.historyShapes.dispose()
        this.historyRange.dispose()
        this.visualizationChanges.dispose()
        for (const criterion of this.groupingCriteria) criterion.dispose()
        this.attentionChanges.dispose()
        this.registerChanges.dispose()
        this.scopedChanges.dispose()
        for (const emitter of [
            this.sourceChanges,
            this.selectedScope,
            this.selectedScopeKey,
            this.expandedScopeKeys,
            this.themeSelection,
            this.colorSelection,
            this.selectedChange,
            this.portfolioSelection,
            this.registerSelection,
            this.activeArea,
            this.statusFocus,
            this.planningHorizon,
            this.registerSearch,
            this.riskFocus,
            this.attentionOnly,
            this.attentionSupplierFocus,
            this.attentionCompletedFocus,
            this.attentionSafetyFocus,
            this.registerApprovalFocus,
            this.registerHighRiskFocus,
            this.registerSupplierFocus,
            this.registerCompletedFocus,
            this.registerSort,
            this.registerFilters,
            this.demoFetchState,
            this.controlAvailability,
            this.forceDisabled,
            this.forceRequired,
            this.summaryAvailability,
            this.panelDisabled,
            this.statusFocusError,
            this.clearScopeDialogOpen,
            this.refreshing,
            this.lastAction,
            this.historyStacked,
            this.historySmooth,
        ]) emitter.dispose()
    }

    private applyDemoFetchState(mode: DemoFetchState): void {
        const retained = mode === 'initial' ? [] : this.sourceChanges.get()
        if (mode === 'initial') {
            this.sourceChanges.setWithState(retained, FetchState.Initial, null, 'forced initial')
        } else if (mode === 'loading') {
            this.sourceChanges.setWithState(retained, FetchState.Loading, null, 'forced loading')
        } else if (mode === 'error') {
            this.sourceChanges.setWithState(
                retained,
                FetchState.Error,
                new Error('Review harness forced a data error.'),
                'forced error',
            )
        } else {
            this.sourceChanges.setWithState(changes, FetchState.Ready, null, 'ready data restored')
        }
    }
}

function projectSelection(
    selected: Emitter<Change | null>,
    population: ReadableEmitter<readonly Change[]>,
    projection: Emitter<Change | null>,
    label: string,
): readonly (() => void)[] {
    const reconcile = (): void => {
        const current = selected.get()
        const next = current == null
            ? null
            : population.get().find(({id}) => id === current.id) ?? null
        if (!Object.is(next, projection.get())) {
            projection.set(next, `${label} selection projected`)
        }
    }
    const stopSelected = selected.subscribe(reconcile, {emitCurrent: false})
    const stopPopulation = population.subscribe(reconcile, {emitCurrent: false})
    const stopProjection = projection.subscribe(({value}) => {
        if (value != null && value.id !== selected.get()?.id) {
            selected.set(value, `${label} selection changed`)
        }
    }, {emitCurrent: false})
    reconcile()
    return [stopSelected, stopPopulation, stopProjection]
}

function fallsWithinHorizon(change: Change, horizon: PlanningHorizon): boolean {
    const maximum = horizonAnchor + Number(horizon) * 24 * 60 * 60 * 1000
    return Date.parse(`${change.plannedStart}T00:00:00Z`) <= maximum
}

function matchesSearch(change: Change, search: string): boolean {
    const normalized = search.trim().toLocaleLowerCase()
    return normalized.length === 0 || [change.id, change.title, change.summary, change.owner]
        .some((value) => value.toLocaleLowerCase().includes(normalized))
}

function needsAttention(change: Change): boolean {
    return change.statusFocus !== 'completed' && change.risk !== 'Low'
}

function needsApproval(change: Change): boolean {
    return change.status === 'Awaiting approval' || change.status === 'Drafting scope'
}

function isHighRisk(change: Change): boolean {
    return change.risk === 'Critical' || change.risk === 'High'
}

function permitsBooleanMode(matches: boolean, mode: FilterModeValue): boolean {
    if (mode === FilterMode.Deny) return !matches
    if (mode === FilterMode.Require) return matches
    return true
}

function permitsCompletedMode(change: Change, mode: FilterModeValue): boolean {
    return permitsBooleanMode(change.statusFocus === 'completed', mode)
}

function comparePreference(left: boolean, right: boolean, mode: FilterModeValue): number {
    return mode === FilterMode.Prefer ? Number(right) - Number(left) : 0
}

function isScopeTreeKey(value: string | number | null): value is ScopeTreeKey {
    return typeof value === 'string' && value in scopeByTreeKey
}

const riskColors = {
    Critical: ['#9d1f91', '#c43cb5', '#db3ddb'],
    High: ['#b70909', '#ee0505', '#ff4040'],
    Medium: ['#cc6900', '#ff9100', '#ffa800'],
    Low: ['#258a00', '#29bd00', '#55d000'],
} as const

function createGroupingCriteria(): readonly GroupingCriterion<Change>[] {
    return Object.freeze([
        staticCriterion<Change>({
            key: 'risk',
            label: 'Risk',
            categories: (['Critical', 'High', 'Medium', 'Low'] as const).map((risk) => ({
                key: risk.toLocaleLowerCase(),
                label: risk,
                colors: riskColors[risk],
                predicate: (change) => change.risk === risk,
            })),
        }),
        staticCriterion<Change>({
            key: 'lifecycle',
            label: 'Lifecycle',
            categories: [
                category('planned', 'Planned', ['#194d84', '#2f76bd', '#6eaae5'],
                    (change) => change.statusFocus === 'planned'),
                category('active', 'Active', ['#006c62', '#099b8d', '#52c9bd'],
                    (change) => change.statusFocus === 'active'),
                category('completed', 'Completed', ['#446615', '#6a9925', '#a5ca6f'],
                    (change) => change.statusFocus === 'completed'),
            ],
        }),
        staticCriterion<Change>({
            key: 'site',
            label: 'Site',
            categories: [
                category('north-plant', 'North Plant', ['#006076', '#078da8', '#69c6d8'],
                    (change) => change.site === 'north-plant'),
                category('warehouse', 'Warehouse', ['#68421c', '#a76f32', '#deb079'],
                    (change) => change.site === 'warehouse'),
                category('south-plant', 'South Plant', ['#493371', '#7958aa', '#b398d7'],
                    (change) => change.site === 'south-plant'),
            ],
        }),
        staticCriterion<Change>({
            key: 'type',
            label: 'Work type',
            categories: ([
                ['Safety', ['#7a1717', '#b72c2c', '#e47676']],
                ['Machinery', ['#744300', '#b56c0c', '#e6ad5d']],
                ['Facilities', ['#2e5a19', '#4f8e32', '#8bc16f']],
                ['Procedure', ['#164e64', '#277a98', '#71b5cc']],
                ['Organisation', ['#44306b', '#7151a1', '#aa91cf']],
                ['Digital', ['#1f3d78', '#3868b0', '#7ba2dd']],
                ['Utilities', ['#6d6513', '#9c9224', '#d2ca75']],
                ['Compliance', ['#6e285b', '#a34887', '#d68abb']],
            ] as const).map(([type, colors]) => category(
                type.toLocaleLowerCase(),
                type,
                colors,
                (change) => change.type === type,
            )),
        }),
        staticCriterion<Change>({
            key: 'supplier',
            label: 'Supplier',
            categories: [
                category('external', 'External supplier', ['#78530c', '#b68219', '#e6bd61'],
                    (change) => change.supplierInvolvement),
                category('internal', 'Internal team', ['#165b63', '#278b96', '#73c0c7'],
                    (change) => !change.supplierInvolvement),
            ],
        }),
        staticCriterion<Change>({
            key: 'safety',
            label: 'Safety impact',
            categories: [
                category('safety', 'Safety impact', ['#781f2d', '#b3374a', '#e37f8f'],
                    (change) => change.safetyImpact),
                category('operational', 'Operational only', ['#245678', '#3c83b2', '#82b8d8'],
                    (change) => !change.safetyImpact),
            ],
        }),
    ])
}

function category(
    key: string,
    label: string,
    colors: readonly [string, string, string],
    predicate: (change: Change) => boolean,
) {
    return {key, label, colors, predicate}
}

function buildHistoryShapes(items: readonly Change[]): readonly HistoryShape[] {
    const builder = new SeriesBuilder((['Critical', 'High', 'Medium', 'Low'] as const)
        .map((risk) => ({
            key: risk.toLocaleLowerCase(),
            label: risk,
            color: riskColors[risk][1],
        })))
    for (const change of items) {
        const key = change.risk.toLocaleLowerCase()
        builder.addOne(change.plannedStart, key)
        builder.removeOne(change.plannedCompletion, key)
    }
    return builder.buildCumulative()
}

function addDays(date: string, days: number): string {
    const value = new Date(`${date}T00:00:00Z`)
    value.setUTCDate(value.getUTCDate() + days)
    return value.toISOString().slice(0, 10)
}
