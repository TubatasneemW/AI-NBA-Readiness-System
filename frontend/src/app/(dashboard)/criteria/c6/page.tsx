"use client";

import React from "react";
import { CriterionWorkspace } from "@/components/criteria/CriterionWorkspace";
import { useCriterionData } from "@/hooks/useCriterionData";
import { NBA_CONSTANTS } from "@/constants/nbaData";
import { CONFIRMED_SUBCRITERIA } from "@/constants/criteria";
import { LoadingSpinner } from "@/components/common/LoadingSpinner";

export default function Criterion6Page() {
  const meta = NBA_CONSTANTS.CRITERIA_METADATA.C6;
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
  } = useCriterionData("CRITERION_6");

  if (isLoading) {
    return (
      <div className="py-12 flex justify-center">
        <LoadingSpinner label="Loading Criterion 6 Workspace..." size="lg" />
      </div>
    );
  }

  return (
    <CriterionWorkspace
      criterionMeta={meta}
      backendCriterion={criterion}
      backendRequirements={requirements}
      confirmedSubcriteria={CONFIRMED_SUBCRITERIA.CRITERION_6}
      analytics={analytics}
      documents={documents}
      evaluations={evaluations}
      academicYearId={academicYearId}
      department={department}
      onRefresh={refresh}
    />
  );
}

