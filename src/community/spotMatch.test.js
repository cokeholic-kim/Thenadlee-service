import { coreName, findSameSpot, similarNames } from './spotMatch';

const spot = (id, spotName, lat, lon) => ({ id, spotName, lat, lon });
const place = (name, lat, lng) => ({ name, position: { lat, lng } });
const dongmun = spot(1, '동문재래시장', 33.5127, 126.5279);
const JEJU = ['제주'];

test('핵심 이름: 흔한 말·여행지 이름을 뺌', () => {
    expect(coreName('제주동문시장', JEJU)).toBe('동문');
    expect(coreName('동문재래시장', JEJU)).toBe('동문');
    expect(coreName('시장', JEJU)).toBe('시장');
});

test('이름이 같은 곳을 가리키는지', () => {
    expect(similarNames('동문재래시장', '제주동문시장', JEJU)).toBe(true);
    expect(similarNames('성산일출봉', '일출봉', JEJU)).toBe(true);
    expect(similarNames('동문시장', '서문시장', JEJU)).toBe(false);
    expect(similarNames('스타벅스 제주점', '투썸플레이스 제주점', JEJU)).toBe(false);
    expect(similarNames('동문재래시장', '제주동문시장 주차장', JEJU)).toBe(false);
});

test('가까이 있고 이름이 비슷하면 같은 곳', () => {
    expect(findSameSpot([dongmun], place('제주동문시장', 33.51278, 126.5283), JEJU)?.id).toBe(1);
});

test('이름이 비슷해도 멀면 다른 곳, 가까워도 이름이 다르면 다른 곳', () => {
    expect(findSameSpot([dongmun], place('제주동문시장', 33.52, 126.54), JEJU)).toBeNull();
    // 등록 좌표가 265m 떨어진 실제 경우
    expect(findSameSpot([spot(3, '동문재래시장', 33.5115, 126.5259)], place('제주동문시장', 33.51278, 126.5283), JEJU)?.id).toBe(3);
    expect(findSameSpot([dongmun], place('금복식당', 33.51278, 126.5283), JEJU)).toBeNull();
});

test('이름이 같으면 위치와 상관없이 같은 곳', () => {
    expect(findSameSpot([spot(2, '성산일출봉', 33.458, 126.942)], place('성산 일출봉', 33.46, 126.94), JEJU)?.id).toBe(2);
});
