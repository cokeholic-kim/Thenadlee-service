import { canOptimize, optimizeSpotOrder } from './routeOrder';
import { redistributeDays } from './redistribute';
import { dayEnds } from './dayEnds';

const spot = (id, lat, lon) => ({ id, lat, lon });
const stay = (name, lat, lon) => ({ name, lat, lon, placeProvider: null, placeId: null });
const ids = (spots) => spots.map((s) => s.id);

// 같은 위도에 서쪽 숙소, 동쪽으로 가까운 B · 중간 C · 먼 A
const hotel = stay('서쪽 호텔', 33.50, 126.50);
const far = spot('A', 33.50, 126.90);
const near = spot('B', 33.50, 126.55);
const middle = spot('C', 33.50, 126.70);

test('숙소에서 나와 숙소로 돌아오는 날은 첫 장소도 바꿈 (가운데 장소가 가운데로)', () => {
    const ends = dayEnds([hotel, hotel], 1, 3);
    const result = optimizeSpotOrder([far, near, middle], ends);
    expect(result.changed).toBe(true);
    expect(ids(result.spots)[1]).toBe('C');
    expect(result.afterMeters).toBeLessThan(result.beforeMeters);
});

test('첫날은 첫 장소 고정, 끝 숙소 쪽으로 돌아오는 순서', () => {
    const ends = dayEnds([hotel], 0, 2);
    expect(ends.start).toBeNull();
    expect(ids(optimizeSpotOrder([far, near, middle], ends).spots)).toEqual(['A', 'C', 'B']);
});

test('숙소가 없으면 지금처럼 (3곳부터), 시작 숙소가 있으면 2곳부터 정리 가능', () => {
    expect(canOptimize([far, near], {})).toBe(false);
    expect(canOptimize([far, near], dayEnds([hotel], 1, 2))).toBe(true);
    expect(optimizeSpotOrder([far, near], {}).changed).toBe(false);
});

test('밤마다 숙소가 다르면 그날 앞뒤 숙소 근처로 나눔', () => {
    const w1 = spot(1, 33.40, 126.20); const w2 = spot(2, 33.41, 126.22);
    const m1 = spot(3, 33.40, 126.55); const m2 = spot(4, 33.42, 126.57);
    const e1 = spot(5, 33.45, 126.90); const e2 = spot(6, 33.46, 126.93);
    const stays = [stay('서쪽', 33.40, 126.21), stay('동쪽', 33.45, 126.91)];
    const result = redistributeDays([[e1, m1], [w1, e2], [m2, w2]], stays);
    expect(result.changed).toBe(true);
    expect(result.days.map((day) => ids(day).sort())).toEqual([[1, 2], [3, 4], [5, 6]]);
});

test('숙소 1곳이면 묶음은 그대로, 장소 수 유지', () => {
    const w = [spot(1, 33.40, 126.20), spot(2, 33.42, 126.22), spot(3, 33.41, 126.25)];
    const e = [spot(4, 33.45, 126.90), spot(5, 33.47, 126.93), spot(6, 33.46, 126.95)];
    const result = redistributeDays([[w[0], e[0], w[1]], [e[1], w[2], e[2]]], [hotel]);
    expect(result.days.map((day) => ids(day).sort())).toEqual(expect.arrayContaining([[1, 2, 3], [4, 5, 6]]));
    expect(result.days.flat()).toHaveLength(6);
});
