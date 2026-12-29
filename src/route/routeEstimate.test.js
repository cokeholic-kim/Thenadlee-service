import { estimateTravelMinutes } from './estimateTravel';
import { hasTransitRoutes, transitLinkOf } from './transitSupport';
import { defaultTravelMode } from './travelModes';
import itinerary, { resetItinerary } from '../modules/itinerary';
import { summarizeLegs, totalDurationText } from './formatRoute';
import { legsToLines } from './legsToLines';
import { computeLeg } from './routeService';
import { buildTimetable } from '../itinerary/timetable';
import { nextMorning } from '../itinerary/tripDates';

const asakusa = { lat: 35.7148, lng: 139.7967 };
const shibuya = { lat: 35.6595, lng: 139.7005 };
const nearAsakusa = { lat: 35.7118, lng: 139.7967 };
const MINUTE = 60 * 1000;

// Google 길찾기 흉내: 요청한 이동수단을 기록하고 modes 에 있는 수단만 경로를 돌려줌
const mockGoogle = (modes) => {
    const requested = [];
    const computeRoutes = async ({ origin, destination, travelMode }) => {
        requested.push(travelMode);
        return { routes: modes.includes(travelMode) ? [{ distanceMeters: 400, durationMillis: 6 * MINUTE, path: [origin, destination] }] : [] };
    };
    window.google = { maps: { importLibrary: async () => ({ Route: { computeRoutes: (request) => window.fakeRoutes(request) } }) } };
    window.fakeRoutes = computeRoutes;
    return requested;
};

test('일본 대중교통은 Google 에 묻지 않고 어림 시간과 Google 지도 링크', async () => {
    const requested = mockGoogle(['TRANSIT', 'WALKING', 'DRIVING']);
    const leg = await computeLeg(asakusa, shibuya, 'TRANSIT', null, 'google', 'JP');
    expect(requested).toEqual([]);
    expect(leg).toMatchObject({ mode: 'TRANSIT', straight: true, estimated: true, fallback: false });
    expect(leg.durationMillis / MINUTE).toBeGreaterThan(30);
    expect(leg.durationMillis / MINUTE).toBeLessThan(45);
    expect(leg.transitLink.mapName).toBe('Google 지도');
    expect(leg.transitLink.url).toContain('travelmode=transit');
});

test('일본이어도 가까운 구간은 도보 경로, 도보 경로가 없으면 어림', async () => {
    const requested = mockGoogle(['WALKING']);
    expect(await computeLeg(asakusa, nearAsakusa, 'TRANSIT', null, 'google', 'JP')).toMatchObject({ mode: 'WALKING', straight: false, fallback: false });
    expect(requested).toEqual(['WALKING']);
    mockGoogle([]);
    expect(await computeLeg(shibuya, { lat: 35.6620, lng: 139.7005 }, 'TRANSIT', null, 'google', 'JP')).toMatchObject({ estimated: true });
});

test('일본에서 자동차 경로가 없어도 대중교통은 묻지 않음, 다른 나라는 그대로 대중교통부터', async () => {
    const japan = mockGoogle(['WALKING']);
    expect((await computeLeg(asakusa, { lat: 35.70, lng: 139.77 }, 'DRIVING', null, 'google', 'JP')).mode).toBe('WALKING');
    expect(japan).toEqual(['DRIVING', 'WALKING']);
    const singapore = mockGoogle(['TRANSIT']);
    expect(await computeLeg({ lat: 1.28, lng: 103.85 }, { lat: 1.30, lng: 103.83 }, 'TRANSIT', null, 'google', 'SG')).toMatchObject({ mode: 'TRANSIT', straight: false });
    expect(singapore).toEqual(['TRANSIT']);
});

test('어림 시간: 가까우면 걷는 시간보다 길지 않고, 먼 구간은 시내보다 빠르게', () => {
    expect(estimateTravelMinutes(300, 'TRANSIT')).toBe(estimateTravelMinutes(300, 'WALKING'));
    expect(estimateTravelMinutes(41000, 'TRANSIT')).toBeLessThan(85);
    expect(estimateTravelMinutes(41000, 'TRANSIT')).toBeGreaterThan(60);
    expect(estimateTravelMinutes(35000, 'DRIVING')).toBe(60);
    expect(estimateTravelMinutes(0, 'TRANSIT')).toBe(1);
});

