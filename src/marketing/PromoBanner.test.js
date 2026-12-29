import { act, render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import PromoBanner from './PromoBanner';

jest.mock('./useFeaturedArticles', () => () => []);
jest.mock('./promotionPeriod', () => ({ activePromotions: (items) => items.slice(0, 3) }));

const WIDTH = 300;

// jsdom 은 크기·스크롤을 계산하지 않으므로 배너 줄의 너비와 스크롤만 흉내
const renderBanner = () => {
    const { container } = render(<MemoryRouter><PromoBanner onScroll={() => {}} /></MemoryRouter>);
    const track = container.querySelector('.promoBanner__track');
    Object.defineProperty(track, 'clientWidth', { value: WIDTH });
    track.scrollTo = ({ left }) => { track.scrollLeft = left; track.dispatchEvent(new Event('scroll', { bubbles: true })); };
    const activeDot = () => [...container.querySelectorAll('.promoBanner__dots button')].findIndex((dot) => dot.className === 'active');
    return { container, track, activeDot };
};

beforeEach(() => { jest.useFakeTimers(); });
afterEach(() => { jest.useRealTimers(); });

test('모든 배너에 버튼을 그려 넘겨도 높이가 달라지지 않고, 가려진 버튼은 키보드로 갈 수 없음', () => {
    const { container } = renderBanner();
    const links = [...container.querySelectorAll('.promoBanner__link')];
    expect(links).toHaveLength(3);
    expect(links.map((link) => link.tabIndex)).toEqual([0, -1, -1]);
});

test('손가락으로 민 만큼(스크롤 위치) 점이 따라오고, 점을 누르면 그 배너로 이동', () => {
    const { container, track, activeDot } = renderBanner();
    act(() => track.scrollTo({ left: WIDTH }));
    expect(activeDot()).toBe(1);
    act(() => container.querySelectorAll('.promoBanner__dots button')[2].click());
    expect(track.scrollLeft).toBe(WIDTH * 2);
    expect(activeDot()).toBe(2);
});

test('6초마다 넘어가고 마지막 다음은 처음으로', () => {
    const { activeDot } = renderBanner();
    [1, 2, 0].forEach((expected) => {
        act(() => jest.advanceTimersByTime(6000));
        expect(activeDot()).toBe(expected);
    });
});
