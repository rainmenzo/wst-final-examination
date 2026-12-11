<?php
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

$servername = "sql206.infinityfree.com";
$username   = "if0_43430830";
$password   = "Ege01psKie";
$database   = "if0_43430830_omsulms";

$mysqli = new mysqli($servername, $username, $password, $database);
if ($mysqli->connect_error) {
    http_response_code(500);
    echo json_encode(['ok' => false, 'message' => 'Database connection failed.']);
    exit;
}
$mysqli->set_charset('utf8mb4');

$rawBody = file_get_contents('php://input');
$jsonInput = json_decode($rawBody, true);
if (!is_array($jsonInput)) {
    $jsonInput = [];
}

$input = array_merge($_GET, $_POST, $jsonInput);

$action = trim((string)($input['action'] ?? ''));
$examId = isset($input['exam_id']) && is_numeric($input['exam_id']) ? (int)$input['exam_id'] : 1;

function normalizeName(string $str): string {
    $str = preg_replace('/[^a-zA-Z0-9\s,.-]/', ' ', strtoupper(trim($str)));
    $str = preg_replace('/\s+/', ' ', $str);
    return trim($str);
}

if ($action === 'verify_student') {
    $studentIdInput = trim((string)($input['student_id'] ?? ''));
    $nameInput      = trim((string)($input['fullname'] ?? ''));
    $sectionInput   = trim((string)($input['section'] ?? ''));

    if ($studentIdInput === '' || $nameInput === '' || $sectionInput === '') {
        echo json_encode([
            'ok' => false,
            'message' => 'Please enter your Student ID, Full Name, and Section.'
        ]);
        exit;
    }

    $stmt = $mysqli->prepare("
        SELECT id, firstname, lastname, studentid, yearandsection, email
        FROM students
        WHERE LOWER(TRIM(studentid)) = LOWER(TRIM(?))
        LIMIT 1
    ");
    $stmt->bind_param('s', $studentIdInput);
    $stmt->execute();
    $res = $stmt->get_result();
    $student = $res->fetch_assoc();
    $stmt->close();

    if (!$student) {
        echo json_encode([
            'ok' => false,
            'message' => 'Student ID was not found in the database.'
        ]);
        exit;
    }

    $dbSec = strtoupper(trim((string)$student['yearandsection']));
    $reqSec = strtoupper(trim($sectionInput));
    if ($reqSec === 'D-ORANGE') {
        $reqSec = 'D';
    }

    $sectionMatches = ($dbSec === $reqSec) ||
        preg_match('/(^|\s|-)' . preg_quote($reqSec, '/') . '$/i', $dbSec);

    if (!$sectionMatches) {
        echo json_encode([
            'ok' => false,
            'message' => "Section mismatch. Your registered section is {$student['yearandsection']}."
        ]);
        exit;
    }

    $firstLast = normalizeName($student['firstname'] . ' ' . $student['lastname']);
    $lastFirst = normalizeName($student['lastname'] . ', ' . $student['firstname']);
    $givenNorm = normalizeName($nameInput);

    if ($givenNorm !== $firstLast && $givenNorm !== $lastFirst) {
        echo json_encode([
            'ok' => false,
            'message' => 'Student Name does not match the record for this Student ID.'
        ]);
        exit;
    }

    $chk = $mysqli->prepare("
        SELECT id, attempt_status, mc_score, code_score, score, submitted_at
        FROM examination_summary
        WHERE exam_id = ? AND student_id = ?
        LIMIT 1
    ");
    $chk->bind_param('ii', $examId, $student['id']);
    $chk->execute();
    $existing = $chk->get_result()->fetch_assoc();
    $chk->close();

    if ($existing) {
        echo json_encode([
            'ok' => false,
            'already_taken' => true,
            'message' => 'You already have an examination record. You are not allowed to take the questionnaire again.',
            'record' => $existing
        ]);
        exit;
    }

    $ins = $mysqli->prepare("
        INSERT INTO examination_summary (exam_id, student_id, status, attempt_status, started_at)
        VALUES (?, ?, 'not published', 'in_progress', NOW())
    ");
    $ins->bind_param('ii', $examId, $student['id']);
    $ins->execute();
    $summaryId = $ins->insert_id;
    $ins->close();

    echo json_encode([
        'ok' => true,
        'student' => [
            'db_id' => (int)$student['id'],
            'student_id' => $student['studentid'],
            'fullname' => trim($student['firstname'] . ' ' . $student['lastname']),
            'yearandsection' => $student['yearandsection'],
            'summary_id' => (int)$summaryId
        ]
    ]);
    exit;
}

if ($action === 'log_violation') {
    $studentDbId      = isset($input['student_db_id']) ? (int)$input['student_db_id'] : 0;
    $summaryId        = isset($input['summary_id']) && is_numeric($input['summary_id']) ? (int)$input['summary_id'] : null;
    $rawType          = trim((string)($input['violation_type'] ?? 'other'));
    $violationDetails = trim((string)($input['violation_details'] ?? 'Proctoring restriction triggered'));
    $strikeNumber     = isset($input['strike_number']) ? max(1, (int)$input['strike_number']) : 1;

    $allowedTypes = [
        'changing_tabs',
        'alt_tab',
        'right_click',
        'page_refresh',
        'copy_paste',
        'window_blur',
        'other'
    ];
    $violationType = in_array($rawType, $allowedTypes, true) ? $rawType : 'other';

    if ($studentDbId <= 0) {
        echo json_encode([
            'ok' => false,
            'message' => 'Invalid student session for violation logging.'
        ]);
        exit;
    }

    if (!$summaryId) {
        $findSum = $mysqli->prepare("
            SELECT id
            FROM examination_summary
            WHERE exam_id = ? AND student_id = ?
            LIMIT 1
        ");
        $findSum->bind_param('ii', $examId, $studentDbId);
        $findSum->execute();
        $sumRow = $findSum->get_result()->fetch_assoc();
        $findSum->close();
        $summaryId = $sumRow ? (int)$sumRow['id'] : null;
    }

    $ins = $mysqli->prepare("
        INSERT INTO exam_violations
            (exam_id, student_id, summary_id, violation_type, violation_details, strike_number)
        VALUES (?, ?, ?, ?, ?, ?)
    ");
    $ins->bind_param('iiissi', $examId, $studentDbId, $summaryId, $violationType, $violationDetails, $strikeNumber);
    $ins->execute();
    $violationId = $ins->insert_id;
    $ins->close();

    $upd = $mysqli->prepare("
        UPDATE examination_summary
        SET violation_count = GREATEST(COALESCE(violation_count, 0) + 1, ?)
        WHERE exam_id = ? AND student_id = ?
    ");
    $upd->bind_param('iii', $strikeNumber, $examId, $studentDbId);
    $upd->execute();
    $upd->close();

    echo json_encode([
        'ok' => true,
        'violation_id' => (int)$violationId,
        'violation_type' => $violationType,
        'strike_number' => $strikeNumber
    ]);
    exit;
}

if ($action === 'submit_exam') {
    $studentDbId = isset($input['student_db_id']) ? (int)$input['student_db_id'] : 0;
    $mcScore     = isset($input['mc_score']) ? (float)$input['mc_score'] : 0.0;
    $codeScore   = isset($input['code_score']) ? (float)$input['code_score'] : 0.0;
    $totalScore  = $mcScore + $codeScore;
    $violations  = isset($input['violation_count']) ? (int)$input['violation_count'] : 0;

    if ($studentDbId <= 0) {
        echo json_encode([
            'ok' => false,
            'message' => 'Invalid student session.'
        ]);
        exit;
    }

    $upd = $mysqli->prepare("
        UPDATE examination_summary
        SET attempt_status = 'submitted',
            status = 'published',
            mc_score = ?,
            code_score = ?,
            score = ?,
            violation_count = GREATEST(COALESCE(violation_count, 0), ?),
            submitted_at = NOW()
        WHERE exam_id = ? AND student_id = ?
    ");
    $upd->bind_param('dddiii', $mcScore, $codeScore, $totalScore, $violations, $examId, $studentDbId);
    $upd->execute();
    $upd->close();

    echo json_encode([
        'ok' => true,
        'submitted_at' => date('Y-m-d H:i:s'),
        'mc_score' => $mcScore,
        'code_score' => $codeScore,
        'total_score' => $totalScore
    ]);
    exit;
}

if ($action === 'teacher_login') {
    $loginUser = trim((string)($input['username'] ?? ''));
    $loginPass = (string)($input['password'] ?? '');

    if ($loginUser === '' || $loginPass === '') {
        echo json_encode([
            'ok' => false,
            'message' => 'Please enter your Instructor ID / Email and password.'
        ]);
        exit;
    }

    $stmt = $mysqli->prepare("
        SELECT id, fullname, email, password, department, created_at, instructor_id
        FROM teachers
        WHERE LOWER(TRIM(email)) = LOWER(TRIM(?))
           OR LOWER(TRIM(instructor_id)) = LOWER(TRIM(?))
        LIMIT 1
    ");
    $stmt->bind_param('ss', $loginUser, $loginUser);
    $stmt->execute();
    $teacher = $stmt->get_result()->fetch_assoc();
    $stmt->close();

    if ($teacher && password_verify($loginPass, (string)$teacher['password'])) {
        echo json_encode([
            'ok' => true,
            'token' => hash('sha256', $teacher['id'] . '|' . $teacher['email'] . '|' . $teacher['instructor_id']),
            'teacher' => [
                'id' => (int)$teacher['id'],
                'instructor_id' => $teacher['instructor_id'],
                'fullname' => $teacher['fullname'],
                'email' => $teacher['email'],
                'department' => $teacher['department']
            ]
        ]);
        exit;
    }

    echo json_encode([
        'ok' => false,
        'message' => 'Invalid instructor credentials.'
    ]);
    exit;
}

if ($action === 'get_teacher_report') {
    $sectionFilter = trim((string)($input['section'] ?? ''));

    $sql = "
        SELECT
            s.id AS student_db_id,
            s.studentid AS student_id,
            s.firstname,
            s.lastname,
            TRIM(CONCAT(COALESCE(s.firstname, ''), ' ', COALESCE(s.lastname, ''))) AS fullname,
            s.yearandsection,
            s.sex,
            COALESCE(es.mc_score, 0) AS mc_score,
            COALESCE(es.code_score, 0) AS code_score,
            COALESCE(es.score, COALESCE(es.mc_score, 0) + COALESCE(es.code_score, 0)) AS total_score,
            COALESCE(es.violation_count, 0) AS violation_count,
            COALESCE(es.status, 'not published') AS exam_status,
            COALESCE(es.attempt_status, 'not_started') AS attempt_status,
            es.submitted_at
        FROM students s
        LEFT JOIN examination_summary es
            ON es.student_id = s.id
           AND es.exam_id = ?
    ";

    $params = [$examId];
    $types  = 'i';

    if ($sectionFilter !== '' && strtoupper($sectionFilter) !== 'ALL') {
        $sql .= " WHERE UPPER(TRIM(s.yearandsection)) = UPPER(TRIM(?))";
        $params[] = $sectionFilter;
        $types .= 's';
    }

    $sql .= " ORDER BY s.yearandsection ASC, s.lastname ASC, s.firstname ASC";

    $stmt = $mysqli->prepare($sql);
    $stmt->bind_param($types, ...$params);
    $stmt->execute();
    $res = $stmt->get_result();

    $records = [];
    while ($row = $res->fetch_assoc()) {
        $total = (float)$row['total_score'];
        $attemptStatus = (string)$row['attempt_status'];

        if ($attemptStatus === 'not_started') {
            $remark = 'Not Started';
        } elseif ($attemptStatus !== 'submitted' && $attemptStatus !== 'auto_submitted') {
            $remark = 'In Progress';
        } elseif ($total >= 30.0 && $total <= 60.0) {
            $remark = 'Passed';
        } else {
            $remark = 'Failed';
        }

        $row['mc_score'] = (float)$row['mc_score'];
        $row['code_score'] = (float)$row['code_score'];
        $row['total_score'] = $total;
        $row['violation_count'] = (int)$row['violation_count'];
        $row['remark'] = $remark;
        $records[] = $row;
    }
    $stmt->close();

    echo json_encode([
        'ok' => true,
        'exam_id' => $examId,
        'passing_min' => 30,
        'max_score' => 60,
        'records' => $records
    ]);
    exit;
}

http_response_code(400);
echo json_encode([
    'ok' => false,
    'message' => 'Unknown action.',
    'received_action' => $action,
    'method' => $_SERVER['REQUEST_METHOD'] ?? 'UNKNOWN'
]);