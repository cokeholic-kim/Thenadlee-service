/**
 * 검색용 페이지에서 JS·CSS 태그(빌드마다 파일 이름이 바뀜)를 자리 표시로 바꿈 — prerender-pages.js 가 부름
 *   실제 태그는 서버의 public/page.php 가 index.html 에서 읽어 넣음 → 아래 두 값은 page.php 와 같아야 함
 */
const ASSETS_PLACEHOLDER = '<!--app-assets-->';
const ASSETS_PATTERN = /(?:<script[^>]*\ssrc="\/static\/js\/[^"]+"[^>]*><\/script>|<link[^>]*\shref="\/static\/css\/[^"]+"[^>]*>)+/;

// 태그를 못 찾거나 다른 곳에 파일 이름이 남아 있으면 화면이 뜨지 않거나 매번 다시 올라가므로 빌드를 멈춤
function withoutAssets(html) {
    const result = html.replace(ASSETS_PATTERN, ASSETS_PLACEHOLDER);
    if (result === html) throw new Error('index.html 에서 JS·CSS 태그를 찾지 못했습니다. app-assets.js 와 page.php 의 ASSETS_PATTERN 을 확인해 주세요.');
    if (/\/static\/(js|css)\//.test(result)) throw new Error('index.html 의 JS·CSS 태그가 한곳에 모여 있지 않습니다. app-assets.js 와 page.php 를 확인해 주세요.');
    return result;
}

module.exports = { withoutAssets };
