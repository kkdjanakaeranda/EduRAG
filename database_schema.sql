CREATE DATABASE IF NOT EXISTS edurag_plus;
USE edurag_plus;

CREATE TABLE IF NOT EXISTS subjects (
    subject_id INT NOT NULL AUTO_INCREMENT,
    subject_name VARCHAR(100) NOT NULL,
    PRIMARY KEY (subject_id)
);

CREATE TABLE IF NOT EXISTS topics (
    topic_id INT NOT NULL AUTO_INCREMENT,
    subject_id INT DEFAULT NULL,
    topic_name VARCHAR(150) DEFAULT NULL,
    PRIMARY KEY (topic_id),
    KEY subject_id (subject_id),
    CONSTRAINT topics_ibfk_1
        FOREIGN KEY (subject_id) REFERENCES subjects(subject_id)
);

CREATE TABLE IF NOT EXISTS sessions (
    session_id INT NOT NULL AUTO_INCREMENT,
    session_name VARCHAR(150) NOT NULL,
    created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (session_id)
);

CREATE TABLE IF NOT EXISTS documents (
    document_id INT NOT NULL AUTO_INCREMENT,
    subject_id INT DEFAULT NULL,
    session_id INT DEFAULT NULL,
    file_name VARCHAR(255) DEFAULT NULL,
    uploaded_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (document_id),
    KEY subject_id (subject_id),
    KEY session_id (session_id),
    CONSTRAINT documents_ibfk_1
        FOREIGN KEY (subject_id) REFERENCES subjects(subject_id),
    CONSTRAINT fk_documents_session
        FOREIGN KEY (session_id) REFERENCES sessions(session_id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS questions (
    question_id INT NOT NULL AUTO_INCREMENT,
    session_id INT DEFAULT NULL,
    question_text TEXT NOT NULL,
    answer_mode VARCHAR(50) DEFAULT NULL,
    asked_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (question_id),
    KEY session_id (session_id),
    CONSTRAINT fk_questions_session
        FOREIGN KEY (session_id) REFERENCES sessions(session_id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS answers (
    answer_id INT NOT NULL AUTO_INCREMENT,
    question_id INT DEFAULT NULL,
    answer_text TEXT,
    confidence_score FLOAT DEFAULT NULL,
    PRIMARY KEY (answer_id),
    KEY question_id (question_id),
    CONSTRAINT answers_ibfk_1
        FOREIGN KEY (question_id) REFERENCES questions(question_id)
);

CREATE TABLE IF NOT EXISTS confidence_metrics (
    metric_id INT NOT NULL AUTO_INCREMENT,
    answer_id INT DEFAULT NULL,
    confidence_score FLOAT DEFAULT NULL,
    reason TEXT,
    created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (metric_id),
    KEY answer_id (answer_id),
    CONSTRAINT confidence_metrics_ibfk_1
        FOREIGN KEY (answer_id) REFERENCES answers(answer_id)
);
