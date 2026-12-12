/**
 * prerender-pages.js 가 페이지마다 넣는 구조화 데이터(schema.org JSON-LD) 묶음
 *   탐색 경로(BreadcrumbList): 홈부터 지금 페이지까지 → 검색 결과에 주소 대신 "더 나들이 › 제주 여행 일정 만들기 › …" 로 표시
 *   장소 목록(ItemList)·발행처(Organization)는 페이지 주제를 검색엔진이 알아보도록
 *   서버가 만드는 공개 일정·매거진 글 페이지는 back SeoSite::breadcrumb 이 같은 모양으로 만듦
 */
const seo = require('../src/seo/seo.json');

const CONTEXT = 'https://schema.org';
const LOGO_PATH = '/app-icons/icon-512.png';

// crumbs: [{ name, url }] (홈은 자동으로 맨 앞에)
function breadcrumb(siteUrl, crumbs) {
    const items = [{ name: seo.siteName, url: `${siteUrl}/` }, ...crumbs];
    return {
        '@context': CONTEXT, '@type': 'BreadcrumbList',
        itemListElement: items.map((crumb, index) => ({ '@type': 'ListItem', position: index + 1, name: crumb.name, item: crumb.url })),
    };
}

function organization(siteUrl) {
    return { '@type': 'Organization', name: seo.siteName, url: `${siteUrl}/`, logo: `${siteUrl}${LOGO_PATH}` };
}

const geo = (spot) => (spot.lat && spot.lon ? { geo: { '@type': 'GeoCoordinates', latitude: spot.lat, longitude: spot.lon } } : {});

// 추천 장소 목록 (종류·태그별 추천 페이지)
function attractionList(name, url, spots, describe, image) {
    return {
        '@context': CONTEXT, '@type': 'ItemList', name, url, numberOfItems: spots.length,
        itemListElement: spots.map((spot, index) => ({
            '@type': 'ListItem', position: index + 1,
            item: {
                '@type': 'TouristAttraction', name: spot.spotName, ...(spot.description ? { description: describe(spot.description) } : {}),
                ...(spot.imageUrl ? { image: image(spot.imageUrl) } : {}), ...geo(spot),
            },
        })),
    };
}

// 링크 목록 페이지 (매거진·에디터 목록): items [{ name, url }], 목록이 비면 넣지 않음(빈 배열)
function linkList(name, url, items) {
    if (!items.length) return [];
    return [{
        '@context': CONTEXT, '@type': 'CollectionPage', name, url,
        mainEntity: { '@type': 'ItemList', itemListElement: items.map((item, index) => ({ '@type': 'ListItem', position: index + 1, name: item.name, url: item.url })) },
    }];
}

module.exports = { CONTEXT, breadcrumb, organization, attractionList, linkList, geo };
