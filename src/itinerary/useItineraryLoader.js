import { useEffect } from 'react';
import { useDispatch } from 'react-redux';
import { fetchItinerary } from '../api/itineraryApi';
import { loadDays, setDayCount } from '../modules/add';
import { resetItinerary, setItineraryInfo } from '../modules/itinerary';
import { getApiErrorMessage } from '../util/apiError';
import { toast, toastError } from '../ui/feedback';
import { clearMapDraft } from './mapDraft';
import { lookupPlanSpots } from '../api/communityApi';
import { trackEvent } from '../analytics/analytics';
import { isExternalPlace } from '../community/externalPlace';
import { staysFromResponse } from './dayEnds';
import { defaultTravelMode } from '../route/travelModes';

// 저장된 머무는 시간 → { 장소 번호: 분 } (비어 있는 장소는 화면 기본값)
const stayMinutesOf = (days) => Object.fromEntries(days.flatMap((day) => day.items)
    .filter((item) => item.stayMinutes != null).map((item) => [item.spotId, item.stayMinutes]));

const toItineraryInfo = (detail) => ({
    id: detail.id,
    title: detail.title,
    description: detail.description || '',
    visibility: detail.visibility,
    isOwner: detail.isOwner,
    authorNickName: detail.authorNickName,
    startDate: detail.startDate,
    endDate: detail.endDate,
    travelMode: detail.travelMode,
    dayStartTimes: detail.days.map((day) => day.startTime || null),
    stayMinutes: stayMinutesOf(detail.days),
    // 숙소는 작성자·모임 멤버에게만 응답에 있음 (그 외 빈 목록)
    stays: staysFromResponse(detail.stays, detail.days.length),
});

// 새 일정으로 초기화 (기간·이동수단 기본값, 1일차만)
const startFresh = (dispatch, countryCode) => {
    dispatch(resetItinerary(defaultTravelMode(countryCode)));
    dispatch(setDayCount(1));
};

// 담아 두었던 일정 되살리기: 그사이 삭제·숨김된 장소는 빼고(지도에서 찾아 담은 외부 장소는 목록에 없어도 유지), "새로 시작"으로 버릴 수 있게 알림
const restoreDraft = (dispatch, draft, spotIds, countryCode) => {
    dispatch(setItineraryInfo(draft.itinerary));
    dispatch(loadDays(draft.days.map((spots) => spots.filter((spot) => spotIds.has(spot.id) || isExternalPlace(spot)))));
    toast('담아 두었던 장소를 다시 불러왔어요.', {
        actionLabel: '새로 시작',
        onAction: () => { clearMapDraft(); startFresh(dispatch, countryCode); dispatch(loadDays([[]])); },
    });
};

// 공유 링크(?plan=)로 받은 일정: 추천 목록에 없는 번호(지도에서 찾은 장소 등)는 서버에서 찾고, 볼 수 없는 장소는 빼고 알림
const planSpots = async (plan, spots, cityName) => {
    const byId = new Map(spots.map((spot) => [spot.id, spot]));
    const missing = [...new Set(plan.dayIds.flat())].filter((id) => !byId.has(id));
    if (missing.length > 0) (await lookupPlanSpots(cityName, missing).catch(() => [])).forEach((spot) => byId.set(spot.id, spot));
    return byId;
};

// 불러온 뒤 안내: 테마 모음에서 고른 장소는 이어서 담도록, 공유 링크는 고쳐 쓰도록
const planMessage = (plan, dropped) => {
    if (plan.fromTheme && dropped === 0) return '고른 장소를 1일차에 담았어요. 추천 장소를 더 담아 일정을 완성해 보세요.';
    return `공유받은 일정을 불러왔어요.${dropped > 0 ? ` ${dropped}곳은 더 이상 볼 수 없어 뺐어요.` : ''} 고쳐서 저장하거나 다시 공유해 보세요.`;
};

const loadPlan = async (dispatch, plan, spots, cityName, isCancelled) => {
    const byId = await planSpots(plan, spots, cityName);
    if (isCancelled()) return;
    const days = plan.dayIds.map((ids) => ids.filter((id) => byId.has(id)).map((id) => byId.get(id)));
    const dropped = plan.dayIds.flat().length - days.flat().length;
    dispatch(setItineraryInfo({ dayStartTimes: plan.dayStartTimes, stayMinutes: plan.stayMinutes, ...(plan.travelMode ? { travelMode: plan.travelMode } : {}) }));
    dispatch(loadDays(days));
    if (!plan.fromTheme) trackEvent('open_plan_link', { day_count: days.length, spot_count: days.flat().length });
    toast(planMessage(plan, dropped));
};

const loadSaved = (dispatch, itineraryId, isCancelled) => fetchItinerary(itineraryId)
    .then((detail) => {
        if (isCancelled()) return;
        dispatch(setItineraryInfo(toItineraryInfo(detail)));
        dispatch(loadDays(detail.days.map((day) => day.items)));
        if (!detail.isOwner) toast(`${detail.authorNickName}님의 일정을 불러왔어요. 장소를 빼거나 더해 내 일정으로 저장해 보세요.`);
    })
    .catch((error) => toastError(getApiErrorMessage(error)));

/**
 * 지도 화면을 열 때 일정 준비: 같은 화면에서 담던 일정이 있으면 되살리고, 없으면 ?itinerary=ID 로 저장된 일정,
 * 그것도 없으면 ?plan= 공유 링크 일정을 불러옴 (모두 없으면 새 일정). 장소 목록(setRedo)이 먼저 채워진 뒤(spotsReady) 동작
 *   draft: 화면을 그릴 때 미리 읽어 둔 임시 일정 (효과 실행 중에 임시 보관이 덮어써도 영향 없게), spots: 지금 도시의 추천 장소, plan: decodePlan 결과, countryCode: 여행지 나라
 */
const useItineraryLoader = ({ itineraryId, spotsReady, draft = null, spots = [], plan = null, cityName, countryCode }) => {
    const dispatch = useDispatch();
    useEffect(() => {
        if (!spotsReady) return undefined;
        startFresh(dispatch, countryCode);
        if (draft && (!itineraryId || String(draft.itinerary?.id) === String(itineraryId))) {
            restoreDraft(dispatch, draft, new Set(spots.map((spot) => spot.id)), countryCode);
            return undefined;
        }
        let cancelled = false;
        if (itineraryId) loadSaved(dispatch, itineraryId, () => cancelled);
        else if (plan) loadPlan(dispatch, plan, spots, cityName, () => cancelled);
        return () => { cancelled = true; };
    }, [itineraryId, spotsReady, dispatch]); // eslint-disable-line react-hooks/exhaustive-deps
};

export default useItineraryLoader;
