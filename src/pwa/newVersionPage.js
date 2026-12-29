import { useEffect } from 'react';
import { FRESH_PARAM } from './freshParam';

/**
 * 없는 주소 화면에서 새 버전 앱으로 다시 열기
 *   기기에 저장된 이전 버전 앱은 새로 생긴 주소를 몰라 "찾을 수 없는 페이지"로 보임 → 서버의 버전이 다르면 저장된 앱을 건너뛰고 같은 주소를 서버에서 받음
 *   새 서비스 워커의 적용을 기다리지 않음: 이전 것이 쉴 때까지 30초쯤 걸릴 수 있고, 적용하면 다른 탭이 쓰던 이전 버전 파일이 지워짐
 */
const VERSION_FILE = `${process.env.PUBLIC_URL}/asset-manifest.json`;
const MAIN_SCRIPT = 'main.js';

// 방금 서버에서 받은 앱인지 (그래도 없는 주소면 정말 없는 것이므로 다시 열지 않음)
let openedFresh = false;

/** 앱이 뜨기 전에 한 번: 서버에서 받으려고 붙였던 값을 주소창에서 지움 */
export const clearFreshParam = () => {
    const url = new URL(window.location.href);
    if (!url.searchParams.has(FRESH_PARAM)) return;
    openedFresh = true;
    url.searchParams.delete(FRESH_PARAM);
    window.history.replaceState(window.history.state, '', url);
};

// 빌드마다 파일 이름이 바뀌는 메인 스크립트로 서버의 버전이 지금 앱과 다른지 확인
const hasNewVersion = async () => {
    const response = await fetch(VERSION_FILE, { cache: 'no-store' });
    const { files } = await response.json();
    const latest = new URL(files[MAIN_SCRIPT], window.location.origin).href;
    return ![...document.scripts].some((script) => script.src === latest);
};

const openFromServer = () => {
    const url = new URL(window.location.href);
    url.searchParams.set(FRESH_PARAM, '1');
    window.location.replace(url);
};

/** missing: 앱이 모르는 주소인지. 저장된 앱으로 열렸을 때만 확인하고, 확인하지 못하면(오프라인 등) 화면을 그대로 둠 */
export const useNewVersionOnMissing = (missing) => {
    useEffect(() => {
        if (!missing || openedFresh || !navigator.serviceWorker?.controller) return undefined;
        let active = true;
        hasNewVersion().then((isNew) => { if (active && isNew) openFromServer(); }).catch(() => {});
        return () => { active = false; };
    }, [missing]);
};
