import React from 'react';
import { FaBookOpen, FaHome, FaRegSave, FaRoute, FaShareAlt } from 'react-icons/fa';
import { Link } from 'react-router-dom';
import { trackEvent } from '../analytics/analytics';
import './MultiButton.scss';

const SubButton = ({ icon, label, onClick }) => (
    <button type="button" className="map-toolbar__sub" onClick={onClick} aria-label={label} title={label}>{icon}<span>{label}</span></button>
);

// 지도 위 도구: "일정 저장"이 주 버튼, 나머지는 작은 보조 버튼 (휴대폰은 저장 버튼이 화면 아래 오른쪽에 떠 있음)
// 공유하기: 로그인 없이 링크·카카오톡·일정표 이미지 (예전 "그림으로 저장" 대신)
const MultiButton = ({ setBlog, setRecommend, setSaving, setSharing }) => (
    <div className="map-toolbar">
        <button type="button" className="map-toolbar__save" onClick={() => { trackEvent('open_save'); setSaving(true); }}>
            <FaRegSave aria-hidden="true" /><span>일정 저장</span>
        </button>
        <div className="map-toolbar__subs">
            <Link to="/" className="map-toolbar__sub is-mobile-only" aria-label="홈으로" title="홈으로"><FaHome aria-hidden="true" /></Link>
            <SubButton icon={<FaRoute aria-hidden="true" />} label="추천 일정" onClick={() => setRecommend(true)} />
            <SubButton icon={<FaBookOpen aria-hidden="true" />} label="여행기" onClick={() => setBlog(true)} />
            <SubButton icon={<FaShareAlt aria-hidden="true" />} label="공유하기" onClick={() => setSharing(true)} />
        </div>
    </div>
);

export default MultiButton;
