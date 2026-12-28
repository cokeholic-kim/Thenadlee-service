import { seasonalSpots, temperatureChange } from './guideContent';

const spot = (id, category, extra = {}) => ({ id, category, imageUrl: 'x.jpg', tags: [], ...extra });

test('계절에 맞는 종류 먼저, 장마철엔 비 와도 좋은 곳 맨 앞', () => {
    const spots = [spot(1, 'NATURE'), spot(2, 'FOOD'), spot(3, 'CULTURE', { tags: [{ key: 'rainy' }] }), spot(4, 'MARKET')];
    expect(seasonalSpots(spots, 1, 2).map((s) => s.category)).toEqual(['FOOD', 'MARKET']);
    expect(seasonalSpots(spots, 7, 1)[0].id).toBe(3);
    expect(seasonalSpots(spots, 4, 1)[0].category).toBe('NATURE');
});

test('스키장·온천 여행지는 겨울에 정해 둔 종류 먼저', () => {
    const spots = [spot(1, 'MARKET'), spot(2, 'VIEW'), spot(3, 'ACTIVITY'), spot(4, 'NATURE')];
    expect(seasonalSpots(spots, 1, 2, 'Pyeongchang').map((s) => s.category)).toEqual(['ACTIVITY', 'NATURE']);
    expect(seasonalSpots(spots, 1, 1, 'Jeju')[0].category).toBe('MARKET');
    expect(seasonalSpots(spots, 4, 1, 'Pyeongchang')[0].category).toBe('NATURE');
});

test('같은 순위면 달마다 다른 장소부터', () => {
    const spots = Array.from({ length: 10 }, (_, index) => spot(index + 1, 'NATURE'));
    const first = (month) => seasonalSpots(spots, month, 3).map((s) => s.id).join();
    expect(new Set([4, 5, 9, 10].map(first)).size).toBe(4);
});

test('지난달과 낮 기온 비교', () => {
    const months = [{ month: 12, description: '아침 6도 · 낮 11도 안팎' }, { month: 1, description: '아침 4도 · 낮 9도 안팎' }, { month: 2, description: '아침 5도 · 낮 10도' }, { month: 3, description: '설명만' }];
    expect(temperatureChange(months, 1)).toBe('지난달(12월)보다 낮 기온이 2도 낮아요.');
    expect(temperatureChange(months, 2)).toBe('지난달(1월)과 낮 기온이 비슷해요.');
    expect(temperatureChange(months, 3)).toBe('');
    expect(temperatureChange([{ month: 1, description: '아침 -23도 · 낮 -12도' }, { month: 12, description: '낮 -10도' }], 1)).toBe('지난달(12월)보다 낮 기온이 2도 낮아요.');
});
