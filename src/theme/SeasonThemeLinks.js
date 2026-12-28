import React from 'react';
import { Link } from 'react-router-dom';
import { themePath, themesOfMonth } from './themeContent';
import './SeasonThemeLinks.scss';

// 그달의 테마 모음으로 가는 띠 링크 (월별 가이드·매거진 목록, 해당 테마가 없으면 안 보임)
const SeasonThemeLinks = ({ month, cityName }) => themesOfMonth(month, cityName).map((theme) => (
    <Link key={theme.key} className="theme-link" to={themePath(theme.key)}>
        <span>{theme.icon} {theme.name} 모아 보기</span>
        <small>{theme.sections.map((section) => section.name).join(' · ')}</small>
    </Link>
));

export default SeasonThemeLinks;
