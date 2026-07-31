import mysql.connector
import os
import sys
from dotenv import load_dotenv

# Ensure we load env from backend dir
load_dotenv(os.path.join(os.path.dirname(__file__), ".env"))

def get_connection():
    return mysql.connector.connect(
        host=os.getenv("DB_HOST", "localhost"),
        port=int(os.getenv("DB_PORT", "3306")),
        user=os.getenv("DB_USER", "root"),
        password=os.getenv("DB_PASSWORD", ""),
        database=os.getenv("DB_NAME", "edurag_plus"),
    )

def migrate():
    conn = get_connection()
    cursor = conn.cursor()
    try:
        # 1. Create sessions table
        cursor.execute("""
        CREATE TABLE IF NOT EXISTS sessions (
            session_id INT NOT NULL AUTO_INCREMENT,
            session_name VARCHAR(150) NOT NULL,
            created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY (session_id)
        );
        """)
        print("Table 'sessions' checked/created.")

        # 2. Add session_id column to documents if it doesn't exist
        cursor.execute("SHOW COLUMNS FROM documents LIKE 'session_id'")
        if not cursor.fetchone():
            cursor.execute("""
            ALTER TABLE documents 
            ADD COLUMN session_id INT DEFAULT NULL,
            ADD CONSTRAINT fk_documents_session 
                FOREIGN KEY (session_id) REFERENCES sessions(session_id) 
                ON DELETE CASCADE;
            """)
            print("Column 'session_id' added to table 'documents'.")
        else:
            print("Column 'session_id' already exists in table 'documents'.")

        # 3. Add session_id column to questions if it doesn't exist
        cursor.execute("SHOW COLUMNS FROM questions LIKE 'session_id'")
        if not cursor.fetchone():
            cursor.execute("""
            ALTER TABLE questions 
            ADD COLUMN session_id INT DEFAULT NULL,
            ADD CONSTRAINT fk_questions_session 
                FOREIGN KEY (session_id) REFERENCES sessions(session_id) 
                ON DELETE CASCADE;
            """)
            print("Column 'session_id' added to table 'questions'.")
        else:
            print("Column 'session_id' already exists in table 'questions'.")

        conn.commit()
        print("Migration completed successfully.")
    except Exception as e:
        conn.rollback()
        print(f"Migration failed: {e}")
        raise
    finally:
        cursor.close()
        conn.close()

if __name__ == "__main__":
    migrate()
