const $ = (id) => document.getElementById(id);
const state = { city: null, weather: null, saved: JSON.parse(localStorage.getItem("skycast-saved") || "[]"), history: JSON.parse(localStorage.getItem("skycast-history") || "[]") };

const weatherInfo = (code) => {
  if (code === 0) return ["Clear sky", "☀"];
  if ([1,2].includes(code)) return ["Mainly clear", "🌤"];
  if (code === 3) return ["Overcast", "☁"];
  if ([45,48].includes(code)) return ["Foggy", "🌫"];
  if ([51,53,55,56,57].includes(code)) return ["Drizzle", "🌦"];
  if ([61,63,65,66,67,80,81,82].includes(code)) return ["Rain", "🌧"];
  if ([71,73,75,77,85,86].includes(code)) return ["Snow", "❄"];
  if ([95,96,99].includes(code)) return ["Thunderstorm", "⛈"];
  return ["Mixed conditions", "🌥"];
};
const dayName = (date, options={weekday:"short"}) => new Date(date + "T12:00:00").toLocaleDateString(undefined, options);
const timeLabel = (iso) => new Date(iso).toLocaleTimeString([], {hour:"numeric", minute:"2-digit"});
const setStatus = (message, type="") => { $("status").textContent = message; $("status").className = "status " + type; };