test('합계는 "약", 지도 선은 대중교통 색 점선, 시간표에도 어림과 링크', async () => {
    const leg = await computeLeg(asakusa, shibuya, 'TRANSIT', null, 'google', 'JP');
    const summary = summarizeLegs([leg]);
    expect(summary).toMatchObject({ hasEstimated: true, hasStraight: false, hasFallback: false });
    expect(totalDurationText(summary)).toMatch(/^약 /);
    expect(totalDurationText(summarizeLegs([]))).toBe('-');
    expect(legsToLines([leg])[0]).toMatchObject({ dashed: true, color: '#2f80ed' });
    const spots = [{ id: 1, lat: asakusa.lat, lon: asakusa.lng }, { id: 2, lat: shibuya.lat, lon: shibuya.lng }];
    const { travel } = buildTimetable(spots, { startTime: '09:00', stayOf: () => 60, legs: [leg], travelMode: 'TRANSIT' }).rows[1];
    expect(travel).toMatchObject({ estimated: true, mode: 'TRANSIT', transitLink: leg.transitLink });
});

test('나라 판단과 링크 주소', () => {
    expect(hasTransitRoutes('JP')).toBe(false);
    expect(hasTransitRoutes('CN')).toBe(false);
    expect(hasTransitRoutes('TW')).toBe(true);
    expect(hasTransitRoutes('SG')).toBe(true);
    expect(hasTransitRoutes(undefined)).toBe(true);
    expect(transitLinkOf('JP', asakusa, shibuya).url).toBe('https://www.google.com/maps/dir/?api=1&origin=35.7148%2C139.7967&destination=35.6595%2C139.7005&travelmode=transit');
});

test('중국 대중교통은 묻지 않고 어림 시간과 고덕지도 링크(경도 먼저), 가까우면 도보', async () => {
    const bund = { lat: 31.2384, lng: 121.4906 };
    const yuGarden = { lat: 31.2272, lng: 121.4921 };
    const requested = mockGoogle(['TRANSIT', 'WALKING']);
    const leg = await computeLeg(bund, yuGarden, 'TRANSIT', null, 'google', 'CN');
    expect(requested).toEqual([]);
    expect(leg).toMatchObject({ mode: 'TRANSIT', estimated: true });
    expect(leg.transitLink).toEqual({ mapName: '고덕지도', url: 'https://uri.amap.com/navigation?from=121.4906%2C31.2384&to=121.4921%2C31.2272&mode=bus&src=thenadlee' });
    expect(await computeLeg(bund, { lat: 31.2380, lng: 121.4850 }, 'TRANSIT', null, 'google', 'CN')).toMatchObject({ mode: 'WALKING', straight: false });
});

test('새 일정의 이동수단: 베트남은 자동차, 그 밖에는 대중교통', () => {
    expect(defaultTravelMode('VN')).toBe('DRIVING');
    expect(defaultTravelMode('TW')).toBe('TRANSIT');
    expect(defaultTravelMode(undefined)).toBe('TRANSIT');
    expect(itinerary(undefined, resetItinerary(defaultTravelMode('VN')))).toMatchObject({ id: null, travelMode: 'DRIVING' });
    expect(itinerary(undefined, resetItinerary()).travelMode).toBe('TRANSIT');
});

test('여행 날짜가 없으면 대중교통은 다가오는 오전 9시 출발로 물어봄 (밤에 봐도 첫차 대기 시간이 붙지 않게)', async () => {
    expect(nextMorning(new Date(2026, 11, 29, 23, 10))).toEqual(new Date(2026, 11, 30, 9, 0, 0, 0));
    expect(nextMorning(new Date(2026, 11, 29, 6, 0))).toEqual(new Date(2026, 11, 29, 9, 0, 0, 0));
    mockGoogle(['TRANSIT']);
    const departures = [];
    const answer = window.fakeRoutes;
    window.fakeRoutes = (request) => { departures.push(request.departureTime); return answer(request); };
    await computeLeg({ lat: 25.21, lng: 121.69 }, { lat: 25.04, lng: 121.78 }, 'TRANSIT', null, 'google', 'TW');
    expect(departures).toEqual([nextMorning()]);
});
