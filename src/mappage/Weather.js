import React, { useEffect, useState } from "react";
import axios from "axios";

const api = {
  key: process.env.REACT_APP_WHEATHER_API_KEY,
  base: process.env.REACT_APP_WHEATHER_BASE_URL
};

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

// OpenWeather 날씨 코드(앞자리) → 아이콘
const WEATHER_ICONS = { 2: '⛈️', 3: '🌦️', 5: '🌧️', 6: '❄️', 7: '🌫️', 8: '☁️' };
const iconOf = (id) => (id === 800 ? '☀️' : WEATHER_ICONS[Math.floor(id / 100)] || '🌤️');

const todayLabel = (date) => `${date.getMonth() + 1}월 ${date.getDate()}일 (${WEEKDAYS[date.getDay()]})`;

// 날씨 가져오기 (섭씨·한국어 설명. API 키가 없거나 실패하면 날씨 없이 화면 유지)
const useCurrentWeather = (cityname) => {
  const [weather, setWeather] = useState(null);
  useEffect(() => {
    if (!api.key || !cityname) return;
    const url = `${api.base}weather?q=${encodeURIComponent(cityname)}&appid=${api.key}&units=metric&lang=kr`;
    axios.get(url)
      .then(({ data }) => setWeather({ id: data.weather[0].id, temperature: data.main.temp, description: data.weather[0].description }))
      .catch((error) => console.warn("날씨 정보를 불러오지 못했습니다.", error?.response?.status));
  }, [cityname]);
  return weather;
};

// 도시 이름 옆 한 줄 (날씨를 못 가져오면 오늘 날짜만)
const Weather = ({ cityname }) => {
  const weather = useCurrentWeather(cityname);
  return (
    <p className="plan-head__weather" aria-label="오늘 날씨">
      <span>{todayLabel(new Date())}</span>
      {weather && <span><span aria-hidden="true">{iconOf(weather.id)}</span> {Math.round(weather.temperature)}° {weather.description}</span>}
    </p>
  );
};

export default Weather;
