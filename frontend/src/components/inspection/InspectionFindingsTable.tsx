"use client";

import React, { useState, useMemo } from "react";
import {
  CheckCircle2,
  Clock,
  Filter,
  Plus,
  Search,
  ChevronDown,
  ChevronRight,
  ShieldAlert,
  Calendar,
  User,
  Check,
  RotateCw,
} from "lucide-react";
import { Gap, GapSeverity, GapStatus } from "@/types/gaps";
import { updateGapApi, createCorrectiveActionApi, updateCorrectiveActionApi } from "@/lib/api/gaps";

interface InspectionFindingsTableProps {
  gaps: Gap[];
  isLoading: boolean;
  onRefresh: () => void;
  criteria?: Array<{ id: string; code: string; name: string }>;
}

export const InspectionFindingsTable: React.FC<InspectionFindingsTableProps> = ({
  gaps,
  isLoading,
  onRefresh,
  criteria = [],
}) => {
  const [selectedCriterion, setSelectedCriterion] = useState<string>("ALL");
  const [selectedSeverity, setSelectedSeverity] = useState<string>("ALL");
  const [selectedStatus, setSelectedStatus] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [expandedGapId, setExpandedGapId] = useState<string | null>(null);

  // Corrective action creation state
  const [actionModalGapId, setActionModalGapId] = useState<string | null>(null);
  const [actionTitle, setActionTitle] = useState("");
  const [actionDescription, setActionDescription] = useState("");
  const [actionPriority, setActionPriority] = useState<GapSeverity>("MEDIUM");
  const [actionDueDate, setActionDueDate] = useState("");
  const [isSubmittingAction, setIsSubmittingAction] = useState(false);
  const [statusUpdateGapId, setStatusUpdateGapId] = useState<string | null>(null);

  // Filtered gaps
  const filteredGaps = useMemo(() => {
    return gaps.filter((gap) => {
      if (selectedCriterion !== "ALL") {
        const matchesCode = gap.criterion_code?.toUpperCase() === selectedCriterion;
        const matchesId = gap.criterion_id === selectedCriterion;
        if (!matchesCode && !matchesId) return false;
      }
      if (selectedSeverity !== "ALL" && gap.severity !== selectedSeverity) {
        return false;
      }
      if (selectedStatus !== "ALL" && gap.status !== selectedStatus) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const inTitle = gap.title.toLowerCase().includes(q);
        const inDesc = gap.description.toLowerCase().includes(q);
        const inReq = gap.requirement_code?.toLowerCase().includes(q);
        if (!inTitle && !inDesc && !inReq) return false;
      }
      return true;
    });
  }, [gaps, selectedCriterion, selectedSeverity, selectedStatus, searchQuery]);

  const handleStatusChange = async (gapId: string, newStatus: GapStatus) => {
    setStatusUpdateGapId(gapId);
    try {
      await updateGapApi(gapId, { status: newStatus });
      onRefresh();
    } catch (err) {
      console.error("Failed to update gap status:", err);
    } finally {
      setStatusUpdateGapId(null);
    }
  };

  const handleCreateAction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!actionModalGapId || !actionTitle.trim()) return;

    setIsSubmittingAction(true);
    try {
      await createCorrectiveActionApi(actionModalGapId, {
        title: actionTitle.trim(),
        description: actionDescription.trim(),
        priority: actionPriority,
        due_date: actionDueDate ? new Date(actionDueDate).toISOString() : undefined,
      });
      setActionModalGapId(null);
      setActionTitle("");
      setActionDescription("");
      setActionDueDate("");
      onRefresh();
    } catch (err) {
      console.error("Failed to create corrective action:", err);
    } finally {
      setIsSubmittingAction(false);
    }
  };

  const handleCompleteAction = async (actionId: string) => {
    try {
      await updateCorrectiveActionApi(actionId, {
        status: "COMPLETED",
        completion_notes: "Completed via Virtual Inspection Workspace",
      });
      onRefresh();
    } catch (err) {
      console.error("Failed to mark action completed:", err);
    }
  };

  const getSeverityBadge = (severity: GapSeverity) => {
    switch (severity) {
      case "HIGH":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200">
            <span className="h-1.5 w-1.5 rounded-full bg-rose-600" />
            High
          </span>
        );
      case "MEDIUM":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
            <span className="h-1.5 w-1.5 rounded-full bg-amber-600" />
            Medium
          </span>
        );
      case "LOW":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200">
            <span className="h-1.5 w-1.5 rounded-full bg-blue-600" />
            Low
          </span>
        );
    }
  };

  const getStatusBadge = (status: GapStatus) => {
    switch (status) {
      case "IDENTIFIED":
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium bg-gray-100 text-gray-700">
            Identified
          </span>
        );
      case "IN_PROGRESS":
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium bg-emerald-50 text-emerald-800 border border-emerald-200">
            <Clock className="h-3 w-3" />
            In Progress
          </span>
        );
      case "COMPLETED":
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium bg-teal-50 text-teal-800 border border-teal-200">
            <CheckCircle2 className="h-3 w-3 text-teal-600" />
            Resolved
          </span>
        );
      case "CANCELLED":
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium bg-gray-100 text-gray-400 line-through">
            Cancelled
          </span>
        );
    }
  };

  return (
    <div className="bg-white rounded-lg border border-gray-200 shadow-sm overflow-hidden">
      {/* Header and Controls */}
      <div className="p-5 border-b border-gray-100 bg-[#FAFBF9]">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <ShieldAlert className="h-5 w-5 text-[#185C4A]" />
              <h3 className="text-base font-bold text-[#26332F]">
                Inspection Findings & Readiness Gaps
              </h3>
            </div>
            <p className="text-xs text-[#78847F] mt-0.5">
              Identified non-compliances, evidentiary deficiencies, and corrective action roadmaps
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onRefresh}
              disabled={isLoading}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#185C4A] bg-[#185C4A]/10 hover:bg-[#185C4A]/15 rounded transition-colors disabled:opacity-50"
            >
              <RotateCw className={`h-3.5 w-3.5 ${isLoading ? "animate-spin" : ""}`} />
              Refresh
            </button>
          </div>
        </div>

        {/* Filter Toolbar */}
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-3 border-t border-gray-200/60">
          {/* Search Box */}
          <div className="relative">
            <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-gray-400" />
            <input
              type="text"
              placeholder="Search findings or requirements..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 text-xs rounded border border-gray-200 focus:outline-none focus:ring-1 focus:ring-[#185C4A] bg-white"
            />
          </div>

          {/* Criterion Filter */}
          <div className="flex items-center gap-2">
            <Filter className="h-3.5 w-3.5 text-[#78847F] shrink-0" />
            <select
              value={selectedCriterion}
              onChange={(e) => setSelectedCriterion(e.target.value)}
              className="w-full py-1.5 px-2.5 text-xs rounded border border-gray-200 focus:outline-none focus:ring-1 focus:ring-[#185C4A] bg-white text-[#26332F]"
            >
              <option value="ALL">All Criteria (C3–C6)</option>
              <option value="C3">Criterion 3 (CO-PO Attainment)</option>
              <option value="C4">Criterion 4 (Students Performance)</option>
              <option value="C5">Criterion 5 (Faculty Cadre & Ratio)</option>
              <option value="C6">Criterion 6 (Faculty Research)</option>
              {criteria.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.code}: {c.name}
                </option>
              ))}
            </select>
          </div>

          {/* Severity Filter */}
          <div>
            <select
              value={selectedSeverity}
              onChange={(e) => setSelectedSeverity(e.target.value)}
              className="w-full py-1.5 px-2.5 text-xs rounded border border-gray-200 focus:outline-none focus:ring-1 focus:ring-[#185C4A] bg-white text-[#26332F]"
            >
              <option value="ALL">All Severities</option>
              <option value="HIGH">High Severity</option>
              <option value="MEDIUM">Medium Severity</option>
              <option value="LOW">Low Severity</option>
            </select>
          </div>

          {/* Status Filter */}
          <div>
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="w-full py-1.5 px-2.5 text-xs rounded border border-gray-200 focus:outline-none focus:ring-1 focus:ring-[#185C4A] bg-white text-[#26332F]"
            >
              <option value="ALL">All Statuses</option>
              <option value="IDENTIFIED">Identified</option>
              <option value="IN_PROGRESS">In Progress</option>
              <option value="COMPLETED">Resolved / Completed</option>
              <option value="CANCELLED">Cancelled</option>
            </select>
          </div>
        </div>
      </div>

      {/* Findings Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-gray-200 bg-[#F4F6F2] text-[#26332F] font-semibold">
              <th className="py-3 px-4 w-8"></th>
              <th className="py-3 px-3">Criterion / Req</th>
              <th className="py-3 px-4">Finding & Description</th>
              <th className="py-3 px-3 text-center">Severity</th>
              <th className="py-3 px-3">Status</th>
              <th className="py-3 px-3">Actions Count</th>
              <th className="py-3 px-4 text-right">Update Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {isLoading ? (
              <tr>
                <td colSpan={7} className="py-8 text-center text-[#78847F]">
                  <RotateCw className="h-5 w-5 animate-spin mx-auto text-[#185C4A] mb-2" />
                  Loading inspection findings and gaps...
                </td>
              </tr>
            ) : filteredGaps.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-10 text-center text-[#78847F]">
                  <CheckCircle2 className="h-7 w-7 text-emerald-600 mx-auto mb-2" />
                  <p className="font-medium text-[#26332F]">No matching findings found</p>
                  <p className="text-xs text-[#78847F] mt-1">
                    No gaps match the selected filters or search parameters.
                  </p>
                </td>
              </tr>
            ) : (
              filteredGaps.map((gap) => {
                const isExpanded = expandedGapId === gap.id;
                const actions = gap.actions || [];
                const completedActions = actions.filter((a) => a.status === "COMPLETED").length;

                return (
                  <React.Fragment key={gap.id}>
                    <tr
                      className={`hover:bg-gray-50/80 transition-colors ${
                        isExpanded ? "bg-emerald-50/20" : ""
                      }`}
                    >
                      {/* Expand Toggle */}
                      <td className="py-3 px-4">
                        <button
                          type="button"
                          onClick={() => setExpandedGapId(isExpanded ? null : gap.id)}
                          className="p-1 rounded hover:bg-gray-200 text-[#78847F]"
                          title="View details and corrective actions"
                        >
                          {isExpanded ? (
                            <ChevronDown className="h-4 w-4" />
                          ) : (
                            <ChevronRight className="h-4 w-4" />
                          )}
                        </button>
                      </td>

                      {/* Criterion & Requirement */}
                      <td className="py-3 px-3 whitespace-nowrap">
                        <div className="font-semibold text-[#185C4A]">
                          {gap.criterion_code || "Criterion"}
                        </div>
                        <div className="text-[11px] font-mono text-[#78847F]">
                          {gap.requirement_code || "General"}
                        </div>
                      </td>

                      {/* Finding Title & Description */}
                      <td className="py-3 px-4">
                        <div className="font-medium text-[#26332F]">{gap.title}</div>
                        <div className="text-[11px] text-[#78847F] line-clamp-1 mt-0.5">
                          {gap.description}
                        </div>
                      </td>

                      {/* Severity */}
                      <td className="py-3 px-3 text-center whitespace-nowrap">
                        {getSeverityBadge(gap.severity)}
                      </td>

                      {/* Status */}
                      <td className="py-3 px-3 whitespace-nowrap">
                        {getStatusBadge(gap.status)}
                      </td>

                      {/* Actions Count */}
                      <td className="py-3 px-3 whitespace-nowrap">
                        <span className="text-xs text-[#26332F]">
                          {actions.length > 0 ? (
                            <span className="inline-flex items-center gap-1 font-mono">
                              <span className="font-bold text-[#185C4A]">{completedActions}</span>
                              <span className="text-gray-400">/</span>
                              <span>{actions.length}</span>
                            </span>
                          ) : (
                            <span className="text-gray-400">None</span>
                          )}
                        </span>
                      </td>

                      {/* Quick Status Update */}
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <select
                          value={gap.status}
                          disabled={statusUpdateGapId === gap.id}
                          onChange={(e) => handleStatusChange(gap.id, e.target.value as GapStatus)}
                          className="py-1 px-2 text-[11px] rounded border border-gray-200 bg-white text-[#26332F] focus:outline-none focus:ring-1 focus:ring-[#185C4A]"
                        >
                          <option value="IDENTIFIED">Identified</option>
                          <option value="IN_PROGRESS">In Progress</option>
                          <option value="COMPLETED">Completed</option>
                          <option value="CANCELLED">Cancelled</option>
                        </select>
                      </td>
                    </tr>

                    {/* Expanded Detail Row */}
                    {isExpanded && (
                      <tr className="bg-[#FAFBF9] border-b border-gray-200">
                        <td colSpan={7} className="p-5">
                          <div className="space-y-4">
                            {/* Detailed Description & Recommendation */}
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                              <div className="p-3 bg-white rounded border border-gray-200">
                                <span className="text-[10px] font-bold uppercase tracking-wider text-[#78847F]">
                                  Full Finding Description
                                </span>
                                <p className="text-xs text-[#26332F] mt-1 leading-relaxed">
                                  {gap.description}
                                </p>
                              </div>

                              <div className="p-3 bg-white rounded border border-gray-200">
                                <span className="text-[10px] font-bold uppercase tracking-wider text-[#78847F]">
                                  Deficiency Root Cause
                                </span>
                                <p className="text-xs text-[#26332F] mt-1 leading-relaxed">
                                  {gap.reason || "Not specified during observation."}
                                </p>
                                {gap.responsible_evidence_or_data && (
                                  <div className="mt-2 text-[11px] text-[#438F83] font-mono">
                                    Ref: {gap.responsible_evidence_or_data}
                                  </div>
                                )}
                              </div>

                              <div className="p-3 bg-emerald-50/50 rounded border border-emerald-200/80">
                                <span className="text-[10px] font-bold uppercase tracking-wider text-[#185C4A]">
                                  Recommended Action
                                </span>
                                <p className="text-xs text-[#26332F] mt-1 leading-relaxed">
                                  {gap.recommended_action || "Standard remediation required."}
                                </p>
                              </div>
                            </div>

                            {/* Corrective Actions Section */}
                            <div className="mt-4 pt-4 border-t border-gray-200/80">
                              <div className="flex items-center justify-between mb-3">
                                <div className="flex items-center gap-2">
                                  <Clock className="h-4 w-4 text-[#185C4A]" />
                                  <h4 className="text-xs font-bold text-[#26332F] uppercase tracking-wide">
                                    Assigned Corrective Actions ({actions.length})
                                  </h4>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => setActionModalGapId(gap.id)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-white bg-[#185C4A] hover:bg-[#13493B] rounded transition-colors shadow-sm"
                                >
                                  <Plus className="h-3.5 w-3.5" />
                                  Add Action Item
                                </button>
                              </div>

                              {actions.length === 0 ? (
                                <p className="text-xs text-[#78847F] italic">
                                  No corrective actions assigned yet. Click &quot;Add Action Item&quot; to assign remediation tasks to faculty.
                                </p>
                              ) : (
                                <div className="space-y-2">
                                  {actions.map((act) => (
                                    <div
                                      key={act.id}
                                      className={`p-3 rounded border text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                                        act.status === "COMPLETED"
                                          ? "bg-gray-50 border-gray-200 opacity-75"
                                          : act.is_overdue
                                          ? "bg-rose-50/50 border-rose-200"
                                          : "bg-white border-gray-200"
                                      }`}
                                    >
                                      <div className="space-y-1">
                                        <div className="flex items-center gap-2">
                                          <span className="font-semibold text-[#26332F]">
                                            {act.title}
                                          </span>
                                          {act.is_overdue && (
                                            <span className="text-[10px] text-rose-700 font-bold bg-rose-100 px-1.5 rounded">
                                              Overdue
                                            </span>
                                          )}
                                        </div>
                                        <p className="text-[#78847F] text-[11px]">
                                          {act.description}
                                        </p>
                                        <div className="flex items-center gap-3 text-[10px] text-[#78847F] mt-1">
                                          {act.due_date && (
                                            <span className="flex items-center gap-1">
                                              <Calendar className="h-3 w-3" />
                                              Due: {new Date(act.due_date).toLocaleDateString()}
                                            </span>
                                          )}
                                          {act.assigned_to_email && (
                                            <span className="flex items-center gap-1">
                                              <User className="h-3 w-3" />
                                              {act.assigned_to_email}
                                            </span>
                                          )}
                                        </div>
                                      </div>

                                      <div className="flex items-center gap-2 self-end sm:self-center">
                                        {act.status !== "COMPLETED" && (
                                          <button
                                            type="button"
                                            onClick={() => handleCompleteAction(act.id)}
                                            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-emerald-800 bg-emerald-100 hover:bg-emerald-200 rounded transition-colors"
                                          >
                                            <Check className="h-3.5 w-3.5" />
                                            Mark Done
                                          </button>
                                        )}
                                        {act.status === "COMPLETED" && (
                                          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-teal-700">
                                            <CheckCircle2 className="h-3.5 w-3.5" />
                                            Completed
                                          </span>
                                        )}
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Action Item Creation Dialog Modal */}
      {actionModalGapId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md bg-white rounded-lg shadow-xl border border-gray-200 overflow-hidden">
            <div className="px-5 py-4 bg-[#185C4A] text-white flex items-center justify-between">
              <h4 className="text-sm font-bold">Assign Corrective Action</h4>
              <button
                type="button"
                onClick={() => setActionModalGapId(null)}
                className="text-white/80 hover:text-white text-lg font-bold"
              >
                &times;
              </button>
            </div>
            <form onSubmit={handleCreateAction} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#26332F] mb-1">
                  Action Title <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Upload signed advisory minutes for CO attainment"
                  value={actionTitle}
                  onChange={(e) => setActionTitle(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs rounded border border-gray-200 focus:outline-none focus:ring-1 focus:ring-[#185C4A]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#26332F] mb-1">
                  Action Description
                </label>
                <textarea
                  rows={3}
                  placeholder="Specific tasks required from faculty to close this finding..."
                  value={actionDescription}
                  onChange={(e) => setActionDescription(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs rounded border border-gray-200 focus:outline-none focus:ring-1 focus:ring-[#185C4A]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#26332F] mb-1">
                    Priority
                  </label>
                  <select
                    value={actionPriority}
                    onChange={(e) => setActionPriority(e.target.value as GapSeverity)}
                    className="w-full px-3 py-1.5 text-xs rounded border border-gray-200 focus:outline-none focus:ring-1 focus:ring-[#185C4A]"
                  >
                    <option value="HIGH">High Priority</option>
                    <option value="MEDIUM">Medium Priority</option>
                    <option value="LOW">Low Priority</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#26332F] mb-1">
                    Target Completion Date
                  </label>
                  <input
                    type="date"
                    value={actionDueDate}
                    onChange={(e) => setActionDueDate(e.target.value)}
                    className="w-full px-3 py-1.5 text-xs rounded border border-gray-200 focus:outline-none focus:ring-1 focus:ring-[#185C4A]"
                  >
                  </input>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setActionModalGapId(null)}
                  className="px-3 py-1.5 text-xs text-[#78847F] hover:text-[#26332F] transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingAction || !actionTitle.trim()}
                  className="px-4 py-1.5 text-xs font-semibold text-white bg-[#185C4A] hover:bg-[#13493B] rounded shadow-sm transition-colors disabled:opacity-50"
                >
                  {isSubmittingAction ? "Saving..." : "Create Action Item"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
