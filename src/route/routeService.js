import axios from 'axios';
import { API_URL } from '../config/apiurl';
import { MAP_PROVIDERS } from '../map/mapProvider';
import { FALLBACK_ORDER } from './travelModes';
import { straightDistance } from './geoDistance';
import { estimateTravelMinutes } from './estimateTravel';
import { hasTransitRoutes, transitLinkOf } from './transitSupport';
import { nextMorning } from '../itinerary/tripDates';

const GOOGLE_ROUTE_FIELDS = ['distanceMeters', 'durationMillis', 'path'];
const TRANSIT_MODE = 'TRANSIT';
const WALKING_MODE = 'WALKING';
const SECOND_MILLIS = 1000;
const MINUTE_MILLIS = 60 * SECOND_MILLIS;
// 대중교통 경로가 없는 나라에서도 이 거리 안은 걸어가는 구간으로 보고 도보 경로를 표시
const WALKABLE_METERS = 1000;
// 서버가 비로그인 길찾기 몫을 다 썼다고 알려 준 경우 (로그인하면 계속 사용 가능)
const LOGIN_REQUIRED_REASON = 'LOGIN_REQUIRED';
const LOGIN_REQUIRED = Symbol('login-required');

// 같은 구간·수단은 다시 요청하지 않도록 세션 동안 결과를 보관 (Google 은 요청당 과금, 카카오는 서버에서도 캐시)
const routeCache = new Map();
let googleRouteClassPromise = null;

const readCoordinate = (value) => (typeof value === 'function' ? value() : value);
const toLatLng = (point) => ({ lat: readCoordinate(point.lat), lng: readCoordinate(point.lng) });

// 출발 시각은 Google 대중교통에만 적용 (자동차에 넣으면 교통량 반영 상위 요금으로 과금, 카카오는 출발 시각 미지원)
// 날짜를 모르면 다가오는 오전 9시 (지금 시각으로 물으면 밤에 볼 때 첫차까지 기다리는 시간이 이동 시간에 더해짐)
const departureFor = (mode, departureTime, provider) =>
    (mode === TRANSIT_MODE && provider === MAP_PROVIDERS.GOOGLE ? departureTime || nextMorning() : null);

const cacheKey = (origin, destination, mode, departureTime, provider) =>
    `${provider}:${origin.lat},${origin.lng}>${destination.lat},${destination.lng}@${mode}#${departureTime?.getTime() ?? 'now'}`;

const fetchGoogleRoute = async (origin, destination, mode, departureTime) => {
    googleRouteClassPromise ??= window.google.maps.importLibrary('routes').then((library) => library.Route);
    const Route = await googleRouteClassPromise;
    const request = { origin, destination, travelMode: mode, fields: GOOGLE_ROUTE_FIELDS };
    if (departureTime) request.departureTime = departureTime;
    const route = (await Route.computeRoutes(request)).routes?.[0];
    if (!route) return null;
    return { mode, distanceMeters: route.distanceMeters, durationMillis: route.durationMillis, path: route.path.map(toLatLng) };
};

// 국내: 백엔드가 카카오 길찾기를 대신 호출 (REST 키 보호·캐시·일일 상한)
// available=false(상한 도달 등)는 "경로 없음"과 달리 다시 시도할 수 있게 오류로 처리
const fetchKakaoRoute = async (origin, destination, mode) => {
    const params = { mode, from: `${origin.lat},${origin.lng}`, to: `${destination.lat},${destination.lng}` };
    const body = (await axios.get(`${API_URL}/routes`, { params })).data.body;
    if (!body.available) {
        throw Object.assign(new Error('국내 길찾기를 지금은 사용할 수 없습니다.'), { needsLogin: body.limitReason === LOGIN_REQUIRED_REASON });
    }
    if (!body.found) return null;
    return {
        mode,
        distanceMeters: body.distanceMeters,
        durationMillis: body.durationSeconds * SECOND_MILLIS,
        path: body.path.map(([lat, lng]) => ({ lat, lng })),
    };
};

// 경로 없음(null)은 캐시에 남기고, 네트워크·권한·상한 오류는 다음에 다시 시도할 수 있게 캐시에서 제거
const requestRoute = (origin, destination, mode, departureTime, provider) => {
    const departure = departureFor(mode, departureTime, provider);
    const key = cacheKey(origin, destination, mode, departure, provider);
    if (!routeCache.has(key)) {
        const fetcher = provider === MAP_PROVIDERS.KAKAO ? fetchKakaoRoute : fetchGoogleRoute;
        const pending = fetcher(origin, destination, mode, departure).catch((error) => {
            console.warn('경로 요청 실패', mode, error?.message);
            routeCache.delete(key);
            return error?.needsLogin ? LOGIN_REQUIRED : null;
        });
        routeCache.set(key, pending);
    }
    return routeCache.get(key);
};

const straightLeg = (origin, destination, needsLogin) => ({
    mode: null,
    straight: true,
    fallback: true,
    needsLogin,
    distanceMeters: straightDistance(origin, destination),
    durationMillis: null,
    path: [origin, destination],
});

// 대중교통 경로를 받을 수 없는 나라: 직선 + 어림 시간, 실제 노선은 그 나라에서 쓰는 지도 링크로
const estimatedTransitLeg = (origin, destination, countryCode) => {
    const distanceMeters = straightDistance(origin, destination);
    return {
        mode: TRANSIT_MODE,
        straight: true,
        estimated: true,
        fallback: false,
        distanceMeters,
        durationMillis: estimateTravelMinutes(distanceMeters, TRANSIT_MODE) * MINUTE_MILLIS,
        path: [origin, destination],
        transitLink: transitLinkOf(countryCode, origin, destination),
    };
};

const transitLegWithoutRoutes = async (origin, destination, provider, countryCode) => {
    const walkable = straightDistance(origin, destination) <= WALKABLE_METERS;
    const walk = walkable ? await requestRoute(origin, destination, WALKING_MODE, null, provider) : null;
    return walk && walk !== LOGIN_REQUIRED ? { ...walk, straight: false, fallback: false } : estimatedTransitLeg(origin, destination, countryCode);
};

// 선택한 수단 → 나머지 수단 순서 (대중교통 경로가 없는 나라에는 대중교통을 묻지 않음)
const candidateModes = (preferredMode, transitAvailable) => [preferredMode, ...FALLBACK_ORDER.filter((mode) => mode !== preferredMode)]
    .filter((mode) => transitAvailable || mode !== TRANSIT_MODE);

/**
 * 한 구간의 경로. 선택한 수단 → 나머지 수단 순으로 시도하고, 모두 없으면 직선
 * provider: 'google'(해외) | 'kakao'(국내), countryCode: 여행지 나라 (일본·중국은 대중교통을 어림으로)
 */
export const computeLeg = async (origin, destination, preferredMode, departureTime = null, provider = MAP_PROVIDERS.GOOGLE, countryCode = null) => {
    const transitAvailable = hasTransitRoutes(countryCode);
    if (preferredMode === TRANSIT_MODE && !transitAvailable) return transitLegWithoutRoutes(origin, destination, provider, countryCode);
    const candidates = candidateModes(preferredMode, transitAvailable);
    let needsLogin = false;
    for (const mode of candidates) {
        const route = await requestRoute(origin, destination, mode, departureTime, provider);
        if (route === LOGIN_REQUIRED) needsLogin = true;
        else if (route) return { ...route, straight: false, fallback: mode !== preferredMode };
    }
    return straightLeg(origin, destination, needsLogin);
};
