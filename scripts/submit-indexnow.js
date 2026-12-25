/**
 * 검색엔진에 바뀐 주소 알리기 (IndexNow: 네이버·빙 등 참여 검색엔진에 함께 전달됨)
 *   미리 보기: node scripts/submit-indexnow.js
 *   보내기:    node scripts/submit-indexnow.js --send
 * 화면이나 글을 크게 바꾼 뒤에만 실행 (매번 보내지 않음). 사이트 소유 확인은 public/indexnow-{키}.txt 로 함
 *   → 키는 누구나 볼 수 있게 공개해 두는 값이라 비밀이 아님
 */
const fs = require('fs');
const path = require('path');
const { ROOT_DIR, resolveSiteUrl } = require('./site-url');

const ENDPOINT = 'https://api.indexnow.org/indexnow';
const KEY_FILE_PATTERN = /^indexnow-([a-f0-9]{32})\.txt$/;
// 회원의 공개 일정은 나중에 비공개가 될 수 있어 보내지 않음 (참여 기관 중 페이지를 보관하는 곳이 있음)
const EXCLUDED_PATHS = ['/itinerary/'];
const SEND_FLAG = '--send';

function findKey() {
    const file = fs.readdirSync(path.join(ROOT_DIR, 'public')).find((name) => KEY_FILE_PATTERN.test(name));
    if (!file) throw new Error('public 폴더에 IndexNow 키 파일이 없습니다.');
    return { file, key: file.match(KEY_FILE_PATTERN)[1] };
}

async function fetchText(url) {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`${url} 을 열 수 없습니다. (${response.status})`);
    return response.text();
}

async function readSitemapUrls(siteUrl) {
    const xml = await fetchText(`${siteUrl}/sitemap.xml`);
    const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1].replace(/&amp;/g, '&'));
    return urls.filter((url) => !EXCLUDED_PATHS.some((prefix) => new URL(url).pathname.startsWith(prefix)));
}

// 키 파일이 배포돼 있어야 검색엔진이 우리 사이트의 요청으로 인정함
async function requireDeployedKey(keyLocation, key) {
    if ((await fetchText(keyLocation)).trim() !== key) throw new Error('배포된 키 파일의 내용이 다릅니다.');
}

async function submit(siteUrl, urlList) {
    const { file, key } = findKey();
    const keyLocation = `${siteUrl}/${file}`;
    await requireDeployedKey(keyLocation, key);
    const response = await fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
        body: JSON.stringify({ host: new URL(siteUrl).host, key, keyLocation, urlList }),
    });
    if (!response.ok) throw new Error(`IndexNow 요청 실패 (${response.status}) ${await response.text()}`);
    return response.status;
}

async function main() {
    const siteUrl = resolveSiteUrl();
    const urls = await readSitemapUrls(siteUrl);
    console.log(`${siteUrl} 주소 ${urls.length}개`);
    if (!process.argv.includes(SEND_FLAG)) {
        console.log(`${urls.join('\n')}\n보내려면 ${SEND_FLAG} 를 붙이세요.`);
        return;
    }
    console.log(`보냈습니다. (응답 ${await submit(siteUrl, urls)})`);
}

main().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
});
