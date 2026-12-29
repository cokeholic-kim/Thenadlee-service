import THEMES from './themes.json';
import SEO from '../seo/seo.json';
import {
    festivalPeriod, findPlaceArticle, findTheme, guideMonthOf, pickSpots, themeCities, themeItineraryIds, themesOfMonth, titleLookupCities, toItineraryCard, visibleFestivals,
} from './themeContent';

const festivals = [
    { name: '송어', startDate: '2027-01-08', endDate: '2027-02-09' },
    { name: '빛', startDate: '2026-11-28', endDate: '2027-01-10' },
];

test('축제는 마지막 날까지 보이고 다음 날 빠짐, 시작 전은 예정', () => {
    expect(visibleFestivals(festivals, '2027-01-07').map((item) => [item.name, item.isOpen])).toEqual([['빛', true], ['송어', false]]);
    expect(visibleFestivals(festivals, '2027-01-10').map((item) => item.name)).toEqual(['빛', '송어']);
    expect(visibleFestivals(festivals, '2027-01-11').map((item) => item.name)).toEqual(['송어']);
    expect(visibleFestivals(festivals, '2027-02-10')).toEqual([]);
    expect(festivalPeriod(festivals[0])).toBe('1월 8일 ~ 2월 9일');
});

test('장소는 설정 순서대로, 공개 목록에 없는 이름은 뺌', () => {
    const spots = [{ id: 1, spotName: '허심청' }, { id: 2, spotName: '선자령' }];
    expect(pickSpots(['선자령', '없는 곳', '허심청'], spots).map((spot) => spot.id)).toEqual([2, 1]);
    expect(pickSpots(['선자령'])).toEqual([]);
});

test('일정 카드: 공개 일정만, 정한 장소 사진 먼저', () => {
    const items = [{ spotName: '가', imageUrl: 'a.jpg' }, { spotName: '나', imageUrl: 'b.jpg' }];
    const detail = { id: 3, title: '제목', visibility: 'PUBLIC', dayCount: 1, days: [{ items }] };
    expect(toItineraryCard(detail, '나')).toMatchObject({ id: 3, imageUrl: 'b.jpg', spotCount: 2, spotNames: ['가', '나'] });
    expect(toItineraryCard(detail, '없는 곳').imageUrl).toBe('a.jpg');
    expect(toItineraryCard({ ...detail, visibility: 'PRIVATE' }, '나')).toBeNull();
    expect(toItineraryCard(null)).toBeNull();
});

test('일정·글은 번호나 제목으로 찾고, 없는 것은 뺌', () => {
    const theme = { sections: [{ places: [
        { city: 'Busan', itineraries: [{ id: 7 }] },
        { city: 'Osaka', itineraries: [{ title: '오사카 3박 4일' }, { title: '없는 일정' }] },
    ] }] };
    expect(titleLookupCities(theme)).toEqual(['Osaka']);
    expect(themeItineraryIds(theme, { Osaka: [{ id: 41, title: '오사카 3박 4일' }] })).toEqual([7, 41]);
    expect(themeItineraryIds(theme)).toEqual([7]);
    const articles = [{ id: 3, title: '부산' }, { id: 20, title: '오사카' }];
    expect(findPlaceArticle({ articleId: 3 }, articles).id).toBe(3);
    expect(findPlaceArticle({ articleTitle: '오사카' }, articles).id).toBe(20);
    expect(findPlaceArticle({ articleTitle: '숨긴 글' }, articles)).toBeUndefined();
});

test('테마의 달에만 소개하고, 여행지를 주면 그 여행지가 있는 테마만', () => {
    expect(themesOfMonth(1).map((theme) => theme.key)).toEqual(['winter', 'japan']);
    expect(themesOfMonth(1, 'Osaka').map((theme) => theme.key)).toEqual(['japan']);
    expect(themesOfMonth(1, 'Pyeongchang')).toHaveLength(1);
    expect(themesOfMonth(1, 'Vancouver')).toEqual([]);
    expect(themesOfMonth(7).map((theme) => theme.key)).toEqual(['japan']);
    expect(guideMonthOf(findTheme('winter'), '2027-02-03')).toBe(2);
    expect(guideMonthOf(findTheme('winter'), '2027-07-03')).toBe(12);
    expect(findTheme('toString')).toBeNull();
});

test('themes.json: 여행지 이름·칸 번호가 올바름', () => {
    Object.keys(THEMES).map(findTheme).forEach((theme) => {
        themeCities(theme).concat(theme.festivals.map((item) => item.city)).forEach((city) => expect(SEO.cityNames).toHaveProperty(city));
        expect(new Set(theme.sections.map((section) => section.id)).size).toBe(theme.sections.length);
        theme.festivals.forEach((item) => expect(item.startDate <= item.endDate).toBe(true));
        expect(themeItineraryIds(theme).length + titleLookupCities(theme).length).toBeGreaterThan(0);
    });
});
