// 검색엔진용 HTML 을 만들 때 함께 쓰는 글자 처리 (prerender-pages.js·theme-pages.js)
const escapeHtml = (text) => String(text ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const summary = (text, length) => {
    const clean = String(text || '').replace(/\s+/g, ' ').trim();
    return clean.length > length ? `${clean.slice(0, length)}…` : clean;
};

module.exports = { escapeHtml, summary };