async function findCity(name) {
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(name)}&count=1&language=en&format=json`;
  const res = await fetch(url);
  if (!res.ok) throw new Error("The location search service is unavailable. Please try again.");
  const data = await res.json();
  if (!data.results?.length) throw new Error("We couldn't find that city. Check the spelling and try again.");
  return data.results[0];
}
async function fetchWeather(city) {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${city.latitude}&longitude=${city.longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,cloud_cover,pressure_msl,wind_speed_10m&hourly=temperature_2m,precipitation_probability,weather_code,uv_index&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset&forecast_days=5&timezone=auto`;
  const res = await fetch(url);
  if (!res.ok) throw new Error("Weather data could not be loaded. Please try again.");
  return res.json();
}
async function loadCity(name) {
  if (!name.trim()) { setStatus("Please enter a city name before searching.", "error"); return; }
  $("searchButton").disabled = true; $("searchButton").textContent = "Loading";
  setStatus(`Looking up ${name.trim()}...`);
  try {
    const city = await findCity(name.trim());
    const weather = await fetchWeather(city);
    state.city = city; state.weather = weather;
    render(city, weather);
    state.history = [city.name, ...state.history.filter(x => x.toLowerCase() !== city.name.toLowerCase())].slice(0,6);
    localStorage.setItem("skycast-history", JSON.stringify(state.history));
    setStatus(`Weather updated for ${city.name}.`, "success");
    renderSaved();
  } catch (err) { setStatus(err.message || "A network problem occurred. Please try again.", "error"); }
  finally { $("searchButton").disabled = false; $("searchButton").textContent = "Search"; }
}
function render(city, w) {
  const c = w.current, d = w.daily, h = w.hourly;
  const [label, icon] = weatherInfo(c.weather_code);
  $("cityName").textContent = city.name;
  $("countryName").textContent = [city.admin1, city.country].filter(Boolean).join(", ");
  $("temperature").textContent = Math.round(c.temperature_2m);
  $("condition").textContent = label;
  $("currentIcon").textContent = icon;
  $("feelsLike").textContent = `${Math.round(c.apparent_temperature)}°C`;
  $("wind").textContent = `${Math.round(c.wind_speed_10m)} km/h`;
  $("humidity").textContent = `${c.relative_humidity_2m}%`;
  $("uv").textContent = h.uv_index?.[0] ?? "--";
  $("todayDate").textContent = new Date().toLocaleDateString([], {day:"numeric",month:"short"});
  $("pressure").textContent = `${Math.round(c.pressure_msl)} hPa`;
  $("cloudCover").textContent = `${c.cloud_cover}%`;
  $("cloudRing").textContent = `${c.cloud_cover}%`;
  $("rainChance").textContent = `${d.precipitation_probability_max?.[0] ?? 0}%`;
  $("rainRing").textContent = `${d.precipitation_probability_max?.[0] ?? 0}%`;
  $("rainNote").textContent = "Today's probability";
  $("visibility").textContent = "N/A";
  const sunrise = d.sunrise?.[0], sunset = d.sunset?.[0];
  $("sunrise").textContent = sunrise ? timeLabel(sunrise) : "--:--";
  $("sunset").textContent = sunset ? timeLabel(sunset) : "--:--";
  if (sunrise && sunset) {
    const mins = (new Date(sunset)-new Date(sunrise))/60000;
    $("daylight").textContent = `${Math.floor(mins/60)}h ${Math.round(mins%60)}m`;
  }
  renderHourly(h); renderDaily(d); drawChart(h);
  const alerts = [];
  if ((d.precipitation_probability_max?.[0] ?? 0) >= 60) alerts.push("Rain is likely today. Consider carrying an umbrella.");
  if (c.wind_speed_10m >= 35) alerts.push("Wind speeds are elevated. Take care outdoors.");
  if (c.temperature_2m >= 38) alerts.push("High temperatures expected. Stay hydrated and limit prolonged sun exposure.");
  if ([95,96,99].includes(c.weather_code)) alerts.push("Thunderstorm conditions are currently reported. Check local advisories.");
  $("weatherAlert").querySelector("p").textContent = alerts[0] || "No major weather signals detected in the current forecast. Check local advisories for official warnings.";
  $("chartUpdated").textContent = `Local time · ${timeLabel(c.time)}`;
}
function renderHourly(h) {
  const now = new Date(); let start = h.time.findIndex(t => new Date(t) >= now); if (start < 0) start = 0;
  const indices = Array.from({length:8},(_,i)=>start+i*3).filter(i=>i<h.time.length);
  $("hourlyForecast").innerHTML = indices.map(i => {
    const [label,icon] = weatherInfo(h.weather_code[i]);
    return `<article class="hour-card"><span class="time">${i===start?"NOW":timeLabel(h.time[i])}</span><div class="icon">${icon}</div><b>${Math.round(h.temperature_2m[i])}°</b><small>${label}</small></article>`;
  }).join("");
}
function renderDaily(d) {
  $("dailyForecast").innerHTML = d.time.map((date,i) => {
    const [label,icon] = weatherInfo(d.weather_code[i]);
    return `<div class="day-row"><div class="day-name"><b>${i===0?"Today":dayName(date,{weekday:"long"})}</b><small>${dayName(date,{day:"numeric",month:"short"})}</small></div><div class="day-icon">${icon}</div><div class="day-condition">${label}</div><div class="day-temps">${Math.round(d.temperature_2m_max[i])}° <span>${Math.round(d.temperature_2m_min[i])}°</span></div></div>`;
  }).join("");
}
function drawChart(h) {
  const canvas = $("temperatureChart"), rect = canvas.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
  canvas.width = Math.max(300,rect.width)*dpr; canvas.height = 180*dpr;
  const ctx = canvas.getContext("2d"); ctx.scale(dpr,dpr);
  const width = Math.max(300,rect.width), height = 180, pad = {l:12,r:12,t:18,b:24};
  const now = new Date(); let start = h.time.findIndex(t=>new Date(t)>=now); if(start<0)start=0;
  const vals = h.temperature_2m.slice(start,start+24); if(!vals.length)return;
  const min = Math.floor(Math.min(...vals)-2), max = Math.ceil(Math.max(...vals)+2);
  const x = i => pad.l + i/(Math.max(1,vals.length-1))*(width-pad.l-pad.r);
  const y = v => pad.t+(max-v)/(max-min)*(height-pad.t-pad.b);
  ctx.strokeStyle = getComputedStyle(document.body).getPropertyValue("--line"); ctx.lineWidth=1;
  for(let j=0;j<4;j++){const yy=pad.t+j*(height-pad.t-pad.b)/3;ctx.beginPath();ctx.moveTo(pad.l,yy);ctx.lineTo(width-pad.r,yy);ctx.stroke();}
  const pts=vals.map((v,i)=>[x(i),y(v)]);
  const grad=ctx.createLinearGradient(0,pad.t,0,height);grad.addColorStop(0,"rgba(240,68,82,.34)");grad.addColorStop(1,"rgba(240,68,82,0)");
  ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p));ctx.lineTo(pts.at(-1)[0],height-pad.b);ctx.lineTo(pts[0][0],height-pad.b);ctx.closePath();ctx.fillStyle=grad;ctx.fill();
  ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p));ctx.strokeStyle="#f04452";ctx.lineWidth=3;ctx.lineJoin="round";ctx.lineCap="round";ctx.stroke();
  pts.forEach((p,i)=>{if(i%5===0){ctx.fillStyle="#f5f7fb";ctx.beginPath();ctx.arc(p[0],p[1],3,0,Math.PI*2);ctx.fill();}});
  $("tempRange").textContent = `${min}° — ${max}°C`;
}
function renderSaved() {
  $("savedCities").innerHTML = state.saved.length ? state.saved.map((city,i)=>`<div class="saved-city"><span data-city="${encodeURIComponent(city)}">⌖ &nbsp;${city}</span><button data-remove="${i}" aria-label="Remove ${city}">×</button></div>`).join("") : '<p class="muted small">Save places you want to track.</p>';
}
$("searchForm").addEventListener("submit",e=>{e.preventDefault();loadCity($("cityInput").value);});
$("addCurrentCity").addEventListener("click",()=>{
  if(!state.city){setStatus("Search for a city first, then save it.","error");return;}
  if(!state.saved.some(x=>x.toLowerCase()===state.city.name.toLowerCase()))state.saved.push(state.city.name);
  localStorage.setItem("skycast-saved",JSON.stringify(state.saved));renderSaved();setStatus(`${state.city.name} added to saved cities.`,"success");
});
$("savedCities").addEventListener("click",e=>{
  const target=e.target.closest("[data-city]"); const remove=e.target.closest("[data-remove]");
  if(target)loadCity(decodeURIComponent(target.dataset.city));
  if(remove){state.saved.splice(Number(remove.dataset.remove),1);localStorage.setItem("skycast-saved",JSON.stringify(state.saved));renderSaved();}
});
$("themeToggle").addEventListener("click",()=>{document.body.classList.toggle("light");localStorage.setItem("skycast-theme",document.body.classList.contains("light")?"light":"dark");if(state.weather)drawChart(state.weather.hourly);});
$("menuToggle").addEventListener("click",()=>$("sidebar").classList.toggle("open"));
document.querySelectorAll(".nav-link").forEach(a=>a.addEventListener("click",()=>{document.querySelectorAll(".nav-link").forEach(x=>x.classList.remove("active"));a.classList.add("active");$("sidebar").classList.remove("open");}));
window.addEventListener("resize",()=>{if(state.weather)drawChart(state.weather.hourly);});
if(localStorage.getItem("skycast-theme")==="light")document.body.classList.add("light");
renderSaved();
const lastCity=state.history[0]||"Solapur";
loadCity(lastCity);
