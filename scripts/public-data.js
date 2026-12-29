/**
 * 검색엔진용 HTML 에 넣을 공개 자료(여행지·에디터·매거진 글)를 운영 API 에서 읽음 — prerender-pages.js 가 부름
 *   배포(PRERENDER_REQUIRE_API=true): 실패한 요청은 잠시 뒤 다시 시도하고, 끝내 못 읽으면 빌드를 멈춤 (내용 없는 검색용 HTML 이 운영에 올라가지 않게)
 *   그 밖(로컬·PR 확인): 한 번만 시도하고, 못 읽으면 seo.json 의 도시 이름으로 제목·설명만 만듦
 */
const seo = require('../src/seo/seo.json');

const API_TIMEOUT_MS = 10000;
const RETRY_DELAYS_MS = [3000, 10000, 20000];
// 매거진 글 목록을 몇 쪽까지 읽을지 (한 쪽 12개)
const ARTICLE_PAGE_LIMIT = 10;

const isRequired = () => process.env.PRERENDER_REQUIRE_API === 'true';
const wait = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });

async function requestBody(url) {
    const response = await fetch(url, { signal: AbortSignal.timeout(API_TIMEOUT_MS) });
    if (!response.ok) throw Object.assign(new Error(`응답 코드 ${response.status}`), { status: response.status });
    return (await response.json()).body;
}

// 접속 실패는 이유(ECONNREFUSED 등)가 cause 에 들어 있음
const reasonOf = (error) => [error.message, error.cause?.code].filter(Boolean).join(' ');

// 주소가 틀렸거나 없는 자료(4xx)는 다시 물어도 같으므로 바로 실패로 봄
const canRetry = (error) => !(error.status >= 400 && error.status < 500);

async function fetchBody(url) {
    const delays = isRequired() ? RETRY_DELAYS_MS : [];
    for (let attempt = 0; ; attempt += 1) {
        try {
            return await requestBody(url);
        } catch (error) {
            if (attempt >= delays.length || !canRetry(error)) throw new Error(`${url} → ${reasonOf(error)}`);
            console.warn(`[prerender] ${url} 을(를) 읽지 못해 다시 시도합니다 (${attempt + 1}/${delays.length}): ${reasonOf(error)}`);
            await wait(delays[attempt]);
        }
    }
}

// 배포 때는 하나라도 못 읽으면 멈추고, 그 밖에는 경고만 남기고 대신할 값으로 이어 감
async function loadOr(fallback, what, load) {
    try {
        return await load();
    } catch (error) {
        if (isRequired()) throw new Error(`${what} 읽기 실패: ${error.message}`);
        console.warn(`[prerender] ${what} 읽기 실패, 빼고 이어 갑니다: ${error.message}`);
        return fallback;
    }
}

async function loadCity(apiUrl, city) {
    const name = encodeURIComponent(city.name);
    return {
        ...city,
        spots: await fetchBody(`${apiUrl}/place/spot/${name}`),
        itineraries: await loadOr([], `${city.name} 공개 일정`, () => fetchBody(`${apiUrl}/cities/${name}/itineraries`)),
        months: await loadOr([], `${city.name} 월별 여행 정보`, () => fetchBody(`${apiUrl}/place/month/${name}`)),
    };
}

const titleOnlyCities = () => Object.keys(seo.cityNames)
    .map((name) => ({ name, displayName: seo.cityNames[name], description: '', spots: [], itineraries: [], months: [] }));

// 공개 여행지와 도시별 추천 장소·공개 일정·월별 정보
const loadCities = (apiUrl) => loadOr(titleOnlyCities(), '여행지 자료', async () => {
    const cities = await fetchBody(`${apiUrl}/cities`);
    if (!cities.length) throw new Error('공개된 여행지가 하나도 없음');
    return Promise.all(cities.map((city) => loadCity(apiUrl, city)));
});

// 공개를 켠 에디터 프로필
const loadEditors = (apiUrl) => loadOr([], '에디터 목록', async () => {
    const editors = await fetchBody(`${apiUrl}/editors`);
    return Promise.all(editors.map((editor) => fetchBody(`${apiUrl}/editors/${editor.id}`)));
});

// 매거진 공개 글 최신순 (목록 페이지 링크·테마 모음용. 글 페이지 자체는 서버가 요청마다 만듦)
const loadArticles = (apiUrl) => loadOr([], '매거진 글', async () => {
    const articles = [];
    for (let page = 1, hasMore = true; hasMore && page <= ARTICLE_PAGE_LIMIT; page += 1) {
        const body = await fetchBody(`${apiUrl}/articles?page=${page}`);
        articles.push(...body.items);
        hasMore = body.hasMore;
    }
    return articles;
});

async function loadPublicData(apiUrl) {
    try {
        return { cities: await loadCities(apiUrl), editors: await loadEditors(apiUrl), articles: await loadArticles(apiUrl) };
    } catch (error) {
        throw new Error(`운영 자료를 읽지 못해 배포를 멈춥니다. 잠시 뒤 Actions 에서 다시 실행해 주세요. ${error.message}`);
    }
}

module.exports = { loadPublicData };
