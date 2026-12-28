import seo from '../seo/seo.json';

// 월별 가이드를 달마다 다르게 보이게 하는 규칙 (빌드 때 미리 만드는 scripts/prerender-pages.js 에도 같은 규칙)
//   1) 계절에 맞는 장소 종류를 먼저, 장마철엔 "비 와도 좋은 곳"(rainy 태그)을 맨 앞에
//   2) 지난달과 낮 기온을 비교한 문장 (월별 정보 첫 줄의 "낮 N도"에서 읽음)
const RAINY_TAG = 'rainy';
const DAY_TEMPERATURE = /낮\s*(-?\d+)\s*도/;
// 이 정도 차이는 "비슷해요"
const SIMILAR_DEGREES = 1;

// 스키장·온천처럼 그 계절에 가는 이유가 뚜렷한 여행지는 seo.json 의 cityCategories 순서를 씀
const seasonCategories = (month, cityName) => {
    const season = seo.guideSeasons.find((item) => item.months.includes(month));
    return season?.cityCategories?.[cityName] || season?.categories || [];
};

const spotRank = (spot, month, categories) => {
    if (seo.guideRainyMonths.includes(month) && (spot.tags || []).some((tag) => tag.key === RAINY_TAG)) return -1;
    const index = categories.indexOf(spot.category);
    return index === -1 ? categories.length : index;
};

// 같은 순위 안에서는 달마다 다른 장소부터 (이달의 추천이 돌아가며 바뀜)
const ROTATE_STEP = 3;
const rotatedIndex = (index, month, total) => (index - ((month * ROTATE_STEP) % total) + total) % total;

/** 그달에 먼저 보여 줄 장소 순서 (같은 순위면 사진 있는 장소 먼저, 그다음 달마다 돌아가는 순서) */
export const seasonalSpots = (spots, month, count, cityName) => {
    const categories = seasonCategories(month, cityName);
    return spots
        .map((spot, index) => ({ spot, order: rotatedIndex(index, month, spots.length), rank: spotRank(spot, month, categories) }))
        .sort((a, b) => a.rank - b.rank || Number(Boolean(b.spot.imageUrl)) - Number(Boolean(a.spot.imageUrl)) || a.order - b.order)
        .slice(0, count)
        .map((item) => item.spot);
};

const dayTemperature = (description) => {
    const match = String(description || '').match(DAY_TEMPERATURE);
    return match ? Number(match[1]) : null;
};

/** "지난달(3월)보다 낮 기온이 5도 높아요" (두 달 모두 기온이 적혀 있을 때만, 아니면 '') */
export const temperatureChange = (months, month) => {
    const previous = month === 1 ? 12 : month - 1;
    const now = dayTemperature(months.find((info) => info.month === month)?.description);
    const before = dayTemperature(months.find((info) => info.month === previous)?.description);
    if (now === null || before === null) return '';
    const diff = now - before;
    if (Math.abs(diff) <= SIMILAR_DEGREES) return `지난달(${previous}월)과 낮 기온이 비슷해요.`;
    return `지난달(${previous}월)보다 낮 기온이 ${Math.abs(diff)}도 ${diff > 0 ? '높아요' : '낮아요'}.`;
};
