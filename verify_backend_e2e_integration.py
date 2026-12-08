"""
verify_backend_e2e_integration.py
Execute the end-to-end 7-agent C3 readiness workflow through the actual backend API:
Frontend/Client -> FastAPI Backend (/api/v1/analysis/ai-analysis) -> agent_client.py
  -> AI Service (/criterion3/readiness-workflow) -> C3 Workflow Orchestrator
  -> 7 Specialized Agents -> Final SAR Report Deliverable.
"""

import json
import httpx

BACKEND_BASE = "http://127.0.0.1:8000"
AI_SERVICE_BASE = "http://127.0.0.1:8001"

print("=" * 70)
print("1. AUTHENTICATING AS HOD ON BACKEND API")
print("=" * 70)

login_payload = {
    "email": "hod.aiml@college.edu",
    "password": "Password@123"
}

with httpx.Client(timeout=180.0) as client:
    login_resp = client.post(
        f"{BACKEND_BASE}/api/v1/auth/login",
        json=login_payload
    )
    if login_resp.status_code != 200:
        print(f"Login failed: HTTP {login_resp.status_code} - {login_resp.text}")
        exit(1)
    
    token_data = login_resp.json()
    access_token = token_data.get("access_token")
    print(f"Authentication Successful! Access Token: {access_token[:20]}...")

    headers = {
        "Authorization": f"Bearer {access_token}",
        "Content-Type": "application/json"
    }

    print("\n" + "=" * 70)
    print("2. DISCOVERING CRITERION 3 REQUIREMENTS & ACADEMIC YEAR")
    print("=" * 70)

    # Fetch academic years
    ay_resp = client.get(f"{BACKEND_BASE}/api/v1/academic-years", headers=headers)
    years = ay_resp.json()
    academic_year = years[0] if years else None
    ay_id = academic_year.get("id") if academic_year else None
    print(f"Academic Year: {academic_year.get('name')} (ID: {ay_id})")

    # Fetch criteria
    crit_resp = client.get(f"{BACKEND_BASE}/api/v1/nba/criteria", headers=headers)
    criteria = crit_resp.json()
    c3 = next((c for c in criteria if c.get("code") == "CRITERION_3"), None)
    if not c3:
        print("Criterion 3 not found in criteria list!")
        exit(1)
    c3_id = c3.get("id")
    print(f"Found Criterion 3: {c3.get('title')} (ID: {c3_id})")

    # Fetch C3 requirements
    req_resp = client.get(
        f"{BACKEND_BASE}/api/v1/nba/criteria/{c3_id}/requirements",
        headers=headers
    )
    reqs = req_resp.json()
    if not reqs:
        print("No C3 requirements found!")
        exit(1)

    selected_req = reqs[0]
    req_id = selected_req.get("id")
    print(f"Selected Requirement: {selected_req.get('code')} - {selected_req.get('title')} (ID: {req_id})")

    print("\n" + "=" * 70)
    print("3. EXECUTING LIVE SEVEN-AGENT WORKFLOW THROUGH BACKEND API")
    print("=" * 70)

    trigger_payload = {
        "requirement_id": req_id,
        "academic_year_id": ay_id,
        "department": "AIML",
        "analysis_task": "READINESS_WORKFLOW",
        "use_full_workflow": True,
        "top_k_passages": 4
    }

    print("POST", f"{BACKEND_BASE}/api/v1/analysis/ai-analysis")
    print("Payload:", json.dumps(trigger_payload, indent=2))
    print("\nWaiting for multi-agent pipeline execution through Backend API...")

    analysis_resp = client.post(
        f"{BACKEND_BASE}/api/v1/analysis/ai-analysis",
        headers=headers,
        json=trigger_payload,
        timeout=180.0
    )

    print(f"\nBackend Response Status: HTTP {analysis_resp.status_code}")
    if analysis_resp.status_code != 200:
        print("Error detail:", analysis_resp.text)
        exit(1)

    result = analysis_resp.json()
    print("Execution ID / Request ID:", result.get("request_id"))
    print("Status:", result.get("status"))
    print("Summary:", result.get("summary"))
    print("Findings Count:", len(result.get("findings", [])))
    print("Execution Time (ms):", result.get("execution_time_ms"))
    print("AI Drives Compliance:", result.get("ai_drives_compliance"))

    print("\n" + "=" * 70)
    print("4. RETRIEVING STEP-BY-STEP EXECUTION TRACES FROM AI SERVICE")
    print("=" * 70)

    wf_id = result.get("request_id")
    trace_resp = client.get(f"{AI_SERVICE_BASE}/workflow/traces/{wf_id}")
    if trace_resp.status_code == 200:
        trace = trace_resp.json()
        print(f"Workflow: {trace.get('workflow_name')}")
        print(f"Overall Status: {trace.get('status')}")
        print(f"Total Duration (ms): {trace.get('total_duration_ms')}")
        print("\nAgent Traces:")
        for step in trace.get("steps", []):
            print(f"  • {step.get('agent_name')}: {step.get('status')} ({step.get('duration_ms')} ms)")
            print(f"    - Input Ref: {step.get('input_ref')}")
            print(f"    - Output Ref: {step.get('output_ref')}")
            print(f"    - Downstream: {step.get('downstream_agent')}")
            if step.get("error_detail"):
                print(f"    - Error: {step.get('error_detail')}")
    else:
        print(f"Direct ID lookup returned {trace_resp.status_code}, fetching latest traces...")
        recent_resp = client.get(f"{AI_SERVICE_BASE}/workflow/traces")
        traces = recent_resp.json().get("traces", [])
        if traces:
            latest = traces[0]
            print(f"Latest Workflow ID: {latest.get('workflow_id')} ({latest.get('status')})")
            for step in latest.get("steps", []):
                print(f"  • {step.get('agent_name')}: {step.get('status')} ({step.get('duration_ms')} ms) -> {step.get('downstream_agent')}")

    print("\n" + "=" * 70)
    print("5. VERIFIED DELIVERABLE (FIRST 500 CHARACTERS)")
    print("=" * 70)
    findings = result.get("findings", [])
    if findings:
        print(findings[0].get("description", "")[:500])
    print("=" * 70)