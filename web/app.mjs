import { maxSkylineBytes, readSkyline, sameSite, ridgeAt } from "./skyline.mjs";
import { localFormatter } from "./local-time.mjs";
import { highestDark, light, localInstant, parsePlan, planFragment } from "./plan.mjs";
import { config } from "./config.mjs";
import {
  parseAngle,
  sexagesimal,
  validateObserver,
  equatorialToHorizontal,
  horizontalToEquatorial,
  angularSeparation,
  nextTransit,
  visibility,
  horizonCrossings,
  parseWallTime,
  wallTime,
  convertCsv,
  csvExport,
} from "./model.mjs";
const $ = (id) => document.getElementById(id),
  key = "coolcode:skygeometry:location";
let current = null,
  points = [],
  batch = [],
  activeDemo = null, importedName = "", plotWidth = 680,
  oldZone = "UTC",
  oldUnits = "hours";
function element(tag, text) {
  const e = document.createElement(tag);
  if (text !== undefined) e.textContent = text;
  return e;
}
function message(text, error = false) {
  $("status").textContent = text;
  $("status").classList.toggle("error", error);
}
const fmt = (date, options = {}) =>
  localFormatter("en-CA", {
    timeZone: current?.timeZone || $("zone").value,
    month:"short", day:"numeric", year:"numeric", hour:"numeric", minute:"2-digit", timeZoneName:"shortOffset",
    ...options,
  }).format(new Date(date));
const precise = (n) => n == null ? "Undefined" : `${n.toFixed(3)}°`;
const compass = (az) =>
  [
    "N",
    "NNE",
    "NE",
    "ENE",
    "E",
    "ESE",
    "SE",
    "SSE",
    "S",
    "SSW",
    "SW",
    "WSW",
    "W",
    "WNW",
    "NW",
    "NNW",
  ][Math.round(az / 22.5) % 16];
function setInstant(instant, zone) {
  const { local, fold } = localInstant(instant, zone);
  $("date").value = local;
  $("fold").value = fold;
  $("zone").value = zone;
  oldZone = zone;
}
function zoneChange(next) {
  let instant;
  try {
    instant = parseWallTime($("date").value, oldZone, $("fold").value).date;
  } catch {
    instant = new Date();
  }
  $("zone").value = next;
  try {
    setInstant(instant, next);
  } catch {
    message("Enter a valid IANA time zone.", true);
  }
}
function location(index) {
  const p = config.locations[index];
  if (!p) return;
  $("latitude").value = p.latitude;
  $("longitude").value = p.longitude;
  zoneChange(p.timeZone);
}
function setTarget(index) {
  const p = config.targets[index];
  if (!p) return;
  if (oldUnits === "degrees") {
    try { $("ra2").value = sexagesimal(parseAngle($("ra2").value,"ra","degrees")); }
    catch { /* Let the visitor finish incomplete input. */ }
  }
  $("coord1").value = p.ra;
  $("coord2").value = p.dec;
  $("ra-unit").value = "hours";
  oldUnits = "hours";
  $("epoch").value = p.epoch;
}
function collect() {
  const latitude = Number($("latitude").value),
    longitude = Number($("longitude").value);
  if (!$("latitude").value || !$("longitude").value)
    throw new Error("Enter latitude and longitude.");
  validateObserver(latitude, longitude);
  const timeZone = $("zone").value.trim(),
    { date, ambiguous } = parseWallTime(
      $("date").value,
      timeZone,
      $("fold").value,
    ),
    epoch = $("epoch").value,
    refraction = $("refraction").checked;
  let ra,
    dec,
    options = { latitude, longitude, date, epoch, refraction };
  if ($("direction").value === "forward") {
    ra = parseAngle($("coord1").value, "ra", $("ra-unit").value);
    dec = parseAngle($("coord2").value, "dec");
  } else
    ({ ra, dec } = horizontalToEquatorial({
      ...options,
      altitude: parseAngle($("coord1").value, "alt"),
      azimuth: parseAngle($("coord2").value, "az"),
    }));
  return { ...options, ra, dec, timeZone, ambiguous };
}
function addDetail(name, value) {
  $("details").append(element("dt", name), element("dd", value));
}
function selectedPlace() {
  return config.locations.find(p => p.latitude===Number($("latitude").value) &&
    p.longitude===Number($("longitude").value) && p.timeZone===$("zone").value.trim());
}
function targetName() {
  return $("direction").value==="reverse" ? "Direction from the horizon" :
    config.targets[$("target").value]?.name || importedName || "Custom coordinates";
}
function warning(text) {
  $("notice").textContent=text;
  $("notice").hidden=!text;
}
function invalidateBatch() {
  batch=[];
  $("csv-table").hidden=true;
  $("csv-download").hidden=true;
  $("csv-status").textContent="";
}
let profile = null, ridges = [], skylineError = "", selection = 0;

