import seo from '../seo/seo.json';

// 사이트 공통 정보. 주소·연락처는 .env.production / .env.local 에서 주입, 검색 노출 문구는 seo.json (빌드 시 페이지별 HTML 생성에도 사용)
export const SITE_NAME = seo.siteName;
export const SITE_URL = process.env.REACT_APP_SITE_URL || '';
export const CONTACT_EMAIL = process.env.REACT_APP_CONTACT_EMAIL || '';
export const DEFAULT_TITLE = seo.defaultTitle;
export const DEFAULT_DESCRIPTION = seo.defaultDescription;

/** 사이트 주소(https:// 포함). 설정이 없으면 지금 접속한 주소 */
export const siteOrigin = () => SITE_URL || window.location.origin;
/** 사이트 주소의 호스트 (예: thenadlee.dothome.co.kr) — 공유 이미지·결과 글에 "어디서 만들었는지" 표시 */
export const siteHost = () => new URL(siteOrigin()).host;
/** 결과물 아래에 붙이는 서명: "더 나들이 · {label} · 주소" */
export const siteSignature = (label = '') => [SITE_NAME, label, siteHost()].filter(Boolean).join(' · ');
