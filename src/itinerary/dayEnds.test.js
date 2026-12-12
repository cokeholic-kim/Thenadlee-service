import { dayEnds, resizeStays, routePoints, staysFromResponse, staysPayload, tripStay } from './dayEnds';
import { buildTimetable } from './timetable';

const hotel = { name: '신라스테이', lat: 33.5, lon: 126.5, placeProvider: 'KAKAO', placeId: '123' };
const other = { name: '해비치', lat: 33.3, lon: 126.8, placeProvider: 'KAKAO', placeId: '456' };

test('첫날은 첫 장소에서 시작해 숙소로, 중간 날은 숙소 → 숙소, 마지막 날은 숙소에서 시작', () => {
    const stays = [hotel, other];
    expect(dayEnds(stays, 0, 3)).toMatchObject({ start: null, end: { spotName: '신라스테이', isStay: true } });
    expect(dayEnds(stays, 1, 3)).toMatchObject({ start: { spotName: '신라스테이' }, end: { spotName: '해비치' } });
    expect(dayEnds(stays, 2, 3)).toMatchObject({ start: { spotName: '해비치' }, end: null });
});

test('숙소가 없으면 시작·끝 없음, 당일치기도 없음', () => {
    expect(dayEnds([], 1, 3)).toEqual({ start: null, end: null });
    expect(dayEnds([hotel], 0, 1)).toEqual({ start: null, end: null });
});

test('경로 지점은 시작 숙소 + 장소 + 끝 숙소', () => {
    const spots = [{ id: 1 }, { id: 2 }];
    const points = routePoints(spots, dayEnds([hotel, hotel], 1, 3));
    expect(points.map((p) => p.id)).toEqual(['stay-start', 1, 2, 'stay-end']);
});

test('숙소 1곳이면 기간이 늘어도 같은 숙소, 날마다 다르면 남는 밤만', () => {
    expect(tripStay([hotel, hotel], 2)).toBe(hotel);
    expect(tripStay([hotel, other], 2)).toBeNull();
    expect(resizeStays([hotel, hotel], 4)).toEqual([hotel, hotel, hotel, hotel]);
    expect(resizeStays([hotel, other, hotel], 1)).toEqual([hotel]);
    expect(resizeStays([hotel, other], 3)).toEqual([hotel, other, null]);
});

test('서버 응답 ↔ 저장 요청 (정한 밤만 보냄)', () => {
    const stays = staysFromResponse([{ dayNo: 2, name: '해비치', lat: 33.3, lng: 126.8, placeProvider: 'KAKAO', placeId: '456' }], 3);
    expect(stays).toEqual([null, other]);
    expect(staysPayload(stays, 3)).toEqual([{ dayNo: 2, name: '해비치', lat: 33.3, lng: 126.8, placeProvider: 'KAKAO', placeId: '456' }]);
    expect(staysPayload([hotel, hotel, hotel], 2)).toHaveLength(1);
});

test('시간표: 숙소에서 출발한 이동 시간이 첫 장소 도착에 더해지고, 끝 숙소 도착 시각', () => {
    const spots = [{ id: 1, lat: 33.5, lon: 126.5 }];
    const ends = dayEnds([hotel, hotel], 1, 3);
    const legs = [{ durationMillis: 20 * 60000, mode: 'DRIVING' }, { durationMillis: 30 * 60000, mode: 'DRIVING' }];
    const result = buildTimetable(spots, { startTime: '09:00', stayOf: () => 60, legs, travelMode: 'DRIVING', startPoint: ends.start, endPoint: ends.end });
    expect(result.rows[0].arrive.text).toBe('09:20');
    expect(result.endTravel.minutes).toBe(30);
    expect(result.end.text).toBe('10:50');
});

test('시간표: 숙소가 없으면 지금과 같음', () => {
    const spots = [{ id: 1, lat: 33.5, lon: 126.5 }, { id: 2, lat: 33.5, lon: 126.6 }];
    const result = buildTimetable(spots, { startTime: '10:00', stayOf: () => 60, legs: [{ durationMillis: 10 * 60000 }], travelMode: 'DRIVING' });
    expect(result.rows[1].arrive.text).toBe('11:10');
    expect(result.end.text).toBe('12:10');
    expect(result.endTravel).toBeNull();
});
