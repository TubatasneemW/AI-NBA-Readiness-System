"""
AI-NBA Readiness System — Backend
scripts/migrate_document_lifecycle.py

Non-destructive database schema migration to add independent document lifecycle columns
and the evaluation_snapshots table.
"""

from __future__ import annotations

import sqlite3
from app.db.session import engine, Base
import app.models


def run_migration():
    print("Running document lifecycle schema migration...")
    conn = sqlite3.connect("nba_readiness.db")
    c = conn.cursor()
    c.execute("PRAGMA table_info(documents)")
    existing_cols = {r[1] for r in c.fetchall()}

    new_cols = [
        ("faculty_confirmation_status", "VARCHAR(30) DEFAULT 'AWAITING_CONFIRMATION'"),
        ("faculty_confirmed_by_id", "CHAR(32)"),
        ("faculty_confirmed_at", "DATETIME"),
        ("faculty_confirmation_notes", "TEXT"),
        ("hod_verification_status", "VARCHAR(30) DEFAULT 'PENDING_VERIFICATION'"),
        ("verification_remarks", "TEXT"),
        ("rejection_reason", "TEXT"),
    ]

    for col_name, col_type in new_cols:
        if col_name not in existing_cols:
            c.execute(f"ALTER TABLE documents ADD COLUMN {col_name} {col_type}")
            print(f"Added column {col_name} to documents")

    # Synchronize existing rows
    c.execute("UPDATE documents SET hod_verification_status = 'VERIFIED' WHERE validation_status = 'VALIDATED'")
    c.execute("UPDATE documents SET hod_verification_status = 'REJECTED' WHERE validation_status = 'REJECTED'")
    c.execute("UPDATE documents SET faculty_confirmation_status = 'CONFIRMED' WHERE validation_status = 'VALIDATED'")
    conn.commit()
    conn.close()

    Base.metadata.create_all(bind=engine)
    print("Document lifecycle schema migration completed successfully.")


if __name__ == "__main__":
    run_migration()

