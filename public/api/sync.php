<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store, no-cache, must-revalidate');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

$rawKey = $_GET['key'] ?? '';
$syncKey = preg_replace('/[^a-zA-Z0-9_-]/', '', (string)$rawKey);
if ($syncKey === '' || strlen($syncKey) < 3 || strlen($syncKey) > 64) {
    http_response_code(400);
    echo json_encode(['ok' => false, 'error' => 'Invalid sync key']);
    exit;
}

$dataDir = __DIR__ . '/data';
if (!is_dir($dataDir)) {
    @mkdir($dataDir, 0755, true);
}

$htaccessData = $dataDir . '/.htaccess';
if (!file_exists($htaccessData)) {
    @file_put_contents($htaccessData, "Require all denied\n");
}

$dbPath = $dataDir . '/ocnote.sqlite';

try {
    $pdo = new PDO('sqlite:' . $dbPath, null, null, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    ]);
    $pdo->exec('PRAGMA journal_mode = WAL;');
    $pdo->exec(
        'CREATE TABLE IF NOT EXISTS workspaces (
            sync_key TEXT PRIMARY KEY,
            state_json TEXT NOT NULL,
            updated_at INTEGER NOT NULL
        )'
    );

    if ($_SERVER['REQUEST_METHOD'] === 'GET') {
        $stmt = $pdo->prepare('SELECT state_json, updated_at FROM workspaces WHERE sync_key = :key LIMIT 1');
        $stmt->execute([':key' => $syncKey]);
        $row = $stmt->fetch();

        if (!$row) {
            echo json_encode(['ok' => true, 'exists' => false]);
            exit;
        }

        $decoded = json_decode($row['state_json'], true);
        echo json_encode([
            'ok' => true,
            'exists' => true,
            'updatedAt' => (int)$row['updated_at'],
            'state' => $decoded,
        ]);
        exit;
    }

    if ($_SERVER['REQUEST_METHOD'] === 'POST') {
        $body = file_get_contents('php://input');
        $payload = json_decode((string)$body, true);

        if (!is_array($payload) || !isset($payload['state']) || !is_array($payload['state'])) {
            http_response_code(400);
            echo json_encode(['ok' => false, 'error' => 'Invalid payload']);
            exit;
        }

        $incomingUpdatedAt = isset($payload['updatedAt']) ? (int)$payload['updatedAt'] : (int)(microtime(true) * 1000);
        $stateJson = json_encode($payload['state'], JSON_UNESCAPED_UNICODE);

        $stmt = $pdo->prepare('SELECT updated_at FROM workspaces WHERE sync_key = :key LIMIT 1');
        $stmt->execute([':key' => $syncKey]);
        $existing = $stmt->fetch();

        if ($existing && (int)$existing['updated_at'] > $incomingUpdatedAt) {
            echo json_encode([
                'ok' => true,
                'conflict' => true,
                'updatedAt' => (int)$existing['updated_at'],
            ]);
            exit;
        }

        $upsert = $pdo->prepare(
            'INSERT INTO workspaces (sync_key, state_json, updated_at)
             VALUES (:key, :state, :updated)
             ON CONFLICT(sync_key) DO UPDATE SET
               state_json = excluded.state_json,
               updated_at = excluded.updated_at'
        );
        $upsert->execute([
            ':key' => $syncKey,
            ':state' => $stateJson,
            ':updated' => $incomingUpdatedAt,
        ]);

        echo json_encode([
            'ok' => true,
            'updatedAt' => $incomingUpdatedAt,
        ]);
        exit;
    }

    http_response_code(405);
    echo json_encode(['ok' => false, 'error' => 'Method not allowed']);
} catch (Throwable $e) {
    http_response_code(500);
    echo json_encode(['ok' => false, 'error' => 'Database error']);
}
