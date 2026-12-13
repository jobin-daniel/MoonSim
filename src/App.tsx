import { useEffect, useMemo, useState } from 'react';
import {
  CITY_PRESETS,
  computeMoonEphemeris,
  findBestNightViewingTime,
  findNextMoonPhaseDate,
} from './astronomy/moonModel';
import { ObserverSkyView } from './components/ObserverSkyView';
import { PlanetaryScene, SceneVisualOptions } from './components/PlanetaryScene';
import { createPlanetTextures } from './textures/planetTextures';

function toDateInputValue(d: Date): string {
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function formatUtcTime(d: Date): string {
  const hh = String(d.getUTCHours()).padStart(2, '0');
  const mm = String(d.getUTCMinutes()).padStart(2, '0');
  return `${hh}:${mm} UTC`;
}

function formatSolarTime(solarHour: number): string {
  const wrapped = ((solarHour % 24) + 24) % 24;
  const hh = Math.floor(wrapped);
  const mm = Math.floor((wrapped - hh) * 60);
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')} solar`;
}

export function App() {
  const textures = useMemo(() => createPlanetTextures(), []);

  // Default to Pathanamthitta, India (first in list) on current date at nighttime Moon visibility
  const [lat, setLat] = useState<number>(CITY_PRESETS[0].lat);
  const [lon, setLon] = useState<number>(CITY_PRESETS[0].lon);
  const [locationName, setLocationName] = useState<string>(`${CITY_PRESETS[0].name}, ${CITY_PRESETS[0].country}`);
  const [cityFilter, setCityFilter] = useState<string>('');
  const [simDate, setSimDate] = useState<Date>(() =>
    findBestNightViewingTime(new Date('2026-12-13T18:00:00Z'), CITY_PRESETS[0].lat, CITY_PRESETS[0].lon)
  );

  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [playSpeed, setPlaySpeed] = useState<'hour' | 'day'>('hour');
  const [controlsCollapsed, setControlsCollapsed] = useState<boolean>(false);
  const [zoomedTelescope, setZoomedTelescope] = useState<boolean>(false);
  const [cameraFocusMode, setCameraFocusMode] = useState<'system' | 'earth' | 'moon'>('system');
  const [cameraFocusTrigger, setCameraFocusTrigger] = useState<number>(0);

  const [visualOptions, setVisualOptions] = useState<SceneVisualOptions>({
    trueScale: false,
    showSightCone: true,
    showLatitudeRing: true,
    showOrbitPath: true,
    showNorthArrows: true,
    showHorizonPlane: true,
  });

  // Animate simulation clock when playing
  useEffect(() => {
    if (!isPlaying) return;
    let lastTs = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const dtSec = Math.min(0.1, (now - lastTs) / 1000);
      lastTs = now;
      // 'hour': 45 simulated minutes per real second; 'day': 1.5 simulated days per real second
      const simMsPerSec = playSpeed === 'hour' ? 45 * 60 * 1000 : 1.5 * 86400 * 1000;
      setSimDate((prev) => new Date(prev.getTime() + dtSec * simMsPerSec));
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, playSpeed]);

  const ephemeris = useMemo(
    () => computeMoonEphemeris(simDate, lat, lon, !isPlaying),
    [simDate, lat, lon, isPlaying]
  );

  const dateInputStr = toDateInputValue(simDate);
  const utcMinutes = simDate.getUTCHours() * 60 + simDate.getUTCMinutes();

  const handleDateChange = (val: string) => {
    if (!val) return;
    const [y, m, d] = val.split('-').map(Number);
    if (!y || !m || !d) return;
    const next = new Date(
      Date.UTC(y, m - 1, d, simDate.getUTCHours(), simDate.getUTCMinutes(), 0)
    );
    setSimDate(next);
  };

  const handleStepDays = (deltaDays: number) => {
    setSimDate((prev) => new Date(prev.getTime() + deltaDays * 86400 * 1000));
  };

  const handleTimeSlider = (minutes: number) => {
    setSimDate((prev) => {
      const next = new Date(prev.getTime());
      next.setUTCHours(Math.floor(minutes / 60), minutes % 60, 0, 0);
      return next;
    });
  };

  const handleJumpToNightMoon = () => {
    setIsPlaying(false);
    setSimDate((prev) => findBestNightViewingTime(prev, lat, lon));
  };

  const handleJumpToPhase = (targetDeg: number) => {
    setIsPlaying(false);
    const phaseDate = findNextMoonPhaseDate(simDate, targetDeg);
    setSimDate(findBestNightViewingTime(phaseDate, lat, lon));
  };

  const handleSelectPreset = (presetIndex: number) => {
    const p = CITY_PRESETS[presetIndex];
    if (!p) return;
    setLat(p.lat);
    setLon(p.lon);
    setLocationName(`${p.name}, ${p.country}`);
    setSimDate((prev) => findBestNightViewingTime(prev, p.lat, p.lon));
  };

  const handlePickLocation = (pickedLat: number, pickedLon: number) => {
    const roundedLat = Math.round(pickedLat * 10) / 10;
    const roundedLon = Math.round(pickedLon * 10) / 10;
    setLat(roundedLat);
    setLon(roundedLon);
    setLocationName('Custom Point');
  };

  const triggerCamera = (mode: 'system' | 'earth' | 'moon') => {
    setCameraFocusMode(mode);
    setCameraFocusTrigger((n) => n + 1);
  };

  const toggleOption = (key: keyof SceneVisualOptions) => {
    setVisualOptions((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const latDisplay = `${Math.abs(lat).toFixed(1)}°${lat >= 0 ? 'N' : 'S'}`;
  const lonDisplay = `${Math.abs(lon).toFixed(1)}°${lon >= 0 ? 'E' : 'W'}`;
  const absTilt = Math.abs(ephemeris.northTiltDeg).toFixed(0);

  return (
    <div className="app-shell">
      {/* Main 3D Earth-Moon Planetary System */}
      <PlanetaryScene
        ephemeris={ephemeris}
        textures={textures}
        options={visualOptions}
        cameraFocusTrigger={cameraFocusTrigger}
        cameraFocusMode={cameraFocusMode}
        onPickLocation={handlePickLocation}
      />

      {/* Top HUD Banner */}
      <header className="top-hud">
        <div className="brand-block">
          <div className="brand-title-row">
            <span className="brand-dot" />
            <h1>MoonSim 3D</h1>
            <span className="phase-pill">
              {ephemeris.phaseName} · {ephemeris.illuminationPct.toFixed(0)}%
            </span>
          </div>
          <div className="brand-subtitle">
            Observer at <strong>{locationName}</strong> ({latDisplay}, {lonDisplay}) ·{' '}
            <span className="amber-text">Moon North turned {absTilt}°</span> ·{' '}
            <span>{dateInputStr} {formatUtcTime(simDate)}</span>
          </div>
        </div>

        {/* Camera & Visual Layer Toolbar */}
        <div className="toolbar-group">
          <div className="segmented-control" role="group" aria-label="Camera Focus">
            <button
              type="button"
              className={cameraFocusMode === 'system' ? 'active' : ''}
              onClick={() => triggerCamera('system')}
            >
              Earth + Moon
            </button>
            <button
              type="button"
              className={cameraFocusMode === 'earth' ? 'active' : ''}
              onClick={() => triggerCamera('earth')}
            >
              Focus Earth
            </button>
            <button
              type="button"
              className={cameraFocusMode === 'moon' ? 'active' : ''}
              onClick={() => triggerCamera('moon')}
            >
              Focus Moon
            </button>
          </div>

          <div className="layer-toggles">
            <button
              type="button"
              className={`toggle-chip ${visualOptions.showSightCone ? 'on' : ''}`}
              onClick={() => toggleOption('showSightCone')}
            >
              Sight Cone
            </button>
            <button
              type="button"
              className={`toggle-chip ${visualOptions.showLatitudeRing ? 'on' : ''}`}
              onClick={() => toggleOption('showLatitudeRing')}
            >
              Latitude Ring
            </button>
            <button
              type="button"
              className={`toggle-chip ${visualOptions.showNorthArrows ? 'on' : ''}`}
              onClick={() => toggleOption('showNorthArrows')}
            >
              North Arrows
            </button>
            <button
              type="button"
              className={`toggle-chip ${visualOptions.showOrbitPath ? 'on' : ''}`}
              onClick={() => toggleOption('showOrbitPath')}
            >
              Orbit
            </button>
            <button
              type="button"
              className={`toggle-chip ${visualOptions.trueScale ? 'on' : ''}`}
              onClick={() => toggleOption('trueScale')}
              title="Toggle between Diorama visibility scale and real 60× Earth-Moon distance"
            >
              True Scale 60×
            </button>
          </div>
        </div>
      </header>

      {/* Left Control Panel: Calendar Day, Time & Observer Location */}
      <aside className={`control-dock ${controlsCollapsed ? 'collapsed' : ''}`}>
        <div className="dock-header">
          <span>Simulation Controls</span>
          <button
            type="button"
            className="collapse-btn"
            onClick={() => setControlsCollapsed((c) => !c)}
          >
            {controlsCollapsed ? 'Expand' : 'Minimize'}
          </button>
        </div>

        {!controlsCollapsed && (
          <div className="dock-body">
            {/* Calendar Date Section */}
            <section className="control-section">
              <div className="section-label-row">
                <label htmlFor="calendar-date">Calendar Day</label>
                <span className="muted-tag">Age {ephemeris.moonAgeDays.toFixed(1)}d</span>
              </div>
              <div className="date-row">
                <button type="button" className="step-btn" onClick={() => handleStepDays(-1)} title="Previous day">
                  −1d
                </button>
                <input
                  id="calendar-date"
                  type="date"
                  className="date-input"
                  value={dateInputStr}
                  onChange={(e) => handleDateChange(e.target.value)}
                />
                <button type="button" className="step-btn" onClick={() => handleStepDays(1)} title="Next day">
                  +1d
                </button>
              </div>

              <div className="phase-quick-row">
                <button type="button" onClick={() => handleJumpToPhase(0)}>New</button>
                <button type="button" onClick={() => handleJumpToPhase(45)}>Crescent</button>
                <button type="button" onClick={() => handleJumpToPhase(90)}>1st Qtr</button>
                <button type="button" onClick={() => handleJumpToPhase(180)}>Full</button>
                <button type="button" onClick={() => handleJumpToPhase(270)}>3rd Qtr</button>
              </div>
            </section>

            {/* Time of Day Section */}
            <section className="control-section">
              <div className="section-label-row">
                <label htmlFor="utc-slider">Time of Day</label>
                <span className="muted-tag">
                  {formatUtcTime(simDate)} · {formatSolarTime(ephemeris.localSolarHour)}
                </span>
              </div>
              <input
                id="utc-slider"
                type="range"
                min={0}
                max={1439}
                step={5}
                value={utcMinutes}
                onChange={(e) => handleTimeSlider(Number(e.target.value))}
              />
              <div className="playback-row">
                <button
                  type="button"
                  className={`primary-action-btn ${isPlaying ? 'playing' : ''}`}
                  onClick={() => setIsPlaying((p) => !p)}
                >
                  {isPlaying ? 'Pause' : 'Play'}
                </button>
                <button
                  type="button"
                  className="step-btn"
                  onClick={() => setPlaySpeed((s) => (s === 'hour' ? 'day' : 'hour'))}
                  title="Switch animation speed"
                >
                  {playSpeed === 'hour' ? 'Speed: Hrs' : 'Speed: Days'}
                </button>
                <button
                  type="button"
                  className="night-jump-btn"
                  onClick={handleJumpToNightMoon}
                  title="Jump to when the Moon is visible in the night sky on this calendar day"
                >
                  Best Night Sky
                </button>
              </div>
            </section>

            {/* Observer Location on Earth */}
            <section className="control-section">
              <div className="section-label-row">
                <label htmlFor="city-select">Point on Earth</label>
                <span className="muted-tag">Click Earth globe too</span>
              </div>

              <input
                type="search"
                className="city-filter-input"
                placeholder="Search 85+ world cities (e.g. Cochin, Houston)..."
                value={cityFilter}
                onChange={(e) => setCityFilter(e.target.value)}
                aria-label="Filter cities"
              />

              <select
                id="city-select"
                className="city-select"
                value={CITY_PRESETS.findIndex(
                  (c) => Math.abs(c.lat - lat) < 0.05 && Math.abs(c.lon - lon) < 0.05
                )}
                onChange={(e) => handleSelectPreset(Number(e.target.value))}
              >
                <option value={-1} disabled>
                  Custom ({latDisplay}, {lonDisplay})
                </option>
                {(() => {
                  const q = cityFilter.trim().toLowerCase();
                  const filtered = CITY_PRESETS
                    .map((c, idx) => ({ c, idx }))
                    .filter(
                      ({ c }) =>
                        !q ||
                        c.name.toLowerCase().includes(q) ||
                        c.country.toLowerCase().includes(q) ||
                        c.region.toLowerCase().includes(q)
                    );
                  const regions = Array.from(new Set(filtered.map(({ c }) => c.region)));
                  return regions.map((region) => (
                    <optgroup key={region} label={region}>
                      {filtered
                        .filter(({ c }) => c.region === region)
                        .map(({ c, idx }) => (
                          <option key={`${c.name}-${idx}`} value={idx}>
                            {c.name}, {c.country} ({Math.abs(c.lat).toFixed(1)}°{c.lat >= 0 ? 'N' : 'S'})
                          </option>
                        ))}
                    </optgroup>
                  ));
                })()}
              </select>

              <div className="slider-pair">
                <div className="slider-item">
                  <div className="section-label-row">
                    <span>Latitude</span>
                    <span className="val-tag">{latDisplay}</span>
                  </div>
                  <input
                    type="range"
                    min={-89}
                    max={89}
                    step={0.5}
                    value={lat}
                    onChange={(e) => {
                      setLat(Number(e.target.value));
                      setLocationName('Custom Latitude');
                    }}
                  />
                </div>

                <div className="slider-item">
                  <div className="section-label-row">
                    <span>Longitude</span>
                    <span className="val-tag">{lonDisplay}</span>
                  </div>
                  <input
                    type="range"
                    min={-180}
                    max={180}
                    step={0.5}
                    value={lon}
                    onChange={(e) => {
                      setLon(Number(e.target.value));
                      setLocationName('Custom Point');
                    }}
                  />
                </div>
              </div>
            </section>

            {/* Quick Astronomical Readout */}
            <section className="telemetry-grid">
              <div className="tele-cell">
                <span>Distance</span>
                <strong>{Math.round(ephemeris.distanceKm).toLocaleString()} km</strong>
              </div>
              <div className="tele-cell">
                <span>Apparent Size</span>
                <strong>{ephemeris.angularDiameterDeg.toFixed(2)}°</strong>
              </div>
              <div className="tele-cell">
                <span>Next Rise</span>
                <strong>{ephemeris.nextRise ? formatUtcTime(ephemeris.nextRise) : '—'}</strong>
              </div>
              <div className="tele-cell">
                <span>Next Set</span>
                <strong>{ephemeris.nextSet ? formatUtcTime(ephemeris.nextSet) : '—'}</strong>
              </div>
            </section>
          </div>
        )}
      </aside>

      {/* Bottom-Right Synchronized Night Sky Observer View */}
      <div className="observer-sky-dock">
        <ObserverSkyView
          ephemeris={ephemeris}
          textures={textures}
          locationLabel={locationName}
          showNorthOverlay={visualOptions.showNorthArrows}
          zoomedTelescope={zoomedTelescope}
          onToggleZoom={() => setZoomedTelescope((z) => !z)}
          onJumpToNightMoon={handleJumpToNightMoon}
        />
      </div>
    </div>
  );
}

export default App;
