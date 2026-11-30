import adds, { initialState, loadDays, replaceSpots, setLeft, setRedo } from './add';

const spot = (id, name) => ({ id, spotName: name, lat: 33.5, lon: 126.5, source: 'OFFICIAL' });
const place = { id: 900, spotName: '이태원시장', lat: 37.53, lon: 126.99, source: 'PLACE', placeProvider: 'KAKAO', placeId: '12345' };
const ids = (state) => state.days[0].map((item) => item.id);

test('지도에서 찾아 담은 장소는 추천 목록을 다시 불러와도 일정에 남음', () => {
    let state = adds(initialState, setRedo([spot(1, 'A'), spot(2, 'B')]));
    state = adds(state, setLeft(spot(1, 'A')));
    state = adds(state, setLeft(place));
    state = adds(state, replaceSpots([spot(2, 'B')]));
    expect(ids(state)).toEqual([900]);
    expect(state.right.map((item) => item.id)).toEqual([2]);
});

test('저장된 일정 항목(source 없음)도 지도 정보가 있으면 외부 장소로 봄', () => {
    const state = adds(initialState, loadDays([[{ spotId: 900, spotName: '이태원시장', lat: 37.53, lon: 126.99, placeProvider: 'KAKAO', placeId: '12345' }]]));
    expect(state.days[0][0]).toMatchObject({ id: 900, source: 'PLACE', placeProvider: 'KAKAO', placeId: '12345' });
    expect(adds(state, replaceSpots([])).days[0]).toHaveLength(1);
});
