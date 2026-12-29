import THEMES from './themes.json';

// 테마 모음 페이지 내용은 themes.json 한 곳에서만 고침
//   장소는 이름으로 찾음(운영·로컬 번호가 다름), 일정·글은 번호(id, articleId) 또는 제목(title, articleTitle). 숨김·비공개로 바뀐 것은 화면에서 빠짐
//   제목으로 찾는 일정은 그 여행지의 추천일정 목록(상위 일부)에 있어야 함
//   빌드 때 미리 만드는 HTML(scripts/theme-pages.js)도 같은 설정·규칙을 씀
const SPOT_NAME_COUNT = 6;

export const themePath = (key) => `/themes/${key}`;

export const findTheme = (key) => (Object.prototype.hasOwnProperty.call(THEMES, key) ? { key, ...THEMES[key] } : null);

/** 그달에 소개할 테마 (여행지를 주면 그 여행지가 들어 있는 테마만) */
export const themesOfMonth = (month, cityName) => Object.keys(THEMES).map(findTheme)
    .filter((theme) => theme.months.includes(month) && (!cityName || themeCities(theme).includes(cityName)));

const places = (theme) => theme.sections.flatMap((section) => section.places);

export const themeCities = (theme) => [...new Set(places(theme).map((place) => place.city))];

/** 일정을 제목으로 적어 둔 여행지 (번호를 찾으려고 그 여행지 공개 일정 목록을 불러옴) */
export const titleLookupCities = (theme) => [...new Set(places(theme)
    .filter((place) => place.itineraries.some((item) => !item.id)).map((place) => place.city))];

/** 설정에 적은 일정의 번호. plans: 그 여행지의 공개 일정 목록 (못 찾으면 undefined) */
export const itineraryIdOf = (item, plans = []) => item.id || plans.find((plan) => plan.title === item.title)?.id;

/** plans: { 여행지: 공개 일정 목록 } */
export const themeItineraryIds = (theme, plans = {}) => [...new Set(places(theme)
    .flatMap((place) => place.itineraries.map((item) => itineraryIdOf(item, plans[place.city]))))].filter(Boolean);

export const findPlaceArticle = (place, articles) => articles
    .find((article) => (place.articleTitle ? article.title === place.articleTitle : article.id === place.articleId));

/** 설정에 적은 순서대로, 지금 공개된 장소만 */
export const pickSpots = (names, spots = []) => names.map((name) => spots.find((spot) => spot.spotName === name)).filter(Boolean);

/** 끝난 축제는 빼고(마지막 날은 포함) 시작이 빠른 순. today: 한국 날짜 "YYYY-MM-DD" */
export const visibleFestivals = (festivals, today) => festivals.filter((festival) => festival.endDate >= today)
    .sort((a, b) => a.startDate.localeCompare(b.startDate))
    .map((festival) => ({ ...festival, isOpen: festival.startDate <= today }));

const monthDay = (date) => `${Number(date.slice(5, 7))}월 ${Number(date.slice(8, 10))}일`;

export const festivalPeriod = ({ startDate, endDate }) => `${monthDay(startDate)} ~ ${monthDay(endDate)}`;

/** 월별 가이드로 보낼 달: 지금이 테마의 달이면 이번 달, 아니면 테마의 첫 달 */
export const guideMonthOf = (theme, today) => {
    const month = Number(today.slice(5, 7));
    return theme.months.includes(month) ? month : theme.months[0];
};

/** 공개 일정 상세 → 일정 카드 (공개가 아니면 null). photoSpot: 카드 사진으로 쓸 장소 이름 (없으면 첫 장소) */
export const toItineraryCard = (detail, photoSpot) => {
    if (!detail || detail.visibility !== 'PUBLIC') return null;
    const items = detail.days.flatMap((day) => day.items);
    const photo = items.find((item) => item.spotName === photoSpot && item.imageUrl) || items.find((item) => item.imageUrl);
    return {
        id: detail.id, title: detail.title, cityName: detail.cityName, dayCount: detail.dayCount, travelMode: detail.travelMode,
        authorNickName: detail.authorNickName, copyCount: detail.copyCount, spotCount: items.length,
        spotNames: items.slice(0, SPOT_NAME_COUNT).map((item) => item.spotName), imageUrl: photo?.imageUrl,
    };
};