function refreshTerrain() {
  const ready = $("notice").hidden;
  const matched = ready && sameSite(profile, current);
  ridges = matched ? points.map(p => ridgeAt(profile.angles, p.azimuth)) : [];
  $("ridge-key").hidden = $("terrain-reading").hidden = !matched;
  $("use-site").hidden = !profile || matched;
  $("remove-skyline").hidden = !profile;
  $("load-skyline").textContent = profile ? "Replace skyline" : "Load skyline JSON";
  $("get-skyline").hidden = Boolean(profile);
  const info = $("terrain-info");
  const place = matched && profile.name ? profile.name : current?.label;
  if (place) $("plot-place").textContent = place + " · 24 hours";
  if (!profile) {
    info.textContent = skylineError || "Could a ridge block your view? Compare a Sun Ledger skyline here. The file stays on this device.";
    return;
  }
  const site = profile.latitude + "°, " + profile.longitude + "°";
  if (!matched) {
    info.textContent = "Skyline paused. " + (ready ? "The coordinates differ. " : "Calculate again or choose the file’s location. ") +
      "Use " + site + " to keep the start time and compare terrain.";
    return;
  }
  info.textContent = profile.model + " terrain · " + profile.angles.length + " bearings at " + site +
    (profile.retrieved ? " · " + profile.retrieved : "") +
    ". Heights between bearings are estimated. Nearby trees and buildings may be missing. Rise and set times use the level horizon." +
    (profile.model === "PVGIS" ? " © European Union, Joint Research Centre." : " Mapzen Terrain Tiles on AWS.");
}

function terrainReading(index) {
  if (!ridges.length) return "";
  const p = points[index], ridge = ridges[index];
  const next = $("next-ridge");
  next.hidden = true;
  let answer, heights = "";
  if (ridge === null) {
    answer = "No compass direction at this point.";
  } else {
    const gap = p.altitude - ridge;
    answer = Math.abs(gap) < .005 ? "At the estimated ridge line" :
      Math.abs(gap).toFixed(2) + "° " + (gap > 0 ? "above" : "below") + " the estimated ridge";
    heights = "Target " + p.altitude.toFixed(2) + "° · Terrain " + ridge.toFixed(2) + "° relative to level.";
    if (gap <= 0) {
      const i = points.findIndex((q,j) => j > index && ridges[j] !== null && q.altitude > ridges[j]);
      if (i >= 0) {
        next.hidden = false;
        next.textContent = "Next point above the ridge · " + fmt(points[i].date, {year:undefined});
        next.onclick = () => { inspect(i); $("cursor").focus({preventScroll:true}); };
      }
    }
  }
  $("ridge-answer").textContent = answer;
  $("ridge-heights").textContent = heights;
  return ". " + answer + ". " + heights;
}

function replaceSkyline(next, error = "") {
  profile = next;
  skylineError = error;
  // A reload after removal must not restore a link's original profile.
  const url = new URL(window.location.href);
  const params = new URLSearchParams(url.hash.slice(1));
  if (params.has("skyline")) {
    params.delete("skyline");
    url.hash = params;
    history.replaceState(null, "", url);
  }
  refreshTerrain();
  if (points.length) { drawChart(); cursor(); }
}

