import React from 'react';
import './TransitLink.scss';

// 대중교통 경로를 지도에 그릴 수 없는 나라: 실제 노선은 Google 지도에서 (url 이 있는 구간만)
const TransitLink = ({ url, children = '노선 보기' }) => (url
    ? <a className="transit-link" href={url} target="_blank" rel="noopener noreferrer" title="Google 지도에서 대중교통 보기">{children} ↗</a>
    : null);

export default TransitLink;
