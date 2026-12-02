import React, { useEffect, useState } from 'react';
import { adminApi } from '../api/adminApi';
import { getApiErrorMessage } from '../util/apiError';
import { toast, toastError } from '../ui/feedback';
import { periodText } from '../ranking/useCityRankings';

// 관리자 여행지 편집: "많이 가는 곳" 순위 (관광공사 내비게이션 검색 기준) — 다시 계산, 순위에서 빼기·다시 넣기, 추천 장소 후보
// 다시 계산: 서버가 한 번에 몇 지역씩만 받으므로 남은 지역이 없을 때까지 이어서 부름 (지역 수만큼 넉넉히 반복 상한)
const MAX_REFRESH_CALLS = 10;
const refreshAll = async (cityId, onProgress) => {
    let data = await adminApi.refreshRankings(cityId, true);
    for (let call = 1; call < MAX_REFRESH_CALLS && data.areaStale > 0; call += 1) {
        onProgress(data);
        data = await adminApi.refreshRankings(cityId, false); // eslint-disable-line no-await-in-loop
    }
    return data;
};

const useRankings = (cityId) => {
    const [data, setData] = useState(null);
    const [busy, setBusy] = useState(false);
    const run = async (action, message) => {
        setBusy(true);
        try {
            setData(await action());
            if (message) toast(message);
        } catch (error) {
            toastError(getApiErrorMessage(error));
        }
        setBusy(false);
    };
    useEffect(() => { setData(null); run(() => adminApi.listRankings(cityId)); }, [cityId]); // eslint-disable-line react-hooks/exhaustive-deps
    return { data, setData, busy, run };
};

const RankRow = ({ item, busy, onToggle }) => (
    <li className={item.excluded ? 'is-muted' : ''}>
        <strong>{item.excluded ? '빠짐' : `${item.rank}위`}</strong> {item.spotName}
        <span> · {item.areaName} {item.bestRank}위 · 점수 {item.score}</span>
        <button type="button" className="admin-button" disabled={busy} onClick={() => onToggle(item)}>{item.excluded ? '다시 넣기' : '순위에서 빼기'}</button>
    </li>
);

const Candidates = ({ candidates }) => (candidates.length === 0 ? null : (
    <>
        <h3>추천 장소 후보 <span>{candidates.length}곳</span></h3>
        <p className="admin__hint">관광공사 순위 상위인데 우리 추천 장소에 없는 곳이에요. 아래 "관광공사 자료에서 불러오기"에서 이름으로 찾아 추가할 수 있어요.</p>
        <ul className="admin-list">
            {candidates.map((place) => <li key={`${place.areaName}-${place.name}`}>{place.rank}위 {place.name} <span>· {place.areaName} · {place.subCategory || place.category}</span></li>)}
        </ul>
    </>
));

const RankingBody = ({ data, busy, onToggle }) => {
    if (!data.configured) return <p className="admin__hint">이 여행지는 순위 지역 설정이 없어요 (국내 여행지만, 설정 ranking.tourAreas).</p>;
    if (!data.periodKey) return <p className="admin__hint">아직 계산한 순위가 없어요. "다시 계산"을 눌러 주세요.</p>;
    return (
        <>
            <p className="admin__hint">{data.basis} · {periodText(data.periodKey)} 자료 · {data.computedAt} 계산 · 지역 자료 {data.areaTotal - data.areaStale}/{data.areaTotal}곳. 지도 검색창 제안과 추천 목록 배지에 위에서 10곳이 보여요. 공사 중이거나 계절이 맞지 않는 곳은 빼 주세요.</p>
            {data.items.length === 0 && <p>짝지어진 추천 장소가 없어요.</p>}
            <ol className="admin-list">{data.items.map((item) => <RankRow key={item.spotId} item={item} busy={busy} onToggle={onToggle} />)}</ol>
            <Candidates candidates={data.candidates} />
        </>
    );
};

const RankingPanel = ({ cityId }) => {
    const { data, setData, busy, run } = useRankings(cityId);
    const toggle = (item) => run(() => (item.excluded ? adminApi.includeRanking(cityId, item.spotId) : adminApi.excludeRanking(cityId, item.spotId)),
        item.excluded ? `"${item.spotName}"을(를) 순위에 다시 넣었어요.` : `"${item.spotName}"을(를) 순위에서 뺐어요.`);
    return (
        <section className="admin-section">
            <h2>많이 가는 곳 순위</h2>
            <p className="admin__hint">한국관광공사 기초지자체 중심 관광지(TMAP 내비게이션 목적지 검색) 월별 순위를 추천 장소와 짝지어 만들어요. 자료는 일주일마다 화면이 열릴 때 조금씩 새로 받아요.</p>
            <button type="button" className="admin-button" disabled={busy} onClick={() => run(() => refreshAll(cityId, setData), '순위를 다시 계산했어요.')}>
                {busy ? `계산 중…${data?.areaTotal ? ` (지역 ${data.areaTotal - data.areaStale}/${data.areaTotal})` : ''}` : '다시 계산 (모든 지역 자료 새로 받기)'}
            </button>
            {data === null ? <p>불러오는 중…</p> : <RankingBody data={data} busy={busy} onToggle={toggle} />}
        </section>
    );
};

export default RankingPanel;
