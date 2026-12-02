
-- OGITECH Past Questions Bank: initial academic structure.
-- No sample questions, departments, or admin accounts.
-- Departments are created and managed from the Main Admin panel.
-- Create the first Main Admin with: php database/create-admin.php

USE pqb_db;

INSERT INTO programmes (name, sort_order)
VALUES ('ND', 1), ('HND', 2);

INSERT INTO levels (programme_id, name, sort_order)
SELECT p.id, v.name, v.ord
FROM programmes p
JOIN (
    SELECT 'ND' AS pn, 'ND I' AS name, 1 AS ord
    UNION ALL SELECT 'ND', 'ND II', 2
    UNION ALL SELECT 'HND', 'HND I', 1
    UNION ALL SELECT 'HND', 'HND II', 2
) v ON v.pn = p.name;

INSERT INTO semesters (name, sort_order)
VALUES ('First', 1), ('Second', 2);

INSERT INTO academic_sessions (start_year, name)
VALUES
    (2022, '2022/2023'),
    (2023, '2023/2024'),
    (2024, '2024/2025'),
    (2025, '2025/2026');
