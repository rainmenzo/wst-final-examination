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
$password   = "Wge08psDie";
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

// Merge GET, POST, and JSON payload so all request formats work reliably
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

    // Verify section matches (supports exact "MB BSIT 1-A" or suffix like "A" / "1-A")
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

    // Verify name matches either "FIRSTNAME LASTNAME" or "LASTNAME, FIRSTNAME"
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

    // Check if student already has an examination record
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

    // Insert initial in_progress record so duplicate attempts are blocked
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
            violation_count = ?,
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

http_response_code(400);
echo json_encode([
    'ok' => false,
    'message' => 'Unknown action.',
    'received_action' => $action,
    'method' => $_SERVER['REQUEST_METHOD'] ?? 'UNKNOWN'
]);