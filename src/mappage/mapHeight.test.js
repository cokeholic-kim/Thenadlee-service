import { MAP_HEIGHT, clampMapHeight, draggedMapHeight, readMapHeight, saveMapHeight, toggledMapHeight } from './mapHeight';

beforeEach(() => window.localStorage.clear());

test('끈 만큼 높이가 바뀌고 정해진 범위를 넘지 않는다', () => {
    const start = { startHeight: 50, startPx: 400 };
    expect(draggedMapHeight(start, 80)).toBe(60);
    expect(draggedMapHeight(start, -80)).toBe(40);
    expect(draggedMapHeight(start, 1000)).toBe(MAP_HEIGHT.MAX);
    expect(draggedMapHeight(start, -1000)).toBe(MAP_HEIGHT.MIN);
});

test('누르면 가장 크게, 크게 보고 있으면 기본으로', () => {
    expect(toggledMapHeight(MAP_HEIGHT.DEFAULT)).toBe(MAP_HEIGHT.MAX);
    expect(toggledMapHeight(MAP_HEIGHT.MIN)).toBe(MAP_HEIGHT.MAX);
    expect(toggledMapHeight(MAP_HEIGHT.MAX)).toBe(MAP_HEIGHT.DEFAULT);
});

test('저장한 높이를 다시 읽고, 없거나 잘못된 값이면 기본·범위 안 값', () => {
    expect(readMapHeight()).toBe(MAP_HEIGHT.DEFAULT);
    saveMapHeight(62);
    expect(readMapHeight()).toBe(62);
    window.localStorage.setItem('thenadlee.mapHeight', 'abc');
    expect(readMapHeight()).toBe(MAP_HEIGHT.DEFAULT);
    window.localStorage.setItem('thenadlee.mapHeight', '999');
    expect(readMapHeight()).toBe(clampMapHeight(999));
});
