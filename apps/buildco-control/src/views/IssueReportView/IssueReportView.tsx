import {ViewFeedback} from "../ViewFeedback.js";
import type {LocalDateTime, CapillaryUiChild} from "@capillaryjs/capillary-ui";
import {
    Component, Panel, PanelToolbar, InfoPanel, InfoField,
    Button, Dialog, DialogActions, Textbox, TextArea, Dropdown, DateTimePicker, ListView,
    Sidebar, SidebarToolbar, SplitPrimary, SplitSecondary, SplitView,
    RouteLink, RouteValue, Placeholder, Toolbar, routeTarget,
    combineLocalDateTime, splitLocalDateTime,
} from "@capillaryjs/capillary-ui";
import {Emitter, DerivedEmitter} from "@capillaryjs/capillary";
import type {Row} from "../../api/ScenarioApi.ts";
import {human} from "../../api/ScenarioApi.ts";
import {screens, routes, issueIdParam} from "../../app/routing.ts";
import {buildco, revision, bootstrap, mutate, demo} from "../../app/services.ts";
import {formatValue, renderRows} from "../shared.tsx";

const severities = ["low", "medium", "high", "critical"].map(value => ({value, label: human(value)}));

export class IssueReportView extends Component {
    static dependencies = [
        Panel, PanelToolbar, InfoPanel, InfoField,
        Button, Dialog, DialogActions, Textbox, TextArea, Dropdown, DateTimePicker, ListView,
        Sidebar, SidebarToolbar, SplitView,
        RouteLink, RouteValue, Placeholder, Toolbar,
    ];

    private state = screens["issue-report"];
    private readonly issueId = new Emitter<string | null>(null, {owner: this, purpose: 'issue id from route'});
    private readonly params = new DerivedEmitter(
        [this.issueId, this.state.params] as const,
        ([id, params]) => ({...params, issueId: id ?? ""}),
        {owner: this, purpose: 'issue report params'},
    );
    private query = buildco.view("issue-report", {params: this.params, revision}, {owner: this});
    private readonly feedback = new ViewFeedback(this.query, this.params, this);
    private readonly dialogOpen = new Emitter<boolean>(false, {owner: this, purpose: "issue dialog open"});
    private readonly dialogMode = new Emitter<"edit" | "resolve">("edit", {owner: this, purpose: "issue dialog mode"});
    private readonly dialogError = new Emitter<string>("", {owner: this, purpose: "issue dialog error"});
    private readonly issueFilter = new Emitter<string>("", {owner: this, purpose: "issue list filter"});
    private readonly issueSelection = new Emitter<Row | null>(null, {owner: this, purpose: "issue list selection"});
    private readonly filteredIssues = new DerivedEmitter(
        [this.query, this.issueFilter] as const,
        ([v, q]) => {
            const rows = (v?.rows ?? []) as readonly Row[];
            const query = q.trim().toLowerCase();
            if (!query) return rows;
            return rows.filter(r => [r.name, r.project, r.status, r.severity, r.cause, r.person]
                .some(field => String(field ?? "").toLowerCase().includes(query)));
        },
        {owner: this, purpose: "filtered issue picker rows"},
    );
    private readonly draft = {
        title: new Emitter<string>("", {owner: this, purpose: "issue draft title"}),
        description: new Emitter<string>("", {owner: this, purpose: "issue draft description"}),
        severity: new Emitter<string>("medium", {owner: this, purpose: "issue draft severity"}),
        person: new Emitter<string>("", {owner: this, purpose: "issue draft assignee"}),
        due: new Emitter<LocalDateTime | null>(null, {owner: this, purpose: "issue draft due"}),
    };

    initialize(): void {
        void this.query.activate();
        this.onCleanup(this.issueSelection.subscribe(({value}) => {
            if (value != null && String(value.id) !== this.issueId.get()) {
                this.issueId.set(String(value.id));
            }
        }));
        this.onCleanup(this.issueId.subscribe(() => this.syncSelectionHighlight()));
        this.onCleanup(this.query.subscribe(() => this.syncSelectionHighlight()));
    }

