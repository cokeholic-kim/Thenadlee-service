import { cityGroupLabel, cityTabs } from './cityGroups';

const jeju = { region: 'DOMESTIC', countryCode: 'KR' };
const osaka = { region: 'OVERSEAS', countryCode: 'JP' };
const singapore = { region: 'OVERSEAS', countryCode: 'SG' };

test('일본 여행지가 있으면 세 칸, 없으면 국내·해외 두 칸', () => {
    expect(cityTabs([jeju, osaka, singapore]).map((tab) => [tab.label, tab.count])).toEqual([['국내 여행', 1], ['일본 여행', 1], ['다른 해외', 1]]);
    expect(cityTabs([jeju, singapore]).map((tab) => tab.label)).toEqual(['국내 여행', '해외 여행']);
    expect(cityTabs(null).map((tab) => tab.count)).toEqual([null, null]);
});

test('나라 정보가 없던 예전 응답도 해외로 표시', () => {
    expect(cityGroupLabel({ region: 'OVERSEAS' })).toBe('해외');
    expect(cityGroupLabel(osaka)).toBe('일본');
});
