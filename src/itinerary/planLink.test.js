import { decodePlan, encodePlan, themeSpotPath } from './planLink';

const spot = (id) => ({ id });

test('일정 → 주소 조건 → 다시 일정 (머무는 시간·출발 시각·이동수단 유지)', () => {
    const query = encodePlan({ days: [[spot(60), spot(62)], [], [spot(71)]], stayMinutes: { 60: 120 }, dayStartTimes: ['09:30', null, '11:00'], travelMode: 'DRIVING' });
    expect(query).toBe('plan=60-120.62__71&mode=DRIVING&start=09%3A30__11%3A00');
    expect(decodePlan(new URLSearchParams(query))).toEqual({
        dayIds: [[60, 62], [], [71]], stayMinutes: { 60: 120 }, dayStartTimes: ['09:30', null, '11:00'], travelMode: 'DRIVING', fromTheme: false,
    });
});

test('테마 모음의 지도에 담기: 그 장소 하나만 1일차에', () => {
    const path = themeSpotPath('Busan', 88);
    expect(path).toBe('/map/Busan?plan=88&from=theme');
    expect(decodePlan(new URLSearchParams(path.split('?')[1]))).toMatchObject({ dayIds: [[88]], fromTheme: true });
});

test('장소가 없으면 공유 주소 없음, 이상한 값은 버림', () => {
    expect(encodePlan({ days: [[]] })).toBeNull();
    const plan = decodePlan(new URLSearchParams('plan=60-9999.abc.62&mode=FLY&start=25:00'));
    expect(plan).toEqual({ dayIds: [[60, 62]], stayMinutes: {}, dayStartTimes: [null], travelMode: null, fromTheme: false });
    expect(decodePlan(new URLSearchParams('plan=abc'))).toBeNull();
});
