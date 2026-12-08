"""
AI-NBA Readiness System — Backend
app/services/excel_service.py

Spreadsheet ingestion, detection, preview, validation, and persistence pipeline.
Supports XLSX and XLS files for academic marks, student data, and CO-PO mappings.
Preserves original workbooks and enforces strict data validation before commit.
"""

from __future__ import annotations

import logging
import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

import openpyxl
from sqlalchemy.orm import Session

from app.models.academic import Subject
from app.models.curriculum import (
    AssessmentScheme,
    COPOMapping,
    COPSOMapping,
    CourseOutcome,
    ProgramOutcome,
    ProgramSpecificOutcome,
    Student,
    StudentAssessmentMark,
)

logger = logging.getLogger(__name__)


class ExcelProcessingError(Exception):
    """Base exception for excel processing errors."""


def get_worksheets(file_path: Path) -> List[str]:
    """
    Open workbook in read-only mode and return list of sheet names.
    """
    try:
        wb = openpyxl.load_workbook(file_path, read_only=True, data_only=True)
        sheet_names = wb.sheetnames
        wb.close()
        return sheet_names
    except Exception as exc:
        logger.exception("Failed to read worksheets from %s: %s", file_path, exc)
        raise ExcelProcessingError(f"Could not open spreadsheet: {exc}") from exc


def preview_worksheet(
    file_path: Path,
    sheet_name: str,
    max_rows: int = 50,
) -> Dict[str, Any]:
    """
    Extract headers, sample rows, detected data types, and row statistics.
    """
    try:
        wb = openpyxl.load_workbook(file_path, read_only=True, data_only=True)
        if sheet_name not in wb.sheetnames:
            wb.close()
            raise ExcelProcessingError(f"Sheet '{sheet_name}' not found in workbook.")

        ws = wb[sheet_name]
        all_rows = list(ws.iter_rows(values_only=True))
        wb.close()

        if not all_rows:
            return {
                "sheet_name": sheet_name,
                "total_rows": 0,
                "columns": [],
                "sample_rows": [],
                "detected_types": {},
                "empty_cell_counts": {},
                "duplicate_row_count": 0,
            }

        # Find first non-empty row as header
        header_row_idx = 0
        while header_row_idx < len(all_rows) and not any(all_rows[header_row_idx]):
            header_row_idx += 1

        if header_row_idx >= len(all_rows):
            return {
                "sheet_name": sheet_name,
                "total_rows": 0,
                "columns": [],
                "sample_rows": [],
                "detected_types": {},
                "empty_cell_counts": {},
                "duplicate_row_count": 0,
            }

        raw_headers = all_rows[header_row_idx]
        columns = [
            str(col).strip() if col is not None else f"Column_{idx+1}"
            for idx, col in enumerate(raw_headers)
        ]

        data_rows = all_rows[header_row_idx + 1 :]
        total_data_rows = len(data_rows)

        # Detect types and empty counts
        detected_types: Dict[str, str] = {}
        empty_counts: Dict[str, int] = {col: 0 for col in columns}
        type_samples: Dict[str, List[str]] = {col: [] for col in columns}

        seen_rows = set()
        duplicate_count = 0

        for r_idx, row in enumerate(data_rows):
            # Check for non-empty
            if not any(row):
                continue

            row_tuple = tuple(row[: len(columns)])
            if row_tuple in seen_rows:
                duplicate_count += 1
            else:
                seen_rows.add(row_tuple)

            for c_idx, col_name in enumerate(columns):
                val = row[c_idx] if c_idx < len(row) else None
                if val is None or str(val).strip() == "":
                    empty_counts[col_name] += 1
                else:
                    if isinstance(val, (int, float)):
                        type_samples[col_name].append("number")
                    elif isinstance(val, datetime):
                        type_samples[col_name].append("date")
                    elif isinstance(val, bool):
                        type_samples[col_name].append("boolean")
                    else:
                        type_samples[col_name].append("string")

        for col_name in columns:
            samples = type_samples[col_name]
            if not samples:
                detected_types[col_name] = "string"
            else:
                # Most common type
                detected_types[col_name] = max(set(samples), key=samples.count)

        # Format sample rows
        sample_rows: List[Dict[str, Any]] = []
        for r_idx, row in enumerate(data_rows[:max_rows]):
            row_dict: Dict[str, Any] = {"_row_index": r_idx + 1}
            for c_idx, col_name in enumerate(columns):
                val = row[c_idx] if c_idx < len(row) else None
                if isinstance(val, datetime):
                    row_dict[col_name] = val.isoformat()
                else:
                    row_dict[col_name] = val
            sample_rows.append(row_dict)

        return {
            "sheet_name": sheet_name,
            "total_rows": total_data_rows,
            "columns": columns,
            "sample_rows": sample_rows,
            "detected_types": detected_types,
            "empty_cell_counts": empty_counts,
            "duplicate_row_count": duplicate_count,
        }

    except Exception as exc:
        logger.exception("Error previewing worksheet '%s': %s", sheet_name, exc)
        raise ExcelProcessingError(f"Failed to preview worksheet: {exc}") from exc