    private syncSelectionHighlight(): void {
        const id = this.issueId.get();
        const rows = (this.query.get()?.rows ?? []) as readonly Row[];
        const match = rows.find(r => String(r.id) === id) ?? null;
        if (this.issueSelection.get() !== match) this.issueSelection.set(match);
    }

    render(): CapillaryUiChild {
        const b = this.snapshot(bootstrap);
        const view = this.snapshot(this.query);
        const busy = this.read(mutate.isRunning) || (this.read(this.dialogOpen) && view.fetchState === "loading");
        const mode = this.read(this.dialogMode);
        const error = this.read(this.dialogError);

        const v = view.value;
        const detail = v?.detail;

        return <>
            <RouteValue route={issueIdParam} valueEmitter={this.issueId}/>
            <SplitView className="issue-report-view cap-size-flexible" primarySize="18rem" primaryLabel="Issues" secondaryLabel="Issue report">
            <SplitPrimary>
                <Sidebar island allocation="flexible" header="Issues">
                    <SidebarToolbar>
                        <Toolbar label="Issue search">
                            <Textbox label="Search" placeholder="Filter issues…" valueEmitter={this.issueFilter}/>
                        </Toolbar>
                    </SidebarToolbar>
                    <ListView
                        label="Issues"
                        selectionBusy={this.feedback.busyFor('issueId')}
                        items={this.filteredIssues}
                        itemKey="id"
                        selectedItemEmitter={this.issueSelection}
                        renderItem={r => <span className="issue-item">
                            <span className="issue-item-name">{r.name}</span>
                            <span className="issue-item-status">
                                {[r.status && human(r.status), r.severity && human(r.severity), r.project]
                                    .filter(Boolean).join(" · ")}
                            </span>
                        </span>}
                    />
                </Sidebar>
            </SplitPrimary>
            <SplitSecondary>
                <Panel island allocation="flexible" header={detail ? detail.title : "Issue Report"}>
                <PanelToolbar>
                    <Toolbar label="Issue actions">
                        <Button icon="refresh" ariaLabel="Refresh issue report" appearance="subtle"
                            command={this.feedback.refresh}/>
                        <Button
                            label="Edit"
                            disabled={!detail || busy ? {reason: 'Select an issue and wait for any current issue update to finish.'} : false}
                            onClick={() => this.openDialog("edit")}
                        />
                        <Button
                            label="Resolve"
                            disabled={!detail || busy ? {reason: 'Select an issue and wait for any current issue update to finish.'} : false}
                            onClick={() => this.openDialog("resolve")}
                        />
                        <RouteLink to={routeTarget(routes["issue-analysis"])}>Back to analysis</RouteLink>
                    </Toolbar>
                </PanelToolbar>
                {view.fetchState === "error" && v ? <p role="alert">{String(view.error ?? "The issue report could not be refreshed.")}</p> : null}
                {!b.value || (view.fetchState === "loading" && !v) ? <Placeholder/>
                    : view.fetchState === "error" && !v ? <>
                        <Placeholder/>
                        <p className="muted">{String(view.error ?? "The issue report could not be loaded.")}</p>
                        <Button label="Retry" command={this.feedback.refresh}/>
                    </>
                    : !detail ? <>
                        <Placeholder/>
                        <p className="muted">{v?.notice ?? "Select an issue from the list to view its report."}</p>
                    </>
                    : <>
                        <InfoPanel title="Issue Summary" label="Issue details">
                            {detail.fields.map(f => <InfoField
                                key={f.label}
                                label={f.label}
                                value={f.format ? formatValue(f.value, f.format) : String(f.value)}
                            />)}
                        </InfoPanel>
                        {detail.sections.map(section => <Panel
                            key={section.title}
                            allocation="natural"
                            header={section.title}
                        >
                            {renderRows(section.rows as readonly Row[])}
                        </Panel>)}
                    </>}
                {detail ? <Dialog
                    title={mode === "resolve" ? "Resolve issue" : "Edit issue"}
                    valueEmitter={this.dialogOpen}
                    onClose={() => this.dialogOpen.set(false)}
                >
                    {error ? <p role="alert" className="muted">{error}</p> : null}
                    {mode === "resolve"
                        ? <p>Mark “{detail.title}” as resolved on {b.value?.metadata.anchorDate}?</p>
                        : <>
                            <Textbox label="Title" valueEmitter={this.draft.title} disabled={busy ? {reason: 'Wait for the current operation to finish.'} : false} required/>
                            <TextArea label="Description" valueEmitter={this.draft.description} rows={4} disabled={busy ? {reason: 'Wait for the current operation to finish.'} : false}/>
                            <Dropdown
                                label="Severity"
                                options={severities}
                                valueEmitter={this.draft.severity}
                                disabled={busy ? {reason: 'Wait for the current operation to finish.'} : false}
                            />
                            <Dropdown
                                label="Assignee"
                                options={[{value: "", label: "Unassigned"}, ...(b.value?.choices.people ?? [])]}
                                valueEmitter={this.draft.person}
                                disabled={busy ? {reason: 'Wait for the current operation to finish.'} : false}
                            />
                            <DateTimePicker label="Due date and time" valueEmitter={this.draft.due} disabled={busy ? {reason: 'Wait for the current operation to finish.'} : false}/>
                        </>}
                    <DialogActions>
                        <Button label="Cancel" disabled={busy ? {reason: 'Wait for the current operation to finish.'} : false} onClick={() => this.dialogOpen.set(false)}/>
                        <Button
                            label={mode === "resolve" ? "Resolve issue" : "Save"}
                            busy={busy}
                            disabled={busy ? {reason: 'Wait for the current operation to finish.'} : false}
                            onClick={() => void this.save()}
                        />
                    </DialogActions>
                </Dialog> : null}
                </Panel>
            </SplitSecondary>
            </SplitView>
        </>;
    }

