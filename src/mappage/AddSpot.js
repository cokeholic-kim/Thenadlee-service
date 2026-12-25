import { FaMapMarkerAlt, FaPlus } from "react-icons/fa";
import { useDispatch, useSelector } from "react-redux";
import { setLeft } from "../modules/add";
import { categoryLabel } from '../community/spotCategories';
import { iconTags } from '../community/spotTags';
import SpotThumbPlaceholder from '../community/SpotThumbPlaceholder';
import { toast } from '../ui/feedback';
import { trackEvent } from '../analytics/analytics';
import { MAP_PANELS, requestMapPanel } from './mapPanelEvents';
import './AddSpot.scss' ;

// 상황 태그는 좁은 카드에 맞게 아이콘만 (이름은 툴팁·읽기 도구용)
const TagIcons = ({ tags }) => {
    const list = iconTags(tags);
    if (list.length === 0) return null;
    const names = list.map((tag) => tag.name).join(', ');
    return <span className="spot-card__tags" title={names} role="img" aria-label={`상황: ${names}`}>{list.map((tag) => tag.icon).join('')}</span>;
};

// 이름 아래 한 줄: 종류, 많이 가는 곳 순위(TOP 10), 여행자가 추천한 장소, 상황 태그
const SpotMeta = ({ spot, rank }) => (
    <p className="spot-card__meta">
        {spot.category && <span>{categoryLabel(spot.category)}</span>}
        {rank && <span className="spot-card__rank" title="많이 가는 곳 (한국관광공사 내비게이션 검색 기준)">인기 {rank}위</span>}
        {spot.source === 'USER' && <span className="spot-card__user">여행자 추천</span>}
        <TagIcons tags={spot.tags} />
    </p>
);

const LocateButton = ({ spot, active, onLocate }) => (
    <button type="button" className={`spot-card__locate${active ? ' is-active' : ''}`} onClick={() => onLocate(spot)}
        aria-pressed={active} aria-label={`${spot.spotName} 지도에서 보기`} title={active ? '지도 표시 끄기' : '지도에서 보기'}><FaMapMarkerAlt aria-hidden="true"/></button>
);

// 휴대폰은 담은 목록이 다른 탭에 있으므로 담았다는 알림과 "내 일정 보기"를 띄움
const MOBILE_QUERY = '(max-width: 600px)';

const useAddSpot = (spot) => {
    const dispatch = useDispatch();
    const activeDay = useSelector((state) => state.add.activeDay);
    return () => {
        dispatch(setLeft(spot));
        trackEvent('add_spot', { category: spot.category || 'NONE' });
        if (window.matchMedia(MOBILE_QUERY).matches) {
            toast(`${activeDay + 1}일차에 "${spot.spotName}"을(를) 담았어요.`, { actionLabel: '내 일정 보기', onAction: () => requestMapPanel(MAP_PANELS.PLAN) });
        }
    };
};

// 사진은 이름 버튼과 같은 동작이라 키보드·읽기 도구에서는 건너뜀
const SpotPhoto = ({ spot, onOpen }) => (
    <button type="button" className="spot-card__photo" onClick={() => onOpen(spot)} tabIndex={-1} aria-hidden="true">
        {spot.imageUrl ? <img src={spot.imageUrl} referrerPolicy="no-referrer" alt={spot.spotName} loading="lazy"/> : <SpotThumbPlaceholder category={spot.category}/>}
    </button>
);

// 추천 장소 카드: 사진·이름을 누르면 상세, "담기"는 현재 고른 일차에 담기 (담은 장소는 추천 목록에서 빠짐)
const AddSpot = ({ spot, onOpen, onLocate, isLocated, rank }) => {
    const onAdd = useAddSpot(spot);
    return (
        <li className={`spot-card${isLocated ? ' is-located' : ''}`}>
            <SpotPhoto spot={spot} onOpen={onOpen}/>
            <div className="spot-card__body">
                <div className="spot-card__text">
                    <button type="button" className="spot-card__name" onClick={() => onOpen(spot)} title="자세히 보기">{spot.spotName}<span aria-hidden="true"> ›</span></button>
                    <SpotMeta spot={spot} rank={rank}/>
                </div>
                <div className="spot-card__actions">
                    <LocateButton spot={spot} active={isLocated} onLocate={onLocate}/>
                    <button type="button" className="spot-card__add" onClick={onAdd} aria-label={`${spot.spotName} 일정에 담기`}><FaPlus aria-hidden="true"/>담기</button>
                </div>
            </div>
        </li>
    );
};

export default AddSpot;
