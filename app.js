// Weather Finder — WeatherAPI-powered client
// Keep this key restricted in the WeatherAPI dashboard. For production, proxy requests
// through a serverless endpoint so the key is not exposed in browser source.
const API_KEY = "7890ba423fbd43c0a80102124261606";
const API_BASE = "https://api.weatherapi.com/v1";
const $ = (id) => document.getElementById(id);
const els = {
  input: $("cityInput"), search: $("searchBtn"), suggestions: $("suggestions"),
  dashboard: $("weatherDashboard"), status: $("statusMessage"), toast: $("toast"),
  favorite: $("favoriteBtn"), unitToggle: $("unitToggle"), themeToggle: $("themeToggle"),
  favorites: $("favoritesList"), recent: $("recentList"), map: $("map")
};
let currentWeather = null, currentPlaceKey = "", map = null, marker = null;
let mapLayers = {}, activeLayer = "clouds", suggestionTimer = null, toastTimer = null;
let unit = localStorage.getItem("wf-unit") || "c";
let favorites = readStorage("wf-favorites", []), recents = readStorage("wf-recents", []);
function readStorage(key, fallback) { try { const v = JSON.parse(localStorage.getItem(key)); return Array.isArray(v) ? v : fallback; } catch { return fallback; } }
function esc(value="") { return String(value).replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c])); }
function showStatus(message, error=false) { els.status.textContent = message; els.status.classList.toggle("error", error); }
function toast(message) { els.toast.textContent = message; els.toast.classList.add("show"); clearTimeout(toastTimer); toastTimer = setTimeout(() => els.toast.classList.remove("show"), 2600); }
async function api(path, params={}) {
  const query = new URLSearchParams({ key: API_KEY, ...params });
  const response = await fetch(`${API_BASE}/${path}?${query}`);
  let data; try { data = await response.json(); } catch { throw new Error("Weather service returned an unreadable response."); }
  if (!response.ok || data.error) throw new Error(data.error?.message || "Weather request failed. Please try again.");
  return data;
}
function temp(c, f) { return unit === "c" ? Math.round(c) : Math.round(f); }
function speed(kph, mph) { return unit === "c" ? `${Math.round(kph)} km/h` : `${Math.round(mph)} mph`; }
function uvLabel(v) { return v<=2?"Low":v<=5?"Moderate":v<=7?"High":v<=10?"Very high":"Extreme"; }
function aqiInfo(index) {
  if (index == null || Number.isNaN(Number(index))) return ["—","Unavailable","Index not supplied for this location"];
  const n = Number(index);
  if (n<=1) return [n,"Good","Air quality is considered satisfactory"];
  if (n<=2) return [n,"Moderate","Sensitive people may wish to limit prolonged outdoor exertion"];
  if (n<=3) return [n,"Unhealthy for sensitive groups","Sensitive groups should reduce prolonged outdoor exertion"];
  if (n<=4) return [n,"Unhealthy","Everyone may begin to experience health effects"];
  return [n,"Very unhealthy","Health alert: reduce outdoor exposure"];
}
function applyTemperatureTheme(celsius) {
  const section=document.querySelector(".search-section");
  const classes=["weather-temp-freezing","weather-temp-cold","weather-temp-cool","weather-temp-mild","weather-temp-warm","weather-temp-hot","weather-temp-extreme"];
  const dark=[
    ["#245f88","#102f4d","#f7fcff","#f0f7ff","rgba(4,18,33,.48)","rgba(4,18,33,.28)","#f7fcff","#16344c"],
    ["#245d7d","#12354f","#f7fbff","#f0f7ff","rgba(4,18,33,.48)","rgba(4,18,33,.28)","#f7fcff","#16344c"],
    ["#17666c","#103e48","#f3fffd","#effffc","rgba(3,23,28,.42)","rgba(3,23,28,.26)","#f5fffd","#12434a"],
    ["#17613e","#0d3827","#f6fff7","#f0fff2","rgba(4,23,13,.42)","rgba(4,23,13,.26)","#f7fff8","#16452e"],
    ["#81521d","#482b12","#fffaf2","#fff4df","rgba(28,15,3,.35)","rgba(28,15,3,.22)","#fffaf2","#513315"],
    ["#8f3f29","#4e211c","#fff8f4","#fff0e9","rgba(34,9,5,.36)","rgba(34,9,5,.22)","#fff8f4","#5b2a20"],
    ["#7e2d43","#401b31","#fff7f8","#fff0f3","rgba(30,5,16,.38)","rgba(30,5,16,.24)","#fff7f8","#512235"]
  ];
  const light=[
    ["#dcefff","#b9dbf1","#17364f","#263f55","rgba(255,255,255,.82)","rgba(255,255,255,.5)","#19476a","#ffffff"],
    ["#d9edf9","#b8d9eb","#17364c","#263f55","rgba(255,255,255,.82)","rgba(255,255,255,.5)","#19476a","#ffffff"],
    ["#d9f2ef","#b9e1dc","#164449","#24514f","rgba(255,255,255,.82)","rgba(255,255,255,.5)","#15575b","#ffffff"],
    ["#e0f2e2","#c5e4cb","#204a30","#2c5036","rgba(255,255,255,.84)","rgba(255,255,255,.52)","#205b38","#ffffff"],
    ["#fff0d6","#f3d4a8","#604019","#58401f","rgba(255,255,255,.85)","rgba(255,255,255,.54)","#76501f","#ffffff"],
    ["#ffe5dc","#f2c4b1","#612d20","#5c3428","rgba(255,255,255,.85)","rgba(255,255,255,.54)","#873d28","#ffffff"],
    ["#ffe3e9","#efbdca","#5f2638","#5b293b","rgba(255,255,255,.85)","rgba(255,255,255,.54)","#823248","#ffffff"]
  ];
  const i=celsius<0?0:celsius<10?1:celsius<18?2:celsius<25?3:celsius<32?4:celsius<40?5:6;
  const p=(document.body.classList.contains("light")?light:dark)[i];
  const [from,to,ink,muted,fieldBg,buttonBg,primaryBg,primaryInk]=p;
  section.classList.remove(...classes); section.classList.add(classes[i]);
  section.style.setProperty("--search-ink",ink);
  section.style.setProperty("--search-muted",muted);
  section.style.setProperty("--search-field-bg",fieldBg);
  section.style.setProperty("--search-button-bg",buttonBg);
  section.style.setProperty("--search-primary-bg",primaryBg);
  section.style.setProperty("--search-primary-ink",primaryInk);
  section.style.background="linear-gradient(115deg,"+from+","+to+")";
  section.style.borderColor=buttonBg;
  section.style.boxShadow=document.body.classList.contains("light")?"0 12px 30px rgba(35,65,90,.10)":"0 14px 38px rgba(0,0,0,.24)";
  section.dataset.temperature=String(Math.round(celsius));
  section.dataset.colorMode=document.body.classList.contains("light")?"light":"dark";
}
function renderCurrent(data) {
  const c=data.current, loc=data.location, today=data.forecast.forecastday[0], astro=today?.astro||{};
  applyTemperatureTheme(c.temp_c);
  $("cityName").textContent = `${loc.name}, ${loc.country}`;
  $("localtime").textContent = `${loc.region ? loc.region+" · " : ""}${loc.localtime}`;
  $("updatedAt").textContent = `UPDATED ${c.last_updated || ""}`;
  $("temperature").textContent = temp(c.temp_c,c.temp_f);
  $("temperatureUnit").textContent = unit==="c"?"°C":"°F";
  $("condition").textContent = c.condition.text;
  $("conditionBadge").textContent = c.is_day ? "Daytime" : "Nighttime";
  $("feelsLike").textContent = `Feels like ${temp(c.feelslike_c,c.feelslike_f)}°${unit.toUpperCase()}`;
  $("weatherIcon").src = "https:"+c.condition.icon;
  $("weatherIcon").alt = c.condition.text;
  $("humidity").textContent = c.humidity+"%";
  $("windSpeed").textContent = speed(c.wind_kph,c.wind_mph);
  $("chanceOfRain").textContent = (today?.day?.daily_chance_of_rain ?? "—")+"%";
  $("pressure").textContent = Math.round(c.pressure_mb)+" mb";
  $("visibility").textContent = unit==="c" ? c.vis_km+" km" : c.vis_miles+" mi";
  $("uvIndex").textContent = `${c.uv} · ${uvLabel(c.uv)}`;
  $("sunrise").textContent = "Sunrise "+(astro.sunrise||"—");
  $("sunset").textContent = "Sunset "+(astro.sunset||"—");
  $("sunriseLarge").textContent = astro.sunrise||"—";
  $("sunsetLarge").textContent = astro.sunset||"—";
  $("dayLength").textContent = calcDayLength(astro.sunrise,astro.sunset);
  renderAirQuality(c.air_quality);
  renderAlerts(data.alerts?.alert || []);
  renderHourly(data.forecast.forecastday);
  renderForecast(data.forecast.forecastday);
}
function calcDayLength(start,end) {
  if (!start || !end) return "—";
  const parse=s=>{const m=s.match(/(\d+):(\d+)\s*(AM|PM)/i);if(!m)return 0;let h=+m[1]%12;if(m[3].toUpperCase()==="PM")h+=12;return h*60+(+m[2]);};
  let diff=parse(end)-parse(start); if(diff<0)diff+=1440; return `${Math.floor(diff/60)}h ${diff%60}m`;
}
function renderAirQuality(air) {
  const info=aqiInfo(air?.["us-epa-index"]);
  $("aqiValue").textContent=info[0]; $("aqiLabel").textContent=info[1]; $("aqiDescription").textContent=info[2];
  $("pm25").textContent=air?.pm2_5!=null?Number(air.pm2_5).toFixed(1)+" µg/m³":"—";
  $("pm10").textContent=air?.pm10!=null?Number(air.pm10).toFixed(1)+" µg/m³":"—";
  $("o3").textContent=air?.o3!=null?Number(air.o3).toFixed(1)+" µg/m³":"—";
  $("no2").textContent=air?.no2!=null?Number(air.no2).toFixed(1)+" µg/m³":"—";
}
function renderHourly(days) {
  const now=new Date(currentWeather.location.localtime.replace(" ","T"));
  const hours=days.flatMap(d=>d.hour).filter(h=>new Date(h.time.replace(" ","T"))>=new Date(now.getTime()-3600000)).slice(0,24);
  $("hourlyForecast").innerHTML=hours.map((h,i)=>{
    const time=new Date(h.time.replace(" ","T"));
    const label=i===0?"Now":time.toLocaleTimeString([], {hour:"numeric"});
    return `<div class="hour-item"><span class="hour-time">${label}</span><img src="https:${esc(h.condition.icon)}" alt="${esc(h.condition.text)}"><strong class="hour-temp">${temp(h.temp_c,h.temp_f)}°</strong><span class="hour-rain"><i data-lucide="droplet"></i> ${h.chance_of_rain}%</span></div>`;
  }).join("");
}
function renderForecast(days) {
  $("forecast-container").innerHTML=days.map((d,i)=>{
    const date=new Date(d.date+"T12:00:00");
    const day=i===0?"Today":date.toLocaleDateString("en-US",{weekday:"short"});
    const desc=esc(d.day.condition.text);
    return `<article class="forecast-card"><p class="day-name">${day}</p><img class="forecast-icon" src="https:${esc(d.day.condition.icon)}" alt="${desc}"><p class="forecast-description">${desc}</p><div class="temp-range"><span class="max-temp">${temp(d.day.maxtemp_c,d.day.maxtemp_f)}°</span><span class="min-temp">${temp(d.day.mintemp_c,d.day.mintemp_f)}°</span></div><p class="rain-prob">💧 ${d.day.daily_chance_of_rain}% rain</p></article>`;
  }).join("");
}
function renderAlerts(alerts) {
  $("alertsSection").hidden=!alerts.length;
  $("alertsList").innerHTML=alerts.map(a=>`<article class="alert-item"><strong>${esc(a.event||a.headline||"Weather alert")}</strong><p>${esc(a.desc||a.instruction||"Follow local authority guidance.")}</p></article>`).join("");
}
async function fetchWeather(query, addRecent=true) {
  const q=String(query||"").trim(); if(!q)return;
  els.search.disabled=true; els.search.innerHTML='Loading <span class="spinner"></span>'; showStatus("Fetching live conditions…");
  try {
    const data=await api("forecast.json",{q,days:7,aqi:"yes",alerts:"yes"});
    currentWeather=data; currentPlaceKey=`${data.location.name}, ${data.location.country}`;
    renderCurrent(data); els.dashboard.hidden=false; showStatus(`Weather loaded for ${currentPlaceKey}.`);
    updateFavoriteButton(); if(addRecent) addToRecent(currentPlaceKey);
    initMap();
    if (map) {
      requestAnimationFrame(() => {
        map.invalidateSize(true);
        updateMap(data.location.lat,data.location.lon,currentPlaceKey);
      });
    }
    refreshIcons();
  } catch(err) { showStatus(err.message,true); toast(err.message); }
  finally { els.search.disabled=false; els.search.innerHTML='Search <i data-lucide="arrow-up-right"></i>'; refreshIcons(); }
}
async function fetchSuggestions(query) {
  try {
    const places=await api("search.json",{q:query});
    els.suggestions.innerHTML=places.slice(0,7).map((p,i)=>`<div class="suggestion" role="option" tabindex="0" data-query="${esc([p.name,p.region,p.country].filter(Boolean).join(", "))}">${esc([p.name,p.region,p.country].filter(Boolean).join(", "))}</div>`).join("");
  } catch { els.suggestions.innerHTML=""; }
}
function addToRecent(city) { recents=[city,...recents.filter(x=>x.toLowerCase()!==city.toLowerCase())].slice(0,6); localStorage.setItem("wf-recents",JSON.stringify(recents)); renderChips(); }
function toggleFavorite() {
  if(!currentPlaceKey)return;
  const found=favorites.some(x=>x.toLowerCase()===currentPlaceKey.toLowerCase());
  favorites=found?favorites.filter(x=>x.toLowerCase()!==currentPlaceKey.toLowerCase()):[currentPlaceKey,...favorites].slice(0,8);
  localStorage.setItem("wf-favorites",JSON.stringify(favorites)); renderChips(); updateFavoriteButton(); toast(found?"Removed from favorites":"Added to favorites");
}
function updateFavoriteButton() {
  const saved=favorites.some(x=>x.toLowerCase()===currentPlaceKey.toLowerCase());
  els.favorite.classList.toggle("is-favorite",saved); els.favorite.setAttribute("aria-label",saved?"Remove from favorites":"Add to favorites");
  els.favorite.innerHTML=saved?'<i data-lucide="star" fill="currentColor"></i>':'<i data-lucide="star"></i>'; refreshIcons();
}
function renderChips() {
  els.favorites.innerHTML=favorites.length?favorites.map(x=>`<button class="city-chip" data-city="${esc(x)}"><i data-lucide="star"></i>${esc(x)}</button>`).join():'<span class="empty-hint">Save cities you check often.</span>';
  els.recent.innerHTML=recents.length?recents.map(x=>`<button class="city-chip" data-city="${esc(x)}"><i data-lucide="clock-3"></i>${esc(x)}</button>`).join():'<span class="empty-hint">Your recent searches appear here.</span>';
  refreshIcons();
}
function refreshIcons(){ if(window.lucide) window.lucide.createIcons(); }
function initMap() {
  const mapElement = $("map");
  if (!mapElement || map) return;
  if (!window.L) {
    mapElement.innerHTML = '<div class="map-fallback">The map library could not load. Check your connection and refresh the page.</div>';
    return;
  }
  map = L.map(mapElement,{scrollWheelZoom:false, preferCanvas:true}).setView([20,0],2);
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",{
    attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    maxZoom:19,
    crossOrigin:true
  }).addTo(map);
  map.on("click",async e=>{
    const {lat,lng}=e.latlng;
    if(marker)map.removeLayer(marker);
    marker=L.marker([lat,lng]).addTo(map).bindPopup("Loading weather…").openPopup();
    try {
      const data=await api("current.json",{q:`${lat},${lng}`,aqi:"yes"});
      marker.setPopupContent(`<b>${esc(data.location.name)}, ${esc(data.location.country)}</b><br>${esc(data.current.condition.text)} · ${temp(data.current.temp_c,data.current.temp_f)}°${unit.toUpperCase()}<br>Humidity ${data.current.humidity}% · Wind ${Math.round(data.current.wind_kph)} km/h`);
      marker.openPopup();
    } catch(err) { marker.setPopupContent(esc(err.message)); }
  });
}
function updateMap(lat,lon,label) { if(!map)return; map.setView([lat,lon],8); if(marker)map.removeLayer(marker); marker=L.marker([lat,lon]).addTo(map).bindPopup(esc(label)).openPopup(); $("mapCaption").textContent=label; }
function setMapLayer(layer) {
  // WeatherAPI map tiles require a plan that includes the Map Tile API. Use overlays only
  // when this entitlement is available; otherwise the standard interactive map remains active.
  if(mapLayers[activeLayer])map.removeLayer(mapLayers[activeLayer]);
  activeLayer=layer;
  document.querySelectorAll("[data-layer]").forEach(b=>b.classList.toggle("active",b.dataset.layer===layer));
  if(!currentWeather)return;
  const tileNames={clouds:"cloud",precipitation:"precip",temperature:"temp"};
  const url=`https://api.weatherapi.com/v1/maptile/${tileNames[layer]}/{z}/{x}/{y}.png?key=${API_KEY}`;
  mapLayers[layer]=L.tileLayer(url,{opacity:.55});
  mapLayers[layer].on("tileerror",()=>{if(map.hasLayer(mapLayers[layer])){map.removeLayer(mapLayers[layer]);toast("Weather map overlays may not be enabled for this API plan.");}});
  mapLayers[layer].addTo(map);
}
function changeUnit() { unit=unit==="c"?"f":"c";localStorage.setItem("wf-unit",unit);$("unitLabel").textContent="°"+unit.toUpperCase();if(currentWeather){renderCurrent(currentWeather);renderHourly(currentWeather.forecast.forecastday);renderForecast(currentWeather.forecast.forecastday);} }
function useLocation() {
  if(!navigator.geolocation){toast("Location is not available in this browser.");return;}
  showStatus("Requesting your location…");
  navigator.geolocation.getCurrentPosition(pos=>fetchWeather(`${pos.coords.latitude},${pos.coords.longitude}`),err=>showStatus(err.code===1?"Location permission was denied. Search for a city instead.":"Could not determine your location.",true),{enableHighAccuracy:false,timeout:10000,maximumAge:300000});
}
els.search.addEventListener("click",()=>{els.suggestions.innerHTML="";fetchWeather(els.input.value);});
els.input.addEventListener("keydown",e=>{if(e.key==="Enter"){const first=els.suggestions.querySelector(".suggestion");if(first){els.input.value=first.dataset.query;els.suggestions.innerHTML="";}fetchWeather(els.input.value);}if(e.key==="Escape")els.suggestions.innerHTML="";});
els.input.addEventListener("input",()=>{const q=els.input.value.trim();$("clearSearch").hidden=!q;clearTimeout(suggestionTimer);if(q.length<2){els.suggestions.innerHTML="";return;}suggestionTimer=setTimeout(()=>fetchSuggestions(q),280);});
$("clearSearch").addEventListener("click",()=>{els.input.value="";els.suggestions.innerHTML="";$("clearSearch").hidden=true;els.input.focus();});
els.suggestions.addEventListener("click",e=>{const item=e.target.closest(".suggestion");if(!item)return;els.input.value=item.dataset.query;els.suggestions.innerHTML="";fetchWeather(item.dataset.query);});
els.suggestions.addEventListener("keydown",e=>{if(e.key==="Enter"&&e.target.classList.contains("suggestion")){els.input.value=e.target.dataset.query;els.suggestions.innerHTML="";fetchWeather(els.input.value);}});
document.addEventListener("click",e=>{if(!e.target.closest(".search-box"))els.suggestions.innerHTML="";});
els.favorite.addEventListener("click",toggleFavorite);
els.unitToggle.addEventListener("click",changeUnit);
els.themeToggle.addEventListener("click",()=>{document.body.classList.toggle("light");const light=document.body.classList.contains("light");localStorage.setItem("wf-theme",light?"light":"dark");els.themeToggle.innerHTML=light?'<i data-lucide="sun"></i>':'<i data-lucide="moon"></i>';if(currentWeather)applyTemperatureTheme(currentWeather.current.temp_c);refreshIcons();});
$("locationBtn").addEventListener("click",useLocation);
$("clearRecent").addEventListener("click",()=>{recents=[];localStorage.setItem("wf-recents","[]");renderChips();});
document.querySelectorAll("[data-layer]").forEach(b=>b.addEventListener("click",()=>setMapLayer(b.dataset.layer)));
document.addEventListener("click",e=>{const chip=e.target.closest("[data-city]");if(chip)fetchWeather(chip.dataset.city);});
if(localStorage.getItem("wf-theme")==="light")document.body.classList.add("light");
$("unitLabel").textContent="°"+unit.toUpperCase();
if(document.body.classList.contains("light"))els.themeToggle.innerHTML='<i data-lucide="sun"></i>';
renderChips();refreshIcons();
// The map is initialized after the dashboard becomes visible so Leaflet measures its container correctly.