def validate_worksheet(
    file_path: Path,
    sheet_name: str,
    mapping_type: str,
    column_mapping: Dict[str, str],
    excluded_row_indices: List[int],
    context: Optional[Dict[str, Any]] = None,
) -> Dict[str, Any]:
    """
    Validate spreadsheet rows against expected academic schema without modifying database.
    mapping_type can be 'student_marks' or 'co_po_mapping'.
    """
    context = context or {}
    try:
        wb = openpyxl.load_workbook(file_path, read_only=True, data_only=True)
        if sheet_name not in wb.sheetnames:
            wb.close()
            raise ExcelProcessingError(f"Sheet '{sheet_name}' not found.")

        ws = wb[sheet_name]
        all_rows = list(ws.iter_rows(values_only=True))
        wb.close()

        if len(all_rows) < 2:
            return {
                "mapping_type": mapping_type,
                "sheet_name": sheet_name,
                "total_rows": 0,
                "accepted_count": 0,
                "excluded_count": 0,
                "invalid_count": 0,
                "errors": [],
                "valid_preview": [],
            }

        headers = [str(c).strip() if c is not None else "" for c in all_rows[0]]
        header_to_idx = {h: idx for idx, h in enumerate(headers) if h}

        data_rows = all_rows[1:]
        total_rows = len(data_rows)
        excluded_set = set(excluded_row_indices)

        accepted_count = 0
        excluded_count = 0
        invalid_count = 0
        errors: List[Dict[str, Any]] = []
        valid_preview: List[Dict[str, Any]] = []

        # Inverted mapping: target_field -> excel_column_name
        inv_map = {target: col for target, col in column_mapping.items()}

        default_max_marks = float(context.get("max_marks", 100.0))

        for r_idx, row in enumerate(data_rows):
            row_num = r_idx + 1
            if row_num in excluded_set:
                excluded_count += 1
                continue

            # Skip empty rows
            if not any(row):
                excluded_count += 1
                continue

            row_errors: List[str] = []
            parsed_record: Dict[str, Any] = {"_row_index": row_num}

            if mapping_type == "student_marks":
                # Fields: usn, student_name, marks_obtained, max_marks (optional)
                usn_col = inv_map.get("usn")
                name_col = inv_map.get("student_name")
                marks_col = inv_map.get("marks_obtained")
                max_marks_col = inv_map.get("max_marks")

                if not usn_col or usn_col not in header_to_idx:
                    row_errors.append("Column for 'usn' is not mapped or missing.")
                if not marks_col or marks_col not in header_to_idx:
                    row_errors.append("Column for 'marks_obtained' is not mapped or missing.")

                if row_errors:
                    invalid_count += 1
                    errors.append({"row": row_num, "reasons": row_errors})
                    continue

                # Validate USN
                usn_val = row[header_to_idx[usn_col]]
                if usn_val is None or str(usn_val).strip() == "":
                    row_errors.append("USN cannot be empty.")
                else:
                    parsed_record["usn"] = str(usn_val).strip().upper()

                # Validate Student Name
                if name_col and name_col in header_to_idx:
                    name_val = row[header_to_idx[name_col]]
                    parsed_record["student_name"] = str(name_val).strip() if name_val else ""
                else:
                    parsed_record["student_name"] = ""

                # Validate Max Marks
                row_max_marks = default_max_marks
                if max_marks_col and max_marks_col in header_to_idx:
                    mm_val = row[header_to_idx[max_marks_col]]
                    try:
                        row_max_marks = float(mm_val)
                    except (ValueError, TypeError):
                        row_errors.append(f"Invalid maximum marks value: {mm_val}")

                # Validate Marks Obtained
                marks_val = row[header_to_idx[marks_col]]
                is_absent = False
                marks_obtained = 0.0

                if marks_val is not None:
                    str_m = str(marks_val).strip().upper()
                    if str_m in ("AB", "ABSENT", "A", "NA"):
                        is_absent = True
                        marks_obtained = 0.0
                    else:
                        try:
                            marks_obtained = float(marks_val)
                            if marks_obtained < 0:
                                row_errors.append(f"Marks obtained cannot be negative: {marks_obtained}")
                            elif marks_obtained > row_max_marks:
                                row_errors.append(
                                    f"Marks obtained ({marks_obtained}) exceeds maximum ({row_max_marks})"
                                )
                        except (ValueError, TypeError):
                            row_errors.append(f"Invalid marks obtained format: {marks_val}")
                else:
                    row_errors.append("Marks obtained cannot be blank.")

                parsed_record["marks_obtained"] = marks_obtained
                parsed_record["max_marks"] = row_max_marks
                parsed_record["is_absent"] = is_absent

            elif mapping_type == "co_po_mapping":
                # Fields: co_code, po_code, correlation_level
                co_col = inv_map.get("co_code")
                po_col = inv_map.get("po_code")
                corr_col = inv_map.get("correlation_level")

                if not co_col or co_col not in header_to_idx:
                    row_errors.append("Column for 'co_code' is not mapped.")
                if not po_col or po_col not in header_to_idx:
                    row_errors.append("Column for 'po_code' is not mapped.")
                if not corr_col or corr_col not in header_to_idx:
                    row_errors.append("Column for 'correlation_level' is not mapped.")

                if row_errors:
                    invalid_count += 1
                    errors.append({"row": row_num, "reasons": row_errors})
                    continue

                co_val = row[header_to_idx[co_col]]
                po_val = row[header_to_idx[po_col]]
                corr_val = row[header_to_idx[corr_col]]

                if not co_val or str(co_val).strip() == "":
                    row_errors.append("Course outcome (CO) code is missing.")
                else:
                    parsed_record["co_code"] = str(co_val).strip().upper()

                if not po_val or str(po_val).strip() == "":
                    row_errors.append("Program outcome (PO/PSO) code is missing.")
                else:
                    parsed_record["po_code"] = str(po_val).strip().upper()

                try:
                    c_int = int(float(corr_val)) if corr_val is not None else 0
                    if c_int not in (0, 1, 2, 3):
                        row_errors.append(f"Correlation level must be 0, 1, 2, or 3 (got {corr_val})")
                    parsed_record["correlation_level"] = c_int
                except (ValueError, TypeError):
                    row_errors.append(f"Invalid correlation level: {corr_val}")

            else:
                row_errors.append(f"Unsupported mapping type: '{mapping_type}'")

            if row_errors:
                invalid_count += 1
                errors.append({"row": row_num, "reasons": row_errors})
            else:
                accepted_count += 1
                if len(valid_preview) < 50:
                    valid_preview.append(parsed_record)

        return {
            "mapping_type": mapping_type,
            "sheet_name": sheet_name,
            "total_rows": total_rows,
            "accepted_count": accepted_count,
            "excluded_count": excluded_count,
            "invalid_count": invalid_count,
            "errors": errors,
            "valid_preview": valid_preview,
        }

    except Exception as exc:
        logger.exception("Error validating worksheet '%s': %s", sheet_name, exc)
        raise ExcelProcessingError(f"Validation failed: {exc}") from exc


