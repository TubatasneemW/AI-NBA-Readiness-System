import { useState, useEffect, useCallback } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { NBACriterion, NBARequirement, RequirementEvaluation, DocumentItem } from "@/types/criteria";
import { CriterionReadinessAnalytics } from "@/types/digitalTwin";
import { getAcademicYearsApi } from "@/lib/api/academic";
import { getCriteriaApi, getRequirementsApi, getDocumentsApi, getRequirementEvaluationsApi } from "@/lib/api/criteria";
import { getCriterionAnalyticsApi } from "@/lib/api/digitalTwin";
import { NBA_CONSTANTS } from "@/constants/nbaData";

export function useCriterionData(criterionCode: string) {
  const { user } = useAuth();
  const [criterion, setCriterion] = useState<NBACriterion | undefined>(undefined);
  const [requirements, setRequirements] = useState<NBARequirement[]>([]);
  const [analytics, setAnalytics] = useState<CriterionReadinessAnalytics | undefined>(undefined);
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [evaluations, setEvaluations] = useState<RequirementEvaluation[]>([]);
  const [academicYearId, setAcademicYearId] = useState<string>(NBA_CONSTANTS.DEFAULT_ACADEMIC_YEAR_ID);
  const [isLoading, setIsLoading] = useState(true);

  const department = user?.faculty_profile?.department || NBA_CONSTANTS.DEFAULT_DEPARTMENT;

  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      // 1. Get Academic Years
      let ayId: string | undefined = undefined;
      try {
        const years = await getAcademicYearsApi();
        if (years && years.length > 0) {
          const activeYear = years.find((y) => y.is_active) || years[0];
          ayId = activeYear.id;
          setAcademicYearId(activeYear.id);
        }
      } catch {
        // Fallback
      }

      // 2. Get criteria list and find current criterion
      let matchedCriterion: NBACriterion | undefined = undefined;
      try {
        const criteriaList = await getCriteriaApi();
        matchedCriterion = criteriaList.find(
          (c) => c.code.toUpperCase() === criterionCode.toUpperCase()
        );
        if (matchedCriterion) {
          setCriterion(matchedCriterion);
        }
      } catch {
        // Fallback
      }

      // 3. If criterion found, load requirements
      if (matchedCriterion) {
        let reqs: NBARequirement[] = [];
        try {
          const rawReqs = await getRequirementsApi(matchedCriterion.id);
          // Filter out non-mandatory zero-weight legacy requirements (e.g. REQ_3_COPO)
          reqs = rawReqs.filter((r) => !(r.weightage === 0 && !r.is_mandatory));
          setRequirements(reqs);
        } catch {
          // Fallback
        }

        // 4. Load digital twin analytics for criterion
        if (ayId) {
          try {
            const an = await getCriterionAnalyticsApi(
              matchedCriterion.code || matchedCriterion.id,
              department,
              ayId
            );
            setAnalytics(an);
          } catch {
            // Analytics may not be generated yet
          }

          try {
            const evalsList: RequirementEvaluation[] = [];
            // Fetch evaluations for ALL active requirements without arbitrary slicing
            for (const req of reqs) {
              const evs = await getRequirementEvaluationsApi(req.id, ayId, department);
              evalsList.push(...evs);
            }
            setEvaluations(evalsList);
          } catch {
            // Fallback
          }
        }
      }

      // 5. Load documents
      if (ayId) {
        try {
          const docs = await getDocumentsApi({
            academic_year_id: ayId,
            department,
          });
          setDocuments(docs);
        } catch {
          // Fallback
        }
      }
    } catch {
      // General error boundary
    } finally {
      setIsLoading(false);
    }
  }, [criterionCode, department]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  return {
    criterion,
    requirements,
    analytics,
    documents,
    evaluations,
    academicYearId,
    department,
    isLoading,
    refresh: loadData,
  };
}
