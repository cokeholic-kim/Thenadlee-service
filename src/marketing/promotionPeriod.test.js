import { activePromotions, koreaDate } from './promotionPeriod';

const idsOn = (promotions, today) => activePromotions(promotions, today).map((item) => item.id);

test('한국 자정에 날짜가 바뀜 (세계 표준시로는 아직 전날)', () => {
    expect(koreaDate(new Date('2026-12-31T14:59:00Z'))).toBe('2026-12-31');
    expect(koreaDate(new Date('2026-12-31T15:00:00Z'))).toBe('2027-01-01');
});

test('시작일·끝일 당일은 보이고 그 밖에는 안 보임', () => {
    const promotions = [{ id: 'always' }, { id: 'sunrise', endDate: '2027-01-01' }, { id: 'spring', startDate: '2027-03-01' }];
    expect(idsOn(promotions, '2027-01-01')).toEqual(['always', 'sunrise']);
    expect(idsOn(promotions, '2027-01-02')).toEqual(['always']);
    expect(idsOn(promotions, '2027-03-01')).toEqual(['always', 'spring']);
});