$("load-skyline").onclick = () => $("skyline-file").click();
$("skyline-file").onchange = async e => {
  const file = e.target.files[0];
  if (!file) return;
  const id = ++selection;
  e.target.value = "";
  try {
    if (file.size > maxSkylineBytes) throw Error("Skyline files must be 64 KiB or smaller.");
    const parsed = readSkyline(await file.text());
    if (selection === id) replaceSkyline(parsed);
  } catch (e) {
    if (selection === id) replaceSkyline(null, e.message);
  }
};
$("remove-skyline").onclick = () => {
  selection++;
  replaceSkyline(null);
  $("load-skyline").focus();
};
$("use-site").onclick = () => {
  clearDemo();
  $("latitude").value = profile.latitude;
  $("longitude").value = profile.longitude;
  $("place").value = "custom";
  zoneChange(profile.timeZone);
  if (calculate()) $("chart-title").focus();
};

function pending() {
  warning("Settings changed. Calculate again to update the chart and conversion.");
  if (ridges.length) { refreshTerrain(); drawChart(); cursor(); }
  $("download-curve").disabled=true;
  $("include-site").checked=false;
  $("night").removeAttribute("href");
  $("night-note").textContent="Calculate again to update the link.";
  $("separation-result").textContent="";
  invalidateBatch();
}
function calculate() {
  try {
    const options = collect(),
      h = equatorialToHorizontal(options),
      curve = visibility(options),
      transit = nextTransit(options),
      crossings = horizonCrossings(options, curve);
    current = options;
    warning("");
    $("download-curve").disabled=false;
    $("separation-result").textContent="";
    invalidateBatch();
    const place=selectedPlace();
    current.label = place?.name || options.latitude+"°, "+options.longitude+"°";
    $("chart-title").textContent=targetName();
    $("demo-note").hidden=!activeDemo;
    $("demo-note").textContent=activeDemo?.hint || "";
    for(const a of $("demos").children) a.setAttribute("aria-current",String(a.hash==="#demo="+activeDemo?.id));
    $("plot-range").textContent=fmt(options.date)+" to "+fmt(curve.at(-1).date)+" · "+options.timeZone+(options.refraction?" · Standard refraction":" · Geometric heights");
    $("consent-row").hidden=Boolean(place);
    $("include-site").checked=false;
    points = curve;
    const forward = $("direction").value === "forward";
    $("result1-label").textContent = forward ? "Altitude" : "Right ascension";
    $("result2-label").textContent = forward ? "Azimuth" : "Declination";
    $("result1").textContent = forward
      ? precise(h.altitude)
      : sexagesimal(options.ra);
    $("result2").textContent = forward
      ? h.azimuthDefined
        ? precise(h.azimuth)
        : "Undefined"
      : sexagesimal(options.dec, "dec");
    $("result1-note").textContent = forward
      ? options.refraction
        ? "Approximate apparent altitude"
        : "Geometric, without refraction"
      : `${options.ra.toFixed(7)} hours · ${(options.ra * 15).toFixed(6)}°`;
    $("result2-note").textContent = forward
      ? h.azimuthDefined
        ? `${compass(h.azimuth)} · clockwise from north`
        : "At the zenith/nadir, azimuth is undefined"
      : `${options.dec.toFixed(7)}°`;
    $("visibility").textContent =
      h.altitude >= 0 ? "Above level horizon" : "Below level horizon";
    $("instant").textContent =
      `${fmt(options.date)} (${options.timeZone}) · ${options.date.toISOString().replace("T", " ").replace(".000Z", " UTC")}`;
    $("details").replaceChildren();
    addDetail("Local apparent sidereal time", sexagesimal(h.lst));
    addDetail(
      "Hour angle",
      `${h.hourAngle.toFixed(5)} h (${h.hourAngle < 0 ? "east of" : "west of"} meridian)`,
    );
    addDetail(
      "Equator-of-date position",
      `${sexagesimal(h.raOfDate)} RA / ${sexagesimal(h.decOfDate, "dec")} Dec`,
    );
    addDetail(
      "Next upper transit",
      transit
        ? `${fmt(transit)} (${options.timeZone})`
        : "Not uniquely defined at the celestial/geographic pole",
    );
    $("precision").textContent =
      `${options.epoch === "J2000" ? "J2000 precession and nutation are included." : "Coordinates use the true equator of the observation date."} Fixed direction: no proper motion, parallax or aberration. ${options.refraction ? "Standard refraction is approximate, especially close to the horizon." : "Atmospheric refraction is off."}`;
    refreshTerrain();
    drawChart();
    $("events").replaceChildren(
      ...crossings.map((e) => element("span", `${e.kind}: ${fmt(e.date)}`)),
    );
    if (!crossings.length)
      $("events").append(
        element(
          "span",
          curve.every((p) => p.altitude >= 0)
            ? "All sampled positions are above the level horizon"
            : curve.every((p) => p.altitude < 0)
              ? "All sampled positions are below the level horizon"
              : "No sampled horizon crossing",
        ),
      );
    const high=highestDark(points);
    $("high").disabled=high<0;
    $("high").onclick=()=>inspect(high);
    $("low").onclick=()=>inspect(points.reduce((low,p,i)=>p.altitude<points[low].altitude?i:low,0));
    $("start").onclick=()=>inspect(0);
    const dark=points.some(p=>p.sunAltitude<=-18);
    $("dark-summary").textContent=(high>=0
      ? "Highest sample in astronomical darkness · "+points[high].altitude.toFixed(1)+"° at "+fmt(points[high].date)+"."
      : dark ? "No sample puts the target above the horizon during astronomical darkness."
             : "No sample reaches astronomical darkness here.")+
      " Samples are "+config.plotStepMinutes+" minutes apart. Darkness means the Sun’s centre is at least 18° below the horizon. Moonlight, weather and obstructions can still matter.";
    $("cursor").max = points.length - 1;
    $("cursor").value = 0;
    cursor();
    $("curve-table").replaceChildren();
    const start = Date.parse(points[0].date);
    for (const [p, i] of points.map((p, i) => [p, i])) {
      if (
        i !== 0 &&
        i !== points.length - 1 &&
        Math.floor((Date.parse(p.date) - start) / 3600000) ===
          Math.floor((Date.parse(points[i - 1].date) - start) / 3600000)
      )
        continue;
      const row = element("tr");
      row.append(
        element("td", fmt(p.date)),
        element("td", precise(p.altitude)),
        element("td", precise(p.azimuth)),
        element("td", precise(p.sunAltitude)),
      );
      $("curve-table").append(row);
    }
    message(
      `Calculated locally.${options.ambiguous ? ` This local time occurs twice; using the ${$("fold").value === "later" ? "second" : "first"} occurrence.` : ""}`,
    );
    return true;
  } catch (e) {
    pending();
    warning(e.message+" The previous results, if any, are unchanged.");
    message(e.message, true);
    return false;
  }
}
function svg(tag, attrs = {}, text) {
  const el = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  if (text !== undefined) el.textContent = text;
  return el;
}
function drawChart() {
  const width = plotWidth = Math.max(275,Math.round($("chart").clientWidth)),
    height = 270,
    left = 42,
    right = 18,
    top = 16,
    bottom = 35,
    w = width - left - right,
    h = height - top - bottom,
    x = (i) =>
      left +
      ((Date.parse(points[i].date) - Date.parse(points[0].date)) / 86400000) *
        w,
    y = (a) => top + ((90 - a) / 180) * h;
  const chart = svg("svg", {
    viewBox: `0 0 ${width} ${height}`,
    role: "presentation",
  });
  for (let i = 0; i < points.length - 1; i++) {
    const start=i, alt=points[i].sunAltitude;
    while(i+1<points.length-1 && light(points[i+1].sunAltitude)===light(alt))i++;
    chart.append(
      svg("rect", {
        x: x(start),
        y: top,
        width: x(i + 1) - x(start) + 0.2,
        height: h,
        fill: alt <= -18 ? "#120f27" : alt < 0 ? "#66456f" : "#985b4b",
      }),
    );
  }
  chart.append(svg("rect",{x:left,y:y(0),width:w,height:h/2,fill:"#090611",opacity:.44}));
  for (const alt of [-90, -45, 0, 45, 90]) {
    chart.append(
      svg("line", {
        x1: left,
        y1: y(alt),
        x2: width - right,
        y2: y(alt),
        stroke: alt === 0 ? "#fff1da" : "#a98cb0",
        "stroke-width": alt === 0 ? 1.4 : 0.6,
      }),
      svg(
        "text",
        { x: left - 8, y: y(alt) + 4, "text-anchor": "end" },
        `${alt}°`,
      ),
    );
  }
  if (ridges.length) {
    const d = ridges.map((alt, i) => alt === null ? "" :
      (i && ridges[i - 1] !== null ? "L" : "M") + x(i).toFixed(2) + " " + y(alt).toFixed(2)
    ).join(" ");
    chart.append(svg("path", { id:"ridge-line", d, fill:"none", stroke:"#79f6ee",
      "stroke-width":2, "stroke-dasharray":"5 3" }));
  }
  const ticks=width<430?2:4;
  for (let i = 0; i <= ticks; i++) {
    const index = Math.round((i * (points.length - 1)) / ticks),
      label = localFormatter("en-GB", {
        timeZone: current.timeZone,
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23",
      }).format(new Date(points[index].date));
    chart.append(
      svg(
        "text",
        {
          x: x(index),
          y: height - 10,
          "text-anchor": i === 0 ? "start" : i === ticks ? "end" : "middle",
        },
        label,
      ),
    );
  }
  chart.append(
    svg("path", {
      d: points
        .map(
          (p, i) =>
            `${i ? "L" : "M"}${x(i).toFixed(2)} ${y(p.altitude).toFixed(2)}`,
        )
        .join(" "),
      fill: "none",
      stroke: "#ffe49a",
      "stroke-width": 2.5,
    }),
    svg("line", {
      id: "chart-cursor",
      x1: left,
      x2: left,
      y1: top,
      y2: height - bottom,
      stroke: "#ffd397",
      "stroke-width": 1,
      "stroke-dasharray": "4 3",
    }),
    svg("circle", {
      id: "chart-point",
      cx: left,
      cy: y(points[0].altitude),
      r: 6,
      fill: "#fff4cc", stroke:"#190c23", "stroke-width":2,
    }),
  );
  $("chart").replaceChildren(chart);
  $("chart").setAttribute(
    "aria-label",
    `Target altitude for 24 hours from ${fmt(current.date)} in ${current.timeZone}. ` +
      (ridges.length ? "The dashed line shows estimated terrain in the target’s direction. " : "") +
      "Use the slider to inspect each sample.",
  );
}
function inspect(i) {
  $("cursor").value=i;
  cursor();
}
function updateLink() {
  const link=$("night"), base="https://coolcode.ca/nightfinder/";
  if (!current || !$("notice").hidden) return;
  const allowed=$("consent-row").hidden || $("include-site").checked;
  link.href=base+(allowed?planFragment(current,points[Number($("cursor").value)].date,targetName()):"");
  link.textContent=allowed?"Plan this moment in Nightfinder →":"Open Nightfinder without my settings →";
  $("night-note").textContent=allowed
    ? "The link includes this location, the selected time and the fixed target in J2000. Nightfinder uses its own observing settings."
    : "Custom coordinates stay here unless you include them. Anyone with the link can read included values.";
}
function cursor() {
  if (!points.length) return;
  const index=Number($("cursor").value), p=points[index];
  const time=localFormatter("en-CA",{timeZone:current.timeZone,month:"short",day:"numeric",hour:"numeric",minute:"2-digit",timeZoneName:"shortOffset"}).format(new Date(p.date));
  const bearing=p.azimuth===null?"Bearing undefined":p.azimuth.toFixed(1)+"° "+compass(p.azimuth);
  const label=time+" · "+light(p.sunAltitude)+" · "+
    (ridges.length ? "" : Math.abs(p.altitude).toFixed(1)+"° "+(p.altitude<0?"below":"above")+" the level horizon · ")+bearing;
  $("cursor-value").textContent=label;
  $("cursor").setAttribute("aria-valuetext",label + terrainReading(index));
  const x=42+((Date.parse(p.date)-Date.parse(points[0].date))/86400000)*(plotWidth-60),
        y=16+((90-p.altitude)/180)*219;
  $("chart-cursor")?.setAttribute("x1",x);
  $("chart-cursor")?.setAttribute("x2",x);
  $("chart-point")?.setAttribute("cx",x);
  $("chart-point")?.setAttribute("cy",y);
  updateLink();
}
$("include-site").onchange=updateLink;
$("chart").addEventListener("click",e=>{
  if(!points.length)return;
  const rect=$("chart").firstElementChild.getBoundingClientRect();
  const fraction=((e.clientX-rect.left)*plotWidth/rect.width-42)/(plotWidth-60);
  const ms=Date.parse(points[0].date)+fraction*86400000;
  inspect(points.reduce((best,p,i)=>Math.abs(Date.parse(p.date)-ms)<Math.abs(Date.parse(points[best].date)-ms)?i:best,0));
});
new ResizeObserver(()=>{
  if(points.length && plotWidth!==Math.max(275,Math.round($("chart").clientWidth))){
    drawChart();
    cursor();
  }
}).observe($("chart"));
function download(text, name, type = "text/csv;charset=utf-8") {
  const url = URL.createObjectURL(new Blob([text], { type })),
    a = element("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
$("batch-limit").textContent =
  `Up to ${config.maxCsvRows.toLocaleString()} rows, ${config.maxCsvBytes.toLocaleString()} UTF-8 bytes.`;
$("csv").maxLength = config.maxCsvBytes;
$("place").append(element("option", "Custom location"));
$("place").firstChild.value = "custom";
config.locations.forEach((p, i) => {
  const option = element("option", p.name);
  option.value = i;
  $("place").append(option);
});
$("target").append(element("option", "Custom coordinates"));
$("target").firstChild.value = "custom";
config.targets.forEach((p, i) => {
  const option = element("option", p.name);
  option.value = i;
  $("target").append(option);
});
$("place").value = "0";
$("target").value = "0";
$("zone").value = "UTC";
$("date").value = wallTime(new Date(), "UTC");
location(0);
setTarget(0);
try {
  const saved = JSON.parse(localStorage.getItem(key));
  if (saved) {
    validateObserver(saved.latitude, saved.longitude);
    new Intl.DateTimeFormat("en", { timeZone: saved.timeZone });
    $("latitude").value = saved.latitude;
    $("longitude").value = saved.longitude;
    $("place").value = "custom";
    zoneChange(saved.timeZone);
    $("forget").hidden = false;
  }
} catch {
  /* Invalid/blocked storage leaves defaults intact. */
}
$("calculate-form").addEventListener("submit", (e) => {
  e.preventDefault();
  if(calculate()) $($("direction").value==="reverse"?"results-title":"chart-title").focus();
});
$("place").onchange = () => location(Number($("place").value));
for (const id of ["latitude", "longitude"])
  $(id).addEventListener("input", () => {
    $("place").value = "custom";
  });
$("target").onchange = () => setTarget(Number($("target").value));
for (const id of ["coord1", "coord2"])
  $(id).addEventListener("input", () => {
    $("target").value = "custom";
  });
$("zone").onchange = () => zoneChange($("zone").value.trim());
$("now").onclick = () => {
  try {
    setInstant(new Date(), $("zone").value);
    clearDemo();
    calculate();
  } catch {
    message("Enter a valid time zone first.", true);
  }
};
$("cursor").oninput = cursor;
$("ra-unit").onchange = () => {
  const next = $("ra-unit").value;
  for (const id of $("direction").value === "forward"
    ? ["coord1", "ra2"]
    : ["ra2"])
    try {
      const ra = parseAngle($(id).value, "ra", oldUnits);
      $(id).value = next === "hours" ? sexagesimal(ra) : (ra * 15).toFixed(6);
    } catch {
      /* Keep incomplete input for correction. */
    }
  oldUnits = next;
};
$("direction").onchange = () => {
  const forward = $("direction").value === "forward";
  $("coord1-label").textContent = forward ? "Right ascension" : "Altitude °";
  $("coord2-label").textContent = forward ? "Declination °" : "Azimuth °";
  $("target-control").hidden = !forward;
  $("target").value="custom";
  if (current) {
    const h = equatorialToHorizontal(current);
    $("coord1").value = forward
      ? $("ra-unit").value === "hours"
        ? sexagesimal(current.ra)
        : (current.ra * 15).toFixed(6)
      : h.altitude.toFixed(6);
    $("coord2").value = forward
      ? sexagesimal(current.dec, "dec")
      : h.azimuth.toFixed(6);
  } else {
    $("coord1").value = forward ? "00:42:44.3" : "30";
    $("coord2").value = forward ? "+41:16:09" : "180";
  }
};
$("locate").onclick = () => {
  if (!navigator.geolocation) {
    message(
      "This browser does not support geolocation. Enter coordinates instead.",
      true,
    );
    return;
  }
  message("Waiting for location permission…");
  navigator.geolocation.getCurrentPosition(
    (p) => {
      $("latitude").value = p.coords.latitude.toFixed(6);
      $("longitude").value = p.coords.longitude.toFixed(6);
      $("place").value = "custom";
      clearDemo();
      pending();
      message("Location filled. Check the time zone, then calculate.");
    },
    () =>
      message(
        "Location unavailable or permission declined. You can enter coordinates manually.",
        true,
      ),
    { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 },
  );
};
$("remember").onclick = () => {
  try {
    const latitude = Number($("latitude").value),
      longitude = Number($("longitude").value),
      timeZone = $("zone").value.trim();
    if (!$("latitude").value || !$("longitude").value)
      throw new Error("Enter a location first.");
    validateObserver(latitude, longitude);
    new Intl.DateTimeFormat("en", { timeZone });
    localStorage.setItem(
      key,
      JSON.stringify({ latitude, longitude, timeZone }),
    );
    $("forget").hidden = false;
    message(
      "Location saved in this browser only. Targets and CSVs are not saved.",
    );
  } catch (e) {
    message(`Could not save location: ${e.message}`, true);
  }
};
$("forget").onclick = () => {
  try {
    localStorage.removeItem(key);
    $("forget").hidden = true;
    message("Saved location removed.");
  } catch {
    message("Browser storage is unavailable.", true);
  }
};
$("separation-form").onsubmit = (e) => {
  e.preventDefault();
  try {
    if ((!current || !$("notice").hidden) && !calculate()) throw new Error("Calculate the first target first.");
    const ra = parseAngle($("ra2").value, "ra", $("ra-unit").value),
      dec = parseAngle($("dec2").value),
      sep = angularSeparation(current.ra, current.dec, ra, dec);
    $("separation-result").textContent =
      `${sep.toFixed(5)}° · ${(sep * 60).toFixed(3)} arcminutes · ${(sep * 3600).toFixed(1)} arcseconds`;
  } catch (e) {
    $("separation-result").textContent = e.message;
  }
};
$("csv-example").onclick = () => {
  $("csv").value = [
    "name,ra,dec",
    ...config.targets.filter(t=>t.epoch==="J2000").map((t) => `"${t.name.replaceAll('"','""')}",${t.ra},${t.dec}`),
  ].join("\n");
  $("ra-unit").value = "hours";
  $("ra-unit").dispatchEvent(new Event("change"));
  if ($("epoch").value !== "J2000") $("target").value="custom";
  $("epoch").value = "J2000";
  clearDemo();
  pending();
  $("csv-status").textContent =
    "Examples use J2000 and hours; those settings have been selected.";
};
$("csv-convert").onclick = () => {
  batch = [];
  $("csv-download").hidden = true;
  $("csv-table").hidden = true;
  try {
    if (!calculate())
      throw new Error("Correct the viewpoint and target above first.");
    batch = convertCsv($("csv").value, current, $("ra-unit").value);
    $("csv-results").replaceChildren();
    for (const r of batch.slice(0, 100)) {
      const row = element("tr");
      row.append(
        element("td", r.name || `Row ${r.line}`),
        element("td", r.error ? "—" : precise(r.altitude)),
        element("td", r.error ? "—" : precise(r.azimuth)),
        element("td", r.error || "Converted"),
      );
      $("csv-results").append(row);
    }
    $("csv-table").hidden = false;
    $("csv-download").hidden = !batch.length;
    const errors = batch.filter((r) => r.error).length;
    $("csv-status").textContent =
      `${batch.length - errors} converted, ${errors} errors · ${current.date.toISOString()} · ${current.epoch}. ${batch.length > 100 ? "Preview shows the first 100 rows; download includes all rows." : ""}`;
  } catch (e) {
    $("csv-status").textContent = e.message;
  }
};
$("csv-download").onclick = () =>
  download(csvExport(batch), "skygeometry-targets.csv");
$("csv-clear").onclick = () => {
  $("csv").value = "";
  batch = [];
  $("csv-results").replaceChildren();
  $("csv-table").hidden = true;
  $("csv-download").hidden = true;
  $("csv-status").textContent = "Target list cleared.";
};
$("download-curve").onclick = () => {
  if (!current) return;
  const lines = [
    "utc,altitude_deg,azimuth_deg,sun_altitude_deg",
    ...points.map((p) =>
      [p.date, p.altitude, p.azimuth, p.sunAltitude].join(","),
    ),
  ];
  download(lines.join("\r\n"), "skygeometry-24-hours.csv");
};

function clearDemo(){
  activeDemo=null;
  $("demo-note").hidden=true;
  $("second").value="";
  for(const a of $("demos").children)a.removeAttribute("aria-current");
  if (/^#(?:demo|lat)=/.test(window.location.hash))
    history.replaceState(null,"",window.location.pathname+window.location.search);
}
$("calculate-form").addEventListener("input",e=>{
  clearDemo();
  if(["coord1","coord2","target","epoch","direction"].includes(e.target.id)) importedName="";
  if(e.target.id==="epoch") $("target").value="custom";
  pending();
});
$("calculate-form").addEventListener("change",()=>calculate());
$("csv").addEventListener("input",invalidateBatch);
for(const id of ["ra2","dec2"])$(id).addEventListener("input",()=>{
  $("second").value="";
  $("separation-result").textContent="";
});
config.targets.forEach((t,i)=>{
  const opt=element("option",t.name);
  opt.value=i;
  $("second").append(opt);
});
$("second").onchange=()=>{
  $("separation-result").textContent="";
  if($("second").value==="")return;
  const t=config.targets[Number($("second").value)];
  if(t.epoch!==$("epoch").value){
    $("second").value="";
    $("separation-result").textContent="Choose a target in the same equatorial system or enter coordinates in the selected system.";
    return;
  }
  $("ra2").value=$("ra-unit").value==="hours"?t.ra:(parseAngle(t.ra,"ra")*15).toFixed(9);
  $("dec2").value=t.dec;
  $("separation-form").requestSubmit();
};
for(const d of config.demos){
  const link=element("a",d.label);
  link.href="#demo="+d.id;
  link.onclick=()=>{if(window.location.hash===link.hash)loadLink(true);};
  $("demos").append(link);
}
function loadLink(focus=false){
  const params=new URLSearchParams(window.location.hash.slice(1));
  if(!params.has("demo")&&!params.has("lat"))return false;
  try{
    const demo=config.demos.find(d=>d.id===params.get("demo"));
    if(params.has("demo")&&!demo)throw Error("Unknown example.");
    const place=demo?config.locations.find(p=>p.name===demo.place):parsePlan(params);
    const target=demo?config.targets.find(t=>t.name===demo.target):null;
    const index=config.locations.findIndex(p=>p.latitude===place.latitude&&p.longitude===place.longitude&&p.timeZone===place.timeZone);
    $("place").value=index<0?"custom":String(index);
    $("latitude").value=place.latitude;
    $("longitude").value=place.longitude;
    $("zone").value=oldZone=place.timeZone;
    $("date").value=demo?demo.local:place.local;
    $("fold").value=demo?"earlier":place.fold;
    $("direction").value="forward";
    $("direction").onchange();
    $("refraction").checked=false;
    $("ra-unit").value="hours";
    $("ra-unit").onchange();
    $("epoch").value="J2000";
    importedName=demo?"":place.name;
    $("target").value=demo?String(config.targets.indexOf(target)):"custom";
    if(demo)setTarget(Number($("target").value));
    else{
      $("coord1").value=place.ra.toFixed(12);
      $("coord2").value=place.dec.toFixed(12);
    }
    selection++;
    profile = null;
    skylineError = "";
    if (params.has("skyline")) {
      try { profile = readSkyline(params.get("skyline")); }
      catch (e) { skylineError = e.message; }
    }
    activeDemo=demo;
    if(calculate() && (focus || profile)) {
      $("chart-title").focus({preventScroll:true});
      $("plot-place").scrollIntoView({block:"start"});
    }
  }catch(e){
    calculate();
    pending();
    warning("Could not open these settings. "+e.message+" Check the displayed viewpoint before using it.");
  }
  return true;
}
window.addEventListener("hashchange",()=>loadLink(true));
// Open a shared observation at the same chart as an in-page selection.
if(!loadLink(true))calculate();
