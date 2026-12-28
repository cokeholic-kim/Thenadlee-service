import { siteOrigin } from '../config/site';
import { TRAVEL_MODES } from '../route/travelModes';

// 로그인 없이 일정 공유: 서버에 저장하지 않고 주소에 일정을 담음
//   /map/{여행지}?plan=60-120.62.65_71-60.64&mode=TRANSIT&start=10:00_09:30
//   plan: 일차는 "_", 장소는 ".", 머무는 시간을 정했으면 "번호-분" / start: 일차별 출발 시각(정하지 않은 일차는 빈칸)
//   장소 번호·시간만 담고 메모·제목·개인 정보는 담지 않음
//   &from=theme: 테마 모음 페이지에서 고른 장소 (공유받은 일정과 안내 문구만 다름)
const DAY_SEPARATOR = '_';
const SPOT_SEPARATOR = '.';
const STAY_SEPARATOR = '-';
const MAX_DAYS = 30;
const MAX_SPOTS_PER_DAY = 25;
const MAX_STAY_MINUTES = 720;
const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;
const ID_PATTERN = /^\d{1,12}$/;
const THEME_SOURCE = 'theme';

const encodeSpot = (spot, stayMinutes) => (stayMinutes[spot.id] ? `${spot.id}${STAY_SEPARATOR}${stayMinutes[spot.id]}` : String(spot.id));

/** 주소 조건(plan·mode·start) 만들기, 장소가 없으면 null */
export const encodePlan = ({ days, stayMinutes = {}, dayStartTimes = [], travelMode }) => {
    if (!days.some((spots) => spots.length > 0)) return null;
    const params = new URLSearchParams();
    params.set('plan', days.map((spots) => spots.map((spot) => encodeSpot(spot, stayMinutes)).join(SPOT_SEPARATOR)).join(DAY_SEPARATOR));
    if (travelMode) params.set('mode', travelMode);
    if (dayStartTimes.some(Boolean)) params.set('start', days.map((_, index) => dayStartTimes[index] || '').join(DAY_SEPARATOR));
    return params.toString();
};

/** 공유 주소 (사이트 주소 포함) */
export const planUrl = (cityName, state) => {
    const query = encodePlan(state);
    return query ? `${siteOrigin()}/map/${encodeURIComponent(cityName)}?${query}` : null;
};

/** 테마 모음의 "지도에 담기": 그 장소를 1일차에 담은 채 지도를 엶 */
export const themeSpotPath = (cityName, spotId) => `/map/${encodeURIComponent(cityName)}?plan=${spotId}&from=${THEME_SOURCE}`;

const decodeDay = (text) => (text ? text.split(SPOT_SEPARATOR).slice(0, MAX_SPOTS_PER_DAY) : [])
    .map((token) => token.split(STAY_SEPARATOR))
    .filter(([id]) => ID_PATTERN.test(id))
    .map(([id, stay]) => ({ id: Number(id), stay: Number(stay) > 0 && Number(stay) <= MAX_STAY_MINUTES ? Number(stay) : null }));

/** 주소 조건 → { dayIds: [[번호]], stayMinutes: { 번호: 분 }, dayStartTimes, travelMode, fromTheme } 또는 null (형식이 틀리면) */
export const decodePlan = (searchParams) => {
    const text = searchParams.get('plan');
    if (!text) return null;
    const days = text.split(DAY_SEPARATOR).slice(0, MAX_DAYS).map(decodeDay);
    if (!days.some((day) => day.length > 0)) return null;
    const stayMinutes = Object.fromEntries(days.flat().filter((item) => item.stay).map((item) => [item.id, item.stay]));
    const starts = (searchParams.get('start') || '').split(DAY_SEPARATOR);
    const mode = searchParams.get('mode');
    return {
        dayIds: days.map((day) => day.map((item) => item.id)),
        stayMinutes,
        dayStartTimes: days.map((_, index) => (TIME_PATTERN.test(starts[index] || '') ? starts[index] : null)),
        travelMode: TRAVEL_MODES.some((option) => option.value === mode) ? mode : null,
        fromTheme: searchParams.get('from') === THEME_SOURCE,
    };
};
