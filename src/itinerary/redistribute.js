import { straightDistance } from '../route/geoDistance';
import { optimizeSpotOrder } from './routeOrder';
import { dayEnds, hasAnyStay, nightCount, routePoints, tripStay } from './dayEnds';

// 일차 사이 장소 재배분: 담은 장소 전체를 가까운 것끼리 일차 수만큼 묶고(일차별 장소 수는 고르게), 일차 안은 가까운 순서로
//   직선거리 기준이라 길찾기 API 를 부르지 않음. 묶음은 지도 중심 둘레를 도는 방향 순서로 1일차부터 배치
//   숙소가 있으면 일차 안 순서는 그날 숙소에서 출발·숙소로 돌아오는 기준, 밤마다 숙소가 다르면 그날 앞뒤 숙소 근처로 모음
const MAX_ROUNDS = 12;
// 일차 안 이동 거리 합이 이만큼 줄지 않으면 바꾸지 않음
const MIN_SAVING_RATIO = 0.05;

const toPoint = (spot) => ({ lat: Number(spot.lat), lng: Number(spot.lon) });
const hasCoordinate = (spot) => Number.isFinite(Number(spot.lat)) && Number.isFinite(Number(spot.lon)) && spot.lat !== null && spot.lon !== null;

const centroid = (points) => ({
    lat: points.reduce((sum, p) => sum + p.lat, 0) / points.length,
    lng: points.reduce((sum, p) => sum + p.lng, 0) / points.length,
});

// 서로 멀리 떨어진 점부터 중심으로 고름 (첫 중심은 전체 중심에서 가장 먼 점)
const initialCenters = (points, count) => {
    const center = centroid(points);
    const far = (from) => points.reduce((best, p) => (from(p) > from(best) ? p : best), points[0]);
    const centers = [far((p) => straightDistance(p, center))];
    while (centers.length < count) centers.push(far((p) => Math.min(...centers.map((c) => straightDistance(p, c)))));
    return centers;
};

// 가까운 (장소, 중심) 짝부터 정원(ceil(N/k))이 찰 때까지 배정
const assign = (points, centers) => {
    const capacity = Math.ceil(points.length / centers.length);
    const pairs = points.flatMap((p, i) => centers.map((c, j) => ({ i, j, d: straightDistance(p, c) }))).sort((a, b) => a.d - b.d);
    const groupOf = new Array(points.length).fill(-1);
    const sizes = new Array(centers.length).fill(0);
    pairs.forEach(({ i, j }) => {
        if (groupOf[i] !== -1 || sizes[j] >= capacity) return;
        groupOf[i] = j;
        sizes[j] += 1;
    });
    return groupOf;
};

const membersOf = (items, groupOf, j) => items.filter((_, i) => groupOf[i] === j);

// 묶음마다 중심을 다시 구함 (빈 묶음은 그대로)
const recenter = (points, groupOf, centers) => centers.map((c, j) => {
    const members = membersOf(points, groupOf, j);
    return members.length ? centroid(members) : c;
});

const sameGroups = (a, b) => a.every((g, i) => g === b[i]);

const clusterPoints = (points, count) => {
    let centers = initialCenters(points, count);
    let groupOf = assign(points, centers);
    for (let round = 0; round < MAX_ROUNDS; round += 1) {
        centers = recenter(points, groupOf, centers);
        const next = assign(points, centers);
        const same = sameGroups(next, groupOf);
        groupOf = next;
        if (same) break;
    }
    return { groupOf, centers };
};

// 일차 안 순서: 시작 숙소가 있으면 숙소에서, 없으면 전체 중심에 가장 가까운 장소에서 출발해 가까운 순서로 (끝 숙소가 있으면 돌아오는 거리 포함)
const orderDay = (spots, center, ends) => {
    if (spots.length < 2) return spots;
    if (ends.start) return optimizeSpotOrder(spots, ends).spots;
    const start = spots.reduce((best, s) => (straightDistance(toPoint(s), center) < straightDistance(toPoint(best), center) ? s : best), spots[0]);
    return optimizeSpotOrder([start, ...spots.filter((s) => s !== start)], ends).spots;
};

const dayLength = (points) => points.slice(1).reduce((sum, s, i) => sum + straightDistance(toPoint(points[i]), toPoint(s)), 0);
// 숙소 구간까지 포함한 일차 안 이동 거리 합
const totalLength = (days, stays) => days.reduce((sum, spots, index) => sum + dayLength(routePoints(spots, dayEnds(stays, index, days.length))), 0);

// 밤마다 숙소가 다를 때 일차별 기준점: 그날 시작·끝 숙소의 가운데 (숙소가 없거나 1곳뿐이면 null → 보통 묶기)
const dayAnchor = (stays, index, dayCount) => {
    const { start, end } = dayEnds(stays, index, dayCount);
    const points = [start, end].filter(Boolean).map(toPoint);
    return points.length > 0 ? centroid(points) : null;
};

const stayAnchors = (stays, dayCount) => {
    const nights = nightCount(dayCount);
    if (!hasAnyStay(stays, nights) || tripStay(stays, nights)) return null;
    const anchors = Array.from({ length: dayCount }, (_, index) => dayAnchor(stays, index, dayCount));
    return anchors.every(Boolean) ? anchors : null;
};

// 일차 순서대로의 장소 묶음
const groupDays = (spots, stays, dayCount) => {
    const points = spots.map(toPoint);
    const anchors = stayAnchors(stays, dayCount);
    if (anchors) {
        const groupOf = assign(points, anchors);
        return anchors.map((_, j) => membersOf(spots, groupOf, j));
    }
    const center = centroid(points);
    const { groupOf, centers } = clusterPoints(points, dayCount);
    const angle = (c) => Math.atan2(c.lat - center.lat, c.lng - center.lng);
    return centers.map((c, j) => ({ j, a: angle(c) })).sort((x, y) => x.a - y.a).map(({ j }) => membersOf(spots, groupOf, j));
};

/** 재배분할 수 있는지: 2일 이상, 장소가 일차 수보다 많고 모두 좌표가 있을 때 */
export const canRedistribute = (days) => {
    const spots = days.flat();
    return days.length >= 2 && spots.length > days.length && spots.every(hasCoordinate);
};

/**
 * @param days 일차별 장소 목록
 * @param stays 일차 밤별 숙소 (dayEnds.js 형식, 없으면 [])
 * @returns {{ days, beforeMeters, afterMeters, changed }}
 */
export const redistributeDays = (days, stays = []) => {
    if (!canRedistribute(days)) return { days, beforeMeters: 0, afterMeters: 0, changed: false };
    const spots = days.flat();
    const center = centroid(spots.map(toPoint));
    const next = groupDays(spots, stays, days.length)
        .map((group, index) => orderDay(group, center, dayEnds(stays, index, days.length)));
    const beforeMeters = totalLength(days, stays);
    const afterMeters = totalLength(next, stays);
    const changed = beforeMeters - afterMeters > beforeMeters * MIN_SAVING_RATIO;
    return { days: changed ? next : days, beforeMeters, afterMeters, changed };
};
