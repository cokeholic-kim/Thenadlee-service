<?php

declare(strict_types=1);

/**
 * 빌드 때 미리 만든 검색용 페이지(front/pages/*.html)에 지금 버전의 JS·CSS 태그를 넣어 보냄 (root/.htaccess 가 이 파일로 보냄)
 *   JS·CSS 파일 이름은 빌드마다 바뀌므로 페이지에는 자리 표시만 두고, 이름은 index.html 한 곳에서 읽음
 *   → 화면 코드만 바뀐 배포에서는 검색용 페이지를 다시 올리지 않음
 *   배포는 새 JS·CSS 올리기 → index.html 바꾸기 → 이전 JS·CSS 지우기 순서라, index.html 에 적힌 파일은 늘 서버에 있음
 */
const PAGES_DIR = __DIR__ . '/pages';
const APP_SHELL = __DIR__ . '/index.html';
// scripts/app-assets.js 와 같은 값
const ASSETS_PLACEHOLDER = '<!--app-assets-->';
const ASSETS_PATTERN = '~(?:<script[^>]*\ssrc="/static/js/[^"]+"[^>]*></script>|<link[^>]*\shref="/static/css/[^"]+"[^>]*>)+~';
// 배포가 파일을 바꾸는 순간에는 덜 쓰인 파일이 읽힐 수 있어 잠깐 기다렸다 다시 읽음
const READ_ATTEMPTS = 20;
const READ_RETRY_MICROSECONDS = 100_000;

function readCompleteHtml(string $path): ?string
{
    for ($attempt = 1; $attempt <= READ_ATTEMPTS; $attempt++) {
        $html = @file_get_contents($path);
        if ($html !== false && str_ends_with(rtrim($html), '</html>')) {
            return $html;
        }
        usleep(READ_RETRY_MICROSECONDS);
    }
    return null;
}

// 주소(/, /map/Jeju, /guide/Jeju/3)에 맞는 페이지 파일. pages 폴더 밖은 열지 않음
function pageFile(string $requestUri): ?string
{
    $path = trim(rawurldecode(explode('?', $requestUri, 2)[0]), '/');
    if (str_contains($path, "\0")) {
        return null;
    }
    $file = realpath(PAGES_DIR . '/' . ($path === '' ? 'index' : $path) . '.html');
    return $file !== false && str_starts_with($file, realpath(PAGES_DIR) . DIRECTORY_SEPARATOR) ? $file : null;
}

function renderPage(string $file): ?string
{
    $page = readCompleteHtml($file);
    $shell = readCompleteHtml(APP_SHELL);
    if ($page === null || $shell === null || preg_match(ASSETS_PATTERN, $shell, $assets) !== 1) {
        return null;
    }
    return str_replace(ASSETS_PLACEHOLDER, $assets[0], $page);
}

// 브라우저·검색 로봇이 가진 것과 같은 내용인지 (서버 압축이 ETag 뒤에 붙이는 -gzip 은 떼고 비교)
function isNotModified(string $etag): bool
{
    $sent = str_replace(['W/', '-gzip'], '', $_SERVER['HTTP_IF_NONE_MATCH'] ?? '');
    return in_array($etag, array_map('trim', explode(',', $sent)), true);
}

function sendUnavailable(int $status, string $message): void
{
    http_response_code($status);
    header('Content-Type: text/plain; charset=utf-8');
    header('Cache-Control: no-store');
    if ($status === 503) {
        header('Retry-After: 30');
    }
    echo $message;
}

function main(): void
{
    $file = pageFile($_SERVER['REQUEST_URI'] ?? '/');
    if ($file === null) {
        sendUnavailable(404, '페이지를 찾을 수 없습니다.');
        return;
    }
    $html = renderPage($file);
    if ($html === null) {
        sendUnavailable(503, '새 버전을 올리는 중입니다. 잠시 뒤 다시 열어 주세요.');
        return;
    }
    $etag = '"' . md5($html) . '"';
    header('Content-Type: text/html; charset=utf-8');
    header('Cache-Control: no-cache');
    header('ETag: ' . $etag);
    if (isNotModified($etag)) {
        http_response_code(304);
        return;
    }
    echo $html;
}

main();
