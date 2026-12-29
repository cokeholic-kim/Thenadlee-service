import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useSelector } from 'react-redux';
import MapModal from '../community/MapModal';
import ScheduleCard from '../itinerary/ScheduleCard';
import useCardExport from '../group/useCardExport';
import { computeTimetables } from '../itinerary/scheduleTimetables';
import { buildSchedule } from '../itinerary/scheduleExport';
import { defaultTitle } from '../itinerary/itineraryPayload';
import { planUrl } from '../itinerary/planLink';
import { findTravelMode } from '../route/travelModes';
import { providerFor } from '../map/mapProvider';
import { isKakaoShareAvailable, sharePlan } from '../share/kakaoShare';
import { trackEvent } from '../analytics/analytics';
import { toast, toastError } from '../ui/feedback';
import '../itinerary/ItineraryExport.scss';
import './SharePlanModal.scss';

// 지금 담은 일정 → 일정표(시간표) 계산용 모양 (저장된 일정 상세와 같은 형태)
const toItinerary = ({ days, info, title, city }) => ({
    title, cityName: city.name, region: city.region, countryCode: city.countryCode, dayCount: days.length, travelMode: info.travelMode, startDate: info.startDate, endDate: info.endDate,
    days: days.map((spots, index) => ({
        dayNo: index + 1,
        startTime: info.dayStartTimes[index] || null,
        items: spots.map((spot) => ({ spotId: spot.id, spotName: spot.spotName, lat: spot.lat, lon: spot.lon, category: spot.category, stayMinutes: info.stayMinutes[spot.id] ?? null, memo: '' })),
    })),
});

// 창을 열 때 한 번 시간표 계산 (지도에서 계산한 길찾기 경로 캐시 재사용)
const useSchedule = (itinerary) => {
    const [schedule, setSchedule] = useState(null);
    useEffect(() => {
        let cancelled = false;
        computeTimetables(itinerary, providerFor(itinerary.region))
            .then((timetables) => { if (!cancelled) setSchedule(buildSchedule(itinerary, timetables)); })
            .catch(() => { if (!cancelled) setSchedule(false); });
        return () => { cancelled = true; };
    }, [itinerary]);
    return schedule;
};

const copyLink = async (url) => {
    try {
        await navigator.clipboard.writeText(url);
        toast('링크를 복사했어요. 단톡방에 붙여 보내 보세요.');
        trackEvent('share', { method: 'plan_link' });
    } catch (error) {
        toastError('복사하지 못했어요. 위 주소를 길게 눌러 복사해 주세요.');
    }
};

const nativeShare = async ({ title, url }) => {
    try {
        await navigator.share({ title, text: title, url });
        trackEvent('share', { method: 'plan_native' });
    } catch (error) {
        if (error.name !== 'AbortError') toastError('공유하지 못했어요. 링크를 복사해 보내 주세요.');
    }
};

const ShareActions = ({ meta, cardRef, fileName, canSaveImage }) => {
    const { busy, saveImage } = useCardExport(cardRef, fileName);
    const kakao = () => sharePlan(meta).catch(() => toastError('카카오톡을 열지 못했어요. 링크를 복사해 보내 주세요.'));
    const image = () => { saveImage(); trackEvent('share', { method: 'plan_image' }); };
    return (
        <div className="share-plan__actions">
            <button type="button" className="is-primary" onClick={() => copyLink(meta.url)}>🔗 링크 복사</button>
            {isKakaoShareAvailable() && <button type="button" className="is-kakao" onClick={kakao}>💬 카카오톡</button>}
            {typeof navigator.share === 'function' && <button type="button" onClick={() => nativeShare(meta)}>📤 다른 앱</button>}
            <button type="button" onClick={image} disabled={!canSaveImage || busy}>{busy ? '만드는 중…' : '🖼 일정표 이미지'}</button>
        </div>
    );
};

const usePlanShare = (cityName, city) => {
    const days = useSelector((state) => state.add.days);
    const info = useSelector((state) => state.itinerary);
    return useMemo(() => {
        const title = info.title || defaultTitle(cityName, days.length);
        const spots = days.flat();
        const itinerary = toItinerary({ days, info, title, city: { ...city, name: cityName } });
        const description = `${days.length}일 · 장소 ${spots.length}곳 · ${findTravelMode(info.travelMode)?.label || ''}\n${spots.slice(0, 5).map((spot) => spot.spotName).join(' → ')}`;
        const url = planUrl(cityName, { days, stayMinutes: info.stayMinutes, dayStartTimes: info.dayStartTimes, travelMode: info.travelMode });
        return { url, itinerary, meta: { title, description, url, imageUrl: spots.find((spot) => spot.imageUrl)?.imageUrl } };
    }, [days, info, cityName, city]);
};

const ShareBody = ({ share }) => {
    const cardRef = useRef(null);
    const schedule = useSchedule(share.itinerary);
    return (
        <>
            <p className="map-modal__message">받은 사람은 이 일정을 그대로 열어 고쳐 쓸 수 있어요. 로그인 없이 공유돼요.</p>
            <input className="share-plan__url" value={share.url} readOnly aria-label="공유 링크" onFocus={(e) => e.target.select()} />
            <ShareActions meta={share.meta} cardRef={cardRef} fileName={`${share.meta.title}_일정표`} canSaveImage={Boolean(schedule)} />
            <div className="share-plan__preview">
                {schedule === null && <p className="map-modal__hint">일정표를 만드는 중…</p>}
                {schedule === false && <p className="map-modal__hint">일정표를 만들지 못했어요. 링크로 공유해 주세요.</p>}
                {schedule && <ScheduleCard ref={cardRef} schedule={schedule} />}
            </div>
        </>
    );
};

/** 지도 화면 "공유하기": 지금 담은 일정을 로그인 없이 링크(주소에 일정)·카카오톡·일정표 이미지로 (서버에 저장하지 않음) */
const SharePlanModal = ({ cityName, city, onClose }) => {
    const share = usePlanShare(cityName, city);
    return (
        <MapModal title="일정 공유하기" onClose={onClose} wide>
            {share.url ? <ShareBody share={share} /> : <p className="map-modal__message">장소를 먼저 담아 주세요. 담은 일정을 링크와 일정표 이미지로 보낼 수 있어요.</p>}
        </MapModal>
    );
};

export default SharePlanModal;
