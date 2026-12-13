import {
    Button,
    Component,
    DescriptionItem,
    DescriptionList,
    Panel,
    PanelToolbar,
    ProgressBar,
    Toolbar,
} from '@capillaryjs/capillary-ui'
import type {ComponentProps, CapillaryUiChild} from '@capillaryjs/capillary-ui'
import {scopes} from '../../model/data.js'
import type {MeridianModel} from '../../model/MeridianModel.js'
import type {Change, Scope} from '../../model/types.js'

interface ChangeSummaryPanelProps extends ComponentProps {
    readonly model: MeridianModel
    readonly change: Change
}

export class ChangeSummaryPanel extends Component<ChangeSummaryPanelProps> {
    render(): CapillaryUiChild {
        const {model, change} = this.props
        const scoped = this.read(model.scopedChanges)
        const completed = scoped.filter(({statusFocus}) => statusFocus === 'completed').length
        return <Panel
            island
            className="change-summary-panel"
            header="Change summary"
        >
            <PanelToolbar><Toolbar label="Change actions">
                <Button label="Edit change" disabled={{reason: 'This preview does not edit changes.'}} />
                <Button label="Advance change" disabled={{reason: 'This preview does not edit changes.'}} />
                <Button label="More change actions" disabled={{reason: 'This preview does not edit changes.'}} />
            </Toolbar></PanelToolbar>
            <div class="change-summary-heading">
                <p class="eyebrow">{change.id}</p>
                <h3>{change.title}</h3>
                <p>{change.summary}</p>
            </div>
            <div class="change-summary-content">
                <DescriptionList class="change-facts" label="Change facts">
                    <DescriptionItem term="Risk" value={change.risk} />
                    <DescriptionItem term="Status" value={change.status} />
                    <DescriptionItem term="Site" value={scopeLabel(change.site)} />
                    <DescriptionItem term="Owner" value={change.owner} />
                    <DescriptionItem term="Type" value={change.type} />
                    <DescriptionItem
                        term="Supplier"
                        value={change.supplierInvolvement ? 'Involved' : 'Internal'}
                    />
                </DescriptionList>
                <div class="change-progress-summary">
                    <ProgressBar
                        label={`${change.title}: ${change.progress}% complete`}
                        value={change.progress}
                        valueText={`${change.progress}%`}
                    />
                    <p>{completed} of {scoped.length} scoped changes completed.</p>
                </div>
            </div>
        </Panel>
    }
}

function scopeLabel(scope: Scope): string {
    return scopes.find((candidate) => candidate.id === scope)?.label ?? scope
}
