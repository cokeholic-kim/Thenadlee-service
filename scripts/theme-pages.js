/**
 * 테마 모음(/themes/winter·japan)의 검색엔진용 HTML — prerender-pages.js 가 부름
 *   내용은 화면과 같은 설정(src/theme/themes.json). 장소는 이름, 일정·글은 번호나 제목으로 찾고 지금 공개된 것만 넣음 (화면의 src/theme/themeContent.js 와 같은 규칙)
 *   설정한 장소·일정을 찾지 못하면 빌드 기록에 남김 (이름을 바꿨거나 숨긴 경우 themes.json 도 고쳐야 함)
 */
const seo = require('../src/seo/seo.json');
const themes = require('../src/theme/themes.json');
const structured = require('./structured-data');
const { escapeHtml, summary } = require('./html-text');

const SPOT_SUMMARY_LENGTH = 160;
const KOREA_TIME_ZONE = 'Asia/Seoul';

const themeList = Object.entries(themes).map(([key, theme]) => ({ key, path: `/themes/${key}`, ...theme }));

const koreaDate = () => new Intl.DateTimeFormat('sv-SE', { timeZone: KOREA_TIME_ZONE }).format(new Date());
const label = (cityName) => seo.cityNames[cityName] || cityName;
const linkItem = (path, text, note = '') => `<li><a href="${path}">${escapeHtml(text)}</a>${note ? ` ${escapeHtml(note)}` : ''}</li>`;

// 설정에 적은 순서대로 찾고, 없는 것은 빌드 기록에 남김
function pick(wanted, list, matches, what) {
    return wanted.map((value) => {
        const found = list.find((item) => matches(item, value));
        if (!found) console.warn(`[prerender] themes.json 의 ${what} "${value}" 을(를) 공개 목록에서 찾지 못했습니다.`);
        return found;
    }).filter(Boolean);
}

// 번호로 적었으면 번호, 글자로 적었으면 제목이 같은 것
const isSame = (item, value) => (typeof value === 'number' ? item.id === value : item.title === value);

function placeHtml(place, city, articles) {
    const spots = pick(place.spots, city?.spots || [], (spot, name) => spot.spotName === name, `${label(place.city)} 장소`);
    const plans = pick(place.itineraries.map((item) => item.id || item.title), city?.itineraries || [], isSame, `${label(place.city)} 일정`);
    const [article] = pick([place.articleTitle || place.articleId], articles, isSame, `${label(place.city)} 글`);
    const spotItems = spots.map((spot) => `<li><strong>${escapeHtml(spot.spotName)}</strong> ${escapeHtml(summary(spot.description, SPOT_SUMMARY_LENGTH))}</li>`).join('');
    const links = plans.map((plan) => linkItem(`/itinerary/${plan.id}`, plan.title, `${plan.dayCount}일 일정`)).join('')
        + (article ? linkItem(`/articles/${article.id}`, article.title) : '')
        + linkItem(`/map/${encodeURIComponent(place.city)}`, seo.cityTitle.replaceAll('{city}', label(place.city)));
    return `<h3>${escapeHtml(`${label(place.city)} - ${place.headline}`)}</h3><p>${escapeHtml(place.text)}</p><ul>${spotItems}</ul><ul>${links}</ul>`;
}

const monthDay = (date) => `${Number(date.slice(5, 7))}월 ${Number(date.slice(8, 10))}일`;

// 빌드하는 날 이미 끝난 축제는 뺌
function festivalHtml(theme) {
    const items = theme.festivals.filter((festival) => festival.endDate >= koreaDate())
        .map((item) => `<li><strong>${escapeHtml(item.name)}</strong> ${monthDay(item.startDate)} ~ ${monthDay(item.endDate)}, ${escapeHtml(`${label(item.city)} ${item.place}`)}</li>`).join('');
    return items ? `<h2>지금 갈 만한 축제</h2><ul>${items}</ul><p>${escapeHtml(theme.festivalNote)}</p>` : '';
}

function themeJsonLd(siteUrl, theme, url) {
    const places = theme.sections.flatMap((section) => section.places);
    const cities = [...new Set(places.map((place) => place.city))];
    const items = cities.map((city) => ({ name: seo.cityTitle.replaceAll('{city}', label(city)), url: `${siteUrl}/map/${encodeURIComponent(city)}` }));
    return [...structured.linkList(theme.title, url, items), structured.breadcrumb(siteUrl, [{ name: theme.heading, url }])];
}

function themePage(siteUrl, theme, cities, articles) {
    const url = `${siteUrl}${theme.path}`;
    const sections = theme.sections.map((section) => `<h2>${escapeHtml(section.title)}</h2><p>${escapeHtml(section.intro)}</p>`
        + section.places.map((place) => placeHtml(place, cities.find((city) => city.name === place.city), articles)).join('')).join('');
    return {
        file: `themes/${theme.key}.html`, url, title: `${theme.title} | ${seo.siteName}`, description: theme.description, image: theme.image,
        jsonLd: themeJsonLd(siteUrl, theme, url),
        body: `<main class="prerender"><h1>${escapeHtml(theme.heading)}</h1><p>${escapeHtml(theme.intro)}</p>${sections}${festivalHtml(theme)}</main>`,
    };
}

const themePages = (siteUrl, cities, articles) => themeList.map((theme) => themePage(siteUrl, theme, cities, articles));

// 다른 페이지에 붙이는 링크: 첫 화면은 모두, 월별 가이드는 그 여행지·그달에 맞는 테마만
const themeLinkItems = (filter = () => true) => themeList.filter(filter).map((theme) => linkItem(theme.path, theme.title)).join('');
const guideThemeLinks = (cityName, month) => themeLinkItems((theme) => theme.months.includes(month)
    && theme.sections.some((section) => section.places.some((place) => place.city === cityName)));

module.exports = { themePages, themeLinkItems, guideThemeLinks };
