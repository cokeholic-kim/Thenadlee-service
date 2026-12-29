import React from 'react';
import './TransitLink.scss';

// 대중교통 경로를 지도에 그릴 수 없는 나라: 실제 노선은 그 나라에서 쓰는 지도에서 (link 가 있는 구간만)
const TransitLink = ({ link, showMapName = false }) => {
    if (!link) return null;
    const title = `${link.mapName}에서 대중교통 보기`;
    return <a className="transit-link" href={link.url} target="_blank" rel="noopener noreferrer" title={title}>{showMapName ? title : '노선 보기'} ↗</a>;
};

export default TransitLink;
