import sys
from pathlib import Path

ai_service_root = Path(__file__).resolve().parent
if str(ai_service_root) not in sys.path:
    sys.path.insert(0, str(ai_service_root))

from app.services.c3_workflow_orchestrator import execute_c3_readiness_workflow

print("=======================================================================")
print("STARTING LIVE 7-AGENT WORKFLOW TEST WITH GROQ API")
print("=======================================================================")

result = execute_c3_readiness_workflow(workflow_id="live-audit-test-001", mock_mode=False)

print("\nWorkflow ID:", result["workflow_id"])
print("Status:", result["status"])
print("Total Duration (ms):", result["trace"]["total_duration_ms"])
print("\nExecution Traces:")
for s in result["trace"]["steps"]:
    print(f"  • {s['agent_name']}: {s['status']} ({s['duration_ms']} ms) -> Handoff to: {s['downstream_agent']}")

print("\nFinal Report (First 400 chars):")
print("-" * 50)
print(result["final_report"][:400] if result["final_report"] else "(No report generated)")
print("-" * 50)

