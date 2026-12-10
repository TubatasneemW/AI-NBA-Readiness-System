"use client";

import { NBARequirement, DocumentItem } from "@/types/criteria";
import { AcademicCalculationsTab } from "./AcademicCalculationsTab";
import { C4CalculationsTab } from "./C4CalculationsTab";
import { C5CalculationsTab } from "./C5CalculationsTab";
import { C6CalculationsTab } from "./C6CalculationsTab";

interface CriterionCalculationsTabProps {
  criterionCode: string;
  requirements: NBARequirement[];
  documents: DocumentItem[];
  academicYearId?: string;
  department?: string;
  onRefresh?: () => void;
  onNavigateToManualEntry?: () => void;
}

export function CriterionCalculationsTab({
  criterionCode,
  requirements,
  documents,
  academicYearId,
  department,
  onRefresh,
  onNavigateToManualEntry,
}: CriterionCalculationsTabProps) {
  const sharedProps = {
    requirements,
    documents,
    academicYearId,
    department,
    onRefresh,
    onNavigateToManualEntry,
  };

  if (criterionCode === "CRITERION_4") {
    return <C4CalculationsTab {...sharedProps} />;
  }

  if (criterionCode === "CRITERION_5") {
    return <C5CalculationsTab {...sharedProps} />;
  }

  if (criterionCode === "CRITERION_6") {
    return <C6CalculationsTab {...sharedProps} />;
  }

  return (
    <AcademicCalculationsTab
      criterionCode={criterionCode}
      {...sharedProps}
    />
  );
}