def commit_worksheet_data(
    db: Session,
    file_path: Path,
    sheet_name: str,
    mapping_type: str,
    column_mapping: Dict[str, str],
    excluded_row_indices: List[int],
    user_id: uuid.UUID,
    context: Dict[str, Any],
) -> Dict[str, Any]:
    """
    Commit validated records to database.
    Original workbook remains untouched on disk.
    """
    validation = validate_worksheet(
        file_path=file_path,
        sheet_name=sheet_name,
        mapping_type=mapping_type,
        column_mapping=column_mapping,
        excluded_row_indices=excluded_row_indices,
        context=context,
    )

    if validation["accepted_count"] == 0:
        raise ExcelProcessingError("No valid rows to commit. Check validation errors.")

    committed_count = 0
    now = datetime.now(timezone.utc)

    try:
        if mapping_type == "student_marks":
            subject_id_raw = context.get("subject_id")
            scheme_id_raw = context.get("assessment_scheme_id")

            if not subject_id_raw:
                raise ExcelProcessingError("subject_id is required for student marks import.")
            if not scheme_id_raw:
                raise ExcelProcessingError("assessment_scheme_id is required for student marks import.")

            subject_id = (
                uuid.UUID(str(subject_id_raw))
                if isinstance(subject_id_raw, str)
                else subject_id_raw
            )
            scheme_id = (
                uuid.UUID(str(scheme_id_raw))
                if isinstance(scheme_id_raw, str)
                else scheme_id_raw
            )

            # Re-read and iterate valid rows
            wb = openpyxl.load_workbook(file_path, read_only=True, data_only=True)
            ws = wb[sheet_name]
            all_rows = list(ws.iter_rows(values_only=True))
            wb.close()

            headers = [str(c).strip() if c is not None else "" for c in all_rows[0]]
            header_to_idx = {h: idx for idx, h in enumerate(headers) if h}
            inv_map = {target: col for target, col in column_mapping.items()}

            usn_col = inv_map["usn"]
            marks_col = inv_map["marks_obtained"]
            name_col = inv_map.get("student_name")
            max_marks_col = inv_map.get("max_marks")
            default_max = float(context.get("max_marks", 100.0))

            excluded_set = set(excluded_row_indices)

            for r_idx, row in enumerate(all_rows[1:]):
                row_num = r_idx + 1
                if row_num in excluded_set or not any(row):
                    continue

                usn_val = row[header_to_idx[usn_col]]
                marks_val = row[header_to_idx[marks_col]]
                if not usn_val or marks_val is None:
                    continue

                usn_str = str(usn_val).strip().upper()

                # Find or create student
                student = db.query(Student).filter(Student.usn == usn_str).first()
                if not student:
                    student_name = ""
                    if name_col and name_col in header_to_idx and row[header_to_idx[name_col]]:
                        student_name = str(row[header_to_idx[name_col]]).strip()
                    else:
                        student_name = f"Student {usn_str}"

                    student = Student(
                        usn=usn_str,
                        full_name=student_name,
                        department=context.get("department", "AIML"),
                        is_active=True,
                    )
                    db.add(student)
                    db.flush()

                # Calculate marks
                row_max = default_max
                if max_marks_col and max_marks_col in header_to_idx:
                    try:
                        row_max = float(row[header_to_idx[max_marks_col]])
                    except Exception:
                        pass

                is_absent = False
                obtained = 0.0
                str_m = str(marks_val).strip().upper()
                if str_m in ("AB", "ABSENT", "A", "NA"):
                    is_absent = True
                    obtained = 0.0
                else:
                    try:
                        obtained = min(float(marks_val), row_max)
                    except Exception:
                        continue

                # Upsert mark
                existing_mark = (
                    db.query(StudentAssessmentMark)
                    .filter(
                        StudentAssessmentMark.student_id == student.id,
                        StudentAssessmentMark.assessment_scheme_id == scheme_id,
                    )
                    .first()
                )

                if existing_mark:
                    existing_mark.marks_obtained = obtained
                    existing_mark.max_marks = row_max
                    existing_mark.is_absent = is_absent
                    existing_mark.updated_at = now
                else:
                    new_mark = StudentAssessmentMark(
                        student_id=student.id,
                        subject_id=subject_id,
                        assessment_scheme_id=scheme_id,
                        marks_obtained=obtained,
                        max_marks=row_max,
                        is_absent=is_absent,
                        created_at=now,
                        updated_at=now,
                    )
                    db.add(new_mark)

                committed_count += 1

            db.commit()

        elif mapping_type == "co_po_mapping":
            subject_id_raw = context.get("subject_id")
            if not subject_id_raw:
                raise ExcelProcessingError("subject_id is required for CO-PO mapping import.")

            subject_id = (
                uuid.UUID(str(subject_id_raw))
                if isinstance(subject_id_raw, str)
                else subject_id_raw
            )

            # Re-read
            wb = openpyxl.load_workbook(file_path, read_only=True, data_only=True)
            ws = wb[sheet_name]
            all_rows = list(ws.iter_rows(values_only=True))
            wb.close()

            headers = [str(c).strip() if c is not None else "" for c in all_rows[0]]
            header_to_idx = {h: idx for idx, h in enumerate(headers) if h}
            inv_map = {target: col for target, col in column_mapping.items()}

            co_col = inv_map["co_code"]
            po_col = inv_map["po_code"]
            corr_col = inv_map["correlation_level"]

            excluded_set = set(excluded_row_indices)

            for r_idx, row in enumerate(all_rows[1:]):
                row_num = r_idx + 1
                if row_num in excluded_set or not any(row):
                    continue

                co_code = str(row[header_to_idx[co_col]]).strip().upper()
                po_code = str(row[header_to_idx[po_col]]).strip().upper()
                try:
                    corr = int(float(row[header_to_idx[corr_col]]))
                except Exception:
                    continue

                if corr <= 0:
                    continue

                # Find CO
                co = (
                    db.query(CourseOutcome)
                    .filter(
                        CourseOutcome.subject_id == subject_id,
                        CourseOutcome.code == co_code,
                    )
                    .first()
                )
                if not co:
                    continue

                # Check PO or PSO
                if po_code.startswith("PSO"):
                    pso = (
                        db.query(ProgramSpecificOutcome)
                        .filter(ProgramSpecificOutcome.code == po_code)
                        .first()
                    )
                    if pso:
                        existing_pso_map = (
                            db.query(COPSOMapping)
                            .filter(
                                COPSOMapping.course_outcome_id == co.id,
                                COPSOMapping.program_specific_outcome_id == pso.id,
                            )
                            .first()
                        )
                        if existing_pso_map:
                            existing_pso_map.correlation_level = corr
                        else:
                            db.add(
                                COPSOMapping(
                                    course_outcome_id=co.id,
                                    program_specific_outcome_id=pso.id,
                                    correlation_level=corr,
                                )
                            )
                        committed_count += 1
                else:
                    po = (
                        db.query(ProgramOutcome)
                        .filter(ProgramOutcome.code == po_code)
                        .first()
                    )
                    if po:
                        existing_po_map = (
                            db.query(COPOMapping)
                            .filter(
                                COPOMapping.course_outcome_id == co.id,
                                COPOMapping.program_outcome_id == po.id,
                            )
                            .first()
                        )
                        if existing_po_map:
                            existing_po_map.correlation_level = corr
                        else:
                            db.add(
                                COPOMapping(
                                    course_outcome_id=co.id,
                                    program_outcome_id=po.id,
                                    correlation_level=corr,
                                )
                            )
                        committed_count += 1

            db.commit()

        return {
            "success": True,
            "sheet_name": sheet_name,
            "mapping_type": mapping_type,
            "committed_count": committed_count,
            "message": f"Successfully persisted {committed_count} records from worksheet '{sheet_name}'.",
            "timestamp": now,
        }

    except Exception as exc:
        db.rollback()
        logger.exception("Error committing worksheet data: %s", exc)
        raise ExcelProcessingError(f"Commit failed: {exc}") from exc

