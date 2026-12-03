import React, { useEffect, useState } from 'react';
import { fetchExplore } from '../api/communityApi';
import { getApiErrorMessage } from '../util/apiError';
import { toastError } from '../ui/feedback';
import { parseItineraryId } from './articleBlocks';

// 둘러보기 목록 항목 → 글 편집 화면에 보여 줄 일정 카드 (자세한 카드는 저장 후 서버가 채움)
const toPickedCard = (item) => ({
    id: item.id, title: item.title, dayCount: item.dayCount, spotCount: item.spotCount, authorNickName: item.authorNickName, imageUrl: item.thumbnailUrl,
});

const usePublicItineraries = (cityName) => {
    const [items, setItems] = useState(null);
    useEffect(() => {
        if (!cityName) { setItems([]); return; }
        setItems(null);
        fetchExplore({ city: cityName, sort: 'popular' })
            .then((data) => setItems(data.items))
            .catch((error) => { setItems([]); toastError(getApiErrorMessage(error)); });
    }, [cityName]);
    return items;
};

const DirectInput = ({ onPick }) => {
    const [value, setValue] = useState('');
    const submit = () => {
        const id = parseItineraryId(value);
        if (id === null) { toastError('일정 주소나 번호를 확인해 주세요.'); return; }
        onPick({ id, title: `일정 ${id}번 (저장하면 내용이 보여요)` });
    };
    return (
        <div className="admin-picker__direct">
            <input value={value} onChange={(e) => setValue(e.target.value)} placeholder="다른 여행지 일정: 공개 일정 주소 또는 번호" aria-label="일정 주소 또는 번호" />
            <button type="button" className="admin-button" onClick={submit}>넣기</button>
        </div>
    );
};

// 일정 카드 블록: 이 여행지의 공개 일정(인기순)에서 고르거나 주소로 넣기. 남이 만든 공개 일정도 넣을 수 있음(카드에 작성자 표시)
const ItineraryPicker = ({ cityName, onPick }) => {
    const items = usePublicItineraries(cityName);
    return (
        <div className="admin-picker">
            {items === null && <p>공개 일정을 불러오는 중…</p>}
            {items?.length === 0 && <p className="admin__hint">{cityName ? '이 여행지에 공개 일정이 아직 없어요. 지도에서 일정을 만들어 공개로 저장해 주세요.' : '여행지를 먼저 골라 주세요.'}</p>}
            {items?.length > 0 && (
                <ul className="admin-picker__list">
                    {items.map((item) => (
                        <li key={item.id}>
                            <span><strong>{item.title}</strong> <small>{item.authorNickName} · {item.dayCount}일 · {item.spotCount}곳</small></span>
                            <button type="button" className="admin-button" onClick={() => onPick(toPickedCard(item))}>고르기</button>
                        </li>
                    ))}
                </ul>
            )}
            <DirectInput onPick={onPick} />
        </div>
    );
};

export default ItineraryPicker;
