import React, { forwardRef, useEffect, useRef } from 'react';
import { useDispatch } from 'react-redux';
import { FiX } from "react-icons/fi";
import './AddTurning.scss' ;
import { setRight } from '../modules/add';
import { categoryColor } from '../community/spotCategories';
import { TimingRow, TravelLine } from './SpotTiming';
import { spotMapLink } from '../community/externalPlace';

// 끌 수 있다는 표시: 가로줄 3줄
const GripLines = () => (
    <svg viewBox="0 0 20 14" aria-hidden="true" focusable="false">
        <path d="M2 2h16M2 7h16M2 12h16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" fill="none" />
    </svg>
);

// 손잡이에서 위·아래 화살표 키로도 순서를 바꿀 수 있음 (키보드 사용자)
const KEY_OFFSETS = { ArrowUp: -1, ArrowDown: 1 };

const DragHandle = forwardRef(({ spotName, onKeyMove }, ref) => (
    <button ref={ref} type="button" className="plan-item__handle" data-drag-handle title="끌어서 순서 바꾸기" aria-label={`${spotName} 순서 바꾸기 (끌거나 위·아래 화살표 키)`}
        onKeyDown={(e) => { if (KEY_OFFSETS[e.key]) { e.preventDefault(); onKeyMove(KEY_OFFSETS[e.key]); } }}>
        <GripLines />
    </button>
));

// 화살표 키로 옮기면 카드가 DOM 에서 자리를 바꾸며 초점이 빠지므로, 옮긴 뒤 손잡이에 다시 초점
const useKeyMoveFocus = (index, onKeyMove) => {
    const handleRef = useRef(null);
    const keyMoved = useRef(false);
    useEffect(() => {
        if (!keyMoved.current) return;
        keyMoved.current = false;
        handleRef.current?.focus();
    }, [index]);
    const moveByKey = (offset) => { keyMoved.current = true; onKeyMove(index, offset); };
    return { handleRef, moveByKey };
};

// 지도에서 찾아 담은 장소: 리뷰·사진은 그 지도에서
const ExternalLink = ({ spot }) => {
    const link = spotMapLink(spot);
    return link && <a className="plan-item__external" href={link.url} target="_blank" rel="noopener noreferrer">{link.label} ↗</a>;
};

const RemoveButton = ({ spot }) => {
    const dispatch = useDispatch();
    return (
        <button type="button" className="plan-item__remove" onClick={() => dispatch(setRight(spot))}
            aria-label={`${spot.spotName} 일정에서 빼기`} title="일정에서 빼기"><FiX aria-hidden="true" /></button>
    );
};

// 일정에 담은 장소: 지도 핀과 같은 번호·색, 이름, 도착–출발 시각과 머무는 시간. 위에는 이전 장소에서 오는 이동
const AddTurning = ({ adds, index, onKeyMove, dragProps, timing }) => {
    const { handleRef, moveByKey } = useKeyMoveFocus(index, onKeyMove);
    return (
        <li className="plan-item" {...dragProps}>
            {timing?.travel && <TravelLine travel={timing.travel} />}
            <div className="plan-item__row">
                <span className="plan-item__no" style={{ backgroundColor: categoryColor(adds.category) }}>{index + 1}</span>
                <div className="plan-item__body">
                    <p className="plan-item__name">{adds.spotName}</p>
                    <ExternalLink spot={adds} />
                </div>
                <RemoveButton spot={adds} />
                <DragHandle ref={handleRef} spotName={adds.spotName} onKeyMove={moveByKey} />
                {timing && <TimingRow spot={adds} timing={timing} />}
            </div>
        </li>
    );
};

export default AddTurning;
