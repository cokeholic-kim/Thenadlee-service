import { straightDistance } from '../route/geoDistance';

// 동선 자동 정렬: 출발지는 그대로 두고, 나머지를 직선거리 기준으로 가까운 순서로 다시 배열
//   출발지는 그날 시작 숙소, 없으면 첫 장소. 끝 숙소가 있으면 그 숙소로 돌아오는 거리까지 포함해 비교
//   8곳 이하는 모든 순서를 따져 가장 짧은 순서, 그보다 많으면 가까운 곳부터 고른 뒤 구간 뒤집기·옮기기로 줄여 나감
// 길찾기 API 를 부르지 않으므로(호출 몫·비용 없음) 결과는 "직선거리 기준"으로 안내
export const MIN_SPOTS_TO_OPTIMIZE = 3;
// 출발지를 뺀, 순서를 바꿀 수 있는 장소 최소 수
const MIN_FREE_SPOTS = MIN_SPOTS_TO_OPTIMIZE - 1;
const MIN_SAVING_RATIO = 0.01;
const EXACT_LIMIT = 8;

const toPoint = (spot) => ({ lat: Number(spot.lat), lng: Number(spot.lon) });

const isNumberLike = (value) => value !== null && value !== undefined && value !== '' && Number.isFinite(Number(value));

const hasCoordinate = (spot) => isNumberLike(spot.lat) && isNumberLike(spot.lon);

const endDistance = (points, order, end) => (end ? straightDistance(points[order[order.length - 1]], end) : 0);

// order 순서로 돈 거리 (+ 끝 숙소까지)
const pathLength = (points, order, end = null) => order.slice(1)
    .reduce((sum, index, step) => sum + straightDistance(points[order[step]], points[index]), 0) + endDistance(points, order, end);

const nearestNeighborOrder = (points) => {
    const order = [0];
    const remaining = new Set(points.keys());
    remaining.delete(0);
    while (remaining.size > 0) {
        const last = points[order[order.length - 1]];
        const next = [...remaining].reduce((best, index) =>
            (straightDistance(last, points[index]) < straightDistance(last, points[best]) ? index : best));
        order.push(next);
        remaining.delete(next);
    }
    return order;
};

// 장소가 적으면 모든 순서를 따져 가장 짧은 순서 (출발지 고정)
const exactOrder = (points, end) => {
    let best = { order: null, length: Infinity };
    const visit = (order, rest, length) => {
        if (length >= best.length) return;
        if (rest.length === 0) {
            const total = length + endDistance(points, order, end);
            if (total < best.length) best = { order, length: total };
            return;
        }
        rest.forEach((index) => visit([...order, index], rest.filter((other) => other !== index),
            length + straightDistance(points[order[order.length - 1]], points[index])));
    };
    visit([0], [...points.keys()].slice(1), 0);
    return best.order;
};

// 바꿔 볼 순서들: i~j 구간 뒤집기(2-opt), i~j 구간을 다른 자리로 옮기기 (첫 장소는 고정, 끝은 열린 경로)
const neighborOrders = (order, i, j) => {
    const segment = order.slice(i, j + 1);
    const rest = [...order.slice(0, i), ...order.slice(j + 1)];
    const moved = [...Array(rest.length).keys()].slice(1).map((at) => [...rest.slice(0, at), ...segment, ...rest.slice(at)]);
    return [[...order.slice(0, i), ...[...segment].reverse(), ...order.slice(j + 1)], ...moved];
};

const findShorter = (points, order, end) => {
    const current = pathLength(points, order, end);
    for (let i = 1; i < order.length - 1; i += 1) {
        for (let j = i; j < order.length; j += 1) {
            const shorter = neighborOrders(order, i, j).find((candidate) => pathLength(points, candidate, end) + 1 < current);
            if (shorter) return shorter;
        }
    }
    return null;
};

const improveOrder = (points, initialOrder, end) => {
    let order = initialOrder;
    for (let next = findShorter(points, order, end); next; next = findShorter(points, order, end)) {
        order = next;
    }
    return order;
};

const bestOrder = (points, end) => (points.length <= EXACT_LIMIT
    ? exactOrder(points, end) : improveOrder(points, nearestNeighborOrder(points), end));

/** 순서를 바꿀 장소가 충분한지 (시작 숙소가 있으면 첫 장소도 바꿀 수 있음) */
export const canOptimize = (spots, ends = {}) => (ends.start ? spots.length : spots.length - 1) >= MIN_FREE_SPOTS;

// 계산할 지점: [출발지(시작 숙소 또는 첫 장소), ...장소] + 끝 숙소. offset = 앞에 붙인 숙소 수
const routeNodes = (spots, ends) => {
    const head = ends.start ? [ends.start] : [];
    return { nodes: [...head, ...spots], offset: head.length, end: ends.end ? toPoint(ends.end) : null };
};

/**
 * @param ends 그날 숙소 { start, end } (dayEnds 결과, 없으면 첫 장소에서 출발해 마지막 장소에서 끝)
 * @returns {{ spots, beforeMeters, afterMeters, changed }} changed=false 면 이미 충분히 가까운 순서
 */
export const optimizeSpotOrder = (spots, ends = {}) => {
    const { nodes, offset, end } = routeNodes(spots, ends);
    if (!canOptimize(spots, ends) || !nodes.every(hasCoordinate)) return { spots, beforeMeters: 0, afterMeters: 0, changed: false };
    const points = nodes.map(toPoint);
    const order = bestOrder(points, end);
    const beforeMeters = pathLength(points, [...points.keys()], end);
    const afterMeters = pathLength(points, order, end);
    const changed = beforeMeters - afterMeters > beforeMeters * MIN_SAVING_RATIO;
    return { spots: changed ? order.slice(offset).map((index) => nodes[index]) : spots, beforeMeters, afterMeters, changed };
};
