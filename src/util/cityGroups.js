// 여행지 묶음 (국내 · 일본 · 그 밖의 해외)
export const CITY_GROUPS = { DOMESTIC: 'DOMESTIC', JAPAN: 'JAPAN', OVERSEAS: 'OVERSEAS' };

const JAPAN_CODE = 'JP';
const LABELS = { DOMESTIC: '국내', JAPAN: '일본', OVERSEAS: '해외' };

export const cityGroupOf = (city) => {
    if (city.region === CITY_GROUPS.DOMESTIC) return CITY_GROUPS.DOMESTIC;
    return city.countryCode === JAPAN_CODE ? CITY_GROUPS.JAPAN : CITY_GROUPS.OVERSEAS;
};

export const cityGroupLabel = (city) => LABELS[cityGroupOf(city)];

/** 메인 여행지 탭 [{ value, label, count }] (공개된 일본 여행지가 없으면 국내·해외 두 칸) */
export const cityTabs = (cities) => {
    const countOf = (group) => (cities ? cities.filter((city) => cityGroupOf(city) === group).length : null);
    const hasJapan = countOf(CITY_GROUPS.JAPAN) > 0;
    return [
        { value: CITY_GROUPS.DOMESTIC, label: '국내 여행', count: countOf(CITY_GROUPS.DOMESTIC) },
        ...(hasJapan ? [{ value: CITY_GROUPS.JAPAN, label: '일본 여행', count: countOf(CITY_GROUPS.JAPAN) }] : []),
        { value: CITY_GROUPS.OVERSEAS, label: hasJapan ? '다른 해외' : '해외 여행', count: countOf(CITY_GROUPS.OVERSEAS) },
    ];
};