    private openDialog(mode: "edit" | "resolve"): void {
        const detail = this.query.get()?.detail;
        if (!detail) return;
        this.dialogMode.set(mode);
        this.dialogError.set("");
        const record = (detail.record ?? {}) as Row;
        this.draft.title.set(String(detail.title));
        this.draft.description.set(String(record.description ?? ""));
        this.draft.severity.set(String(record.severity ?? "medium"));
        this.draft.person.set(String(record.assignedToId ?? ""));
        this.draft.due.set(record.due ? combineLocalDateTime(String(record.due), null) : null);
        this.dialogOpen.set(true);
    }

    private async save(): Promise<void> {
        const detail = this.query.get()?.detail;
        if (!detail) return;
        const mode = this.dialogMode.get();
        const result = await mutate.run(mode === "resolve"
            ? {kind: "issue", action: "resolve", id: String(detail.id)}
            : {
                kind: "issue",
                action: "edit",
                id: String(detail.id),
                title: this.draft.title.get(),
                description: this.draft.description.get(),
                severity: this.draft.severity.get(),
                personId: this.draft.person.get() || undefined,
                dueDate: splitLocalDateTime(this.draft.due.get())?.date ?? undefined,
            });
        if (result) {
            // Join the refresh already started by revision propagation before closing.
            await this.query.activate();
            if (this.query.getFetchState() === "error") {
                demo.notice.set(`${result.message} The report could not be refreshed; use Refresh issue report.`);
            }
            this.dialogOpen.set(false);
            this.dialogError.set("");
        } else {
            const failure = mutate.getError();
            this.dialogError.set(failure instanceof Error ? failure.message : "The command failed. Please try again.");
        }
    }
}
