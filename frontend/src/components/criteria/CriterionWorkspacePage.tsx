"use client";

import { CriterionWorkspace } from "./CriterionWorkspace";
import { useCriterionData } from "@/hooks/useCriterionData";
import { NBA_CONSTANTS } from "@/constants/nbaData";
import { CONFIRMED_SUBCRITERIA } from "@/constants/criteria";
import { LoadingSpinner } from "@/components/common/LoadingSpinner";

type CriterionKey = keyof typeof NBA_CONSTANTS.CRITERIA_METADATA;

interface CriterionWorkspacePageProps {
  criterionKey: CriterionKey;
}

export function CriterionWorkspacePage({ criterionKey }: CriterionWorkspacePageProps) {
  const meta = NBA_CONSTANTS.CRITERIA_METADATA[criterionKey];
  const criterionNumber = criterionKey.slice(1);
  const {
    criterion,
    requirements,
    analytics,
    documents,
    evaluations,
    academicYearId,
    department,
    isLoading,
    refresh,
  } = useCriterionData(meta.code);

  if (isLoading) {
    return (
      <div className="py-12 flex justify-center">
        <LoadingSpinner label={`Loading Criterion ${criterionNumber} Workspace...`} size="lg" />
      </div>
    );
  }

  return (
    <CriterionWorkspace
      criterionMeta={meta}
      backendCriterion={criterion}
      backendRequirements={requirements}
      confirmedSubcriteria={CONFIRMED_SUBCRITERIA[meta.code]}
      analytics={analytics}
      documents={documents}
      evaluations={evaluations}
      academicYearId={academicYearId}
      department={department}
      onRefresh={refresh}
    />
  );
}
