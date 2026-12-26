"""SQLite data layer for ScholarOS. Existing records are preserved during upgrades."""
import sqlite3
from pathlib import Path

DATABASE_NAME = Path(__file__).resolve().with_name("scholaros.db")


def get_connection():
    conn = sqlite3.connect(DATABASE_NAME)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    return conn


def create_table():
    with get_connection() as conn:
        conn.execute("""CREATE TABLE IF NOT EXISTS assignments (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL, subject TEXT NOT NULL, deadline TEXT NOT NULL,
            completed INTEGER NOT NULL DEFAULT 0, priority TEXT DEFAULT 'Medium'
        )""")
        columns = {row["name"] for row in conn.execute("PRAGMA table_info(assignments)")}
        if "priority" not in columns:
            conn.execute("ALTER TABLE assignments ADD COLUMN priority TEXT DEFAULT 'Medium'")
        conn.execute("""CREATE TABLE IF NOT EXISTS study_sessions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            subject TEXT NOT NULL, duration INTEGER NOT NULL, study_date TEXT NOT NULL
        )""")
        conn.execute("""CREATE TABLE IF NOT EXISTS subjects (
            id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL UNIQUE
        )""")


def add_assignment(title, subject, deadline, priority="Medium"):
    with get_connection() as conn:
        cur = conn.execute("INSERT INTO assignments(title,subject,deadline,priority) VALUES(?,?,?,?)", (title, subject, deadline, priority))
        return cur.lastrowid


def get_assignments():
    with get_connection() as conn:
        return conn.execute("SELECT * FROM assignments ORDER BY completed ASC, deadline ASC, id DESC").fetchall()


def get_assignment(assignment_id):
    with get_connection() as conn:
        return conn.execute("SELECT * FROM assignments WHERE id=?", (assignment_id,)).fetchone()


def update_assignment(assignment_id, title, subject, deadline, priority="Medium"):
    with get_connection() as conn:
        conn.execute("UPDATE assignments SET title=?,subject=?,deadline=?,priority=? WHERE id=?", (title, subject, deadline, priority, assignment_id))


def delete_assignment(assignment_id):
    with get_connection() as conn:
        conn.execute("DELETE FROM assignments WHERE id=?", (assignment_id,))


def mark_completed(assignment_id):
    with get_connection() as conn:
        conn.execute("UPDATE assignments SET completed=1 WHERE id=?", (assignment_id,))


def get_assignment_stats():
    with get_connection() as conn:
        row = conn.execute("SELECT COUNT(*) total, SUM(CASE WHEN completed=1 THEN 1 ELSE 0 END) completed FROM assignments").fetchone()
    total, completed = row["total"] or 0, row["completed"] or 0
    return {"total": total, "completed": completed, "pending": total-completed, "percentage": round(completed*100/total) if total else 0}


def add_subject(name):
    try:
        with get_connection() as conn:
            conn.execute("INSERT INTO subjects(name) VALUES(?)", (name,))
        return True
    except sqlite3.IntegrityError:
        return False


def get_subjects():
    with get_connection() as conn:
        return conn.execute("SELECT * FROM subjects ORDER BY name COLLATE NOCASE").fetchall()


def delete_subject(subject_id):
    with get_connection() as conn:
        conn.execute("DELETE FROM subjects WHERE id=?", (subject_id,))


def add_study_session(subject, duration, study_date):
    with get_connection() as conn:
        conn.execute("INSERT INTO study_sessions(subject,duration,study_date) VALUES(?,?,?)", (subject, duration, study_date))


def get_study_sessions(limit=None):
    with get_connection() as conn:
        query = "SELECT * FROM study_sessions ORDER BY study_date DESC, id DESC"
        return conn.execute(query + (" LIMIT ?" if limit else ""), (limit,) if limit else ()).fetchall()


def get_total_study_time():
    with get_connection() as conn:
        return conn.execute("SELECT COALESCE(SUM(duration),0) FROM study_sessions").fetchone()[0]


def get_subject_study_totals():
    with get_connection() as conn:
        return conn.execute("SELECT subject, SUM(duration) minutes FROM study_sessions GROUP BY subject ORDER BY minutes DESC").fetchall()


def get_weekly_study_totals():
    with get_connection() as conn:
        return conn.execute("""SELECT study_date, SUM(duration) minutes FROM study_sessions
            WHERE study_date >= date('now','-6 days') GROUP BY study_date ORDER BY study_date""").fetchall()
