var HEADLINE_FONT_PRESETS = {
  'libre-caslon': `"Libre Caslon Text", Georgia, serif`,
  georgia: `Georgia, "Times New Roman", serif`,
  arial: `Arial, Helvetica, sans-serif`
};

var BODY_FONT_PRESETS = {
  inter: `Inter, system-ui, -apple-system, sans-serif`,
  arial: `Arial, Helvetica, sans-serif`,
  system: `system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`
};

function normalizeAppearanceSettings(settings) {
  var source = settings || {};
  function colorSetting(key) {
    var value = source[key];
    return typeof value === `string` && /^#[0-9a-f]{6}$/i.test(value)
      ? value
      : DEFAULT_APPEARANCE[key];
  }

  return {
    primaryColor: colorSetting(`primaryColor`),
    pageColor: colorSetting(`pageColor`),
    baselineColor: colorSetting(`baselineColor`),
    upgradeColor: colorSetting(`upgradeColor`),
    headlineFont: HEADLINE_FONT_PRESETS[source.headlineFont] ? source.headlineFont : DEFAULT_APPEARANCE.headlineFont,
    bodyFont: BODY_FONT_PRESETS[source.bodyFont] ? source.bodyFont : DEFAULT_APPEARANCE.bodyFont
  };
}

function getContrastTextColor(hex) {
  var red = parseInt(hex.slice(1, 3), 16) / 255;
  var green = parseInt(hex.slice(3, 5), 16) / 255;
  var blue = parseInt(hex.slice(5, 7), 16) / 255;

  function linearize(channel) {
    return channel <= 0.04045 ? channel / 12.92 : Math.pow((channel + 0.055) / 1.055, 2.4);
  }

  var luminance = (0.2126 * linearize(red)) + (0.7152 * linearize(green)) + (0.0722 * linearize(blue));
  return luminance > 0.179 ? `#1c1f26` : `#f7f4ec`;
}

function mixColorWithWhite(hex, whiteRatio) {
  var channels = [1, 3, 5].map(function (offset) {
    var channel = parseInt(hex.slice(offset, offset + 2), 16);
    return Math.round(channel + ((255 - channel) * whiteRatio)).toString(16).padStart(2, `0`);
  });
  return `#${channels.join(``)}`;
}

function getAppearanceCssVariables(settings) {
  var appearance = normalizeAppearanceSettings(settings);
  var onPrimary = getContrastTextColor(appearance.primaryColor);
  return {
    '--primary': appearance.primaryColor,
    '--primary-container': mixColorWithWhite(appearance.primaryColor, 0.9),
    '--focus': appearance.primaryColor,
    '--background': appearance.pageColor,
    '--baseline-coral': appearance.baselineColor,
    '--baseline-coral-tint': mixColorWithWhite(appearance.baselineColor, 0.92),
    '--efficiency-teal': appearance.upgradeColor,
    '--efficiency-teal-tint': mixColorWithWhite(appearance.upgradeColor, 0.92),
    '--data-1': appearance.primaryColor,
    '--data-5': appearance.baselineColor,
    '--data-6': appearance.upgradeColor,
    '--on-primary': onPrimary,
    '--on-navy-brass': onPrimary,
    '--on-navy-muted': onPrimary,
    '--font-headline': HEADLINE_FONT_PRESETS[appearance.headlineFont],
    '--font-body': BODY_FONT_PRESETS[appearance.bodyFont],
    '--font-label': BODY_FONT_PRESETS[appearance.bodyFont]
  };
}

function buildAppearanceCssOverrides(settings) {
  var variables = getAppearanceCssVariables(settings);
  return `:root {\n${Object.keys(variables).map(function (key) {
    return `  ${key}: ${variables[key]};`;
  }).join(`\n`)}\n}`;
}

function applyAppearanceSettings() {
  var reportRoot = document.getElementById(`report-pages-container`);
  if (!reportRoot) return;
  var variables = getAppearanceCssVariables(appState.settings);
  Object.keys(variables).forEach(function (key) {
    reportRoot.style.setProperty(key, variables[key]);
  });
}

function renderAll() {
  applyAppearanceSettings();
  var container = document.getElementById(`report-pages-container`);
  if (container) {
    container.innerHTML = renderStaticA4Report();
  }
  updateSidebarStatus();
  applyPreviewZoom();
}

function updateSidebarStatus() {
  var mpCard = document.getElementById(`dropzone-magicplan`);
  var mpStat = document.getElementById(`status-magicplan`);
  var mpMeta = document.getElementById(`meta-magicplan`);
  var mpClear = document.getElementById(`clear-magicplan`);

  if (appState.magicplan) {
    if (mpCard) mpCard.classList.add(`loaded`);
    if (mpStat) { mpStat.textContent = `Loaded`; mpStat.classList.add(`ok`); }
    if (mpMeta) mpMeta.textContent = `${appState.magicplan.filename} · ${appState.magicplan.livingArea || `—`} m² · ${appState.magicplan.floors.length} level(s)`;
    if (mpClear) mpClear.style.display = `inline-flex`;
  } else {
    if (mpCard) mpCard.classList.remove(`loaded`);
    if (mpStat) { mpStat.textContent = `Awaiting CSV`; mpStat.classList.remove(`ok`); }
    if (mpMeta) mpMeta.textContent = `Floor areas, construction fabric, glazing, draught vents, and installed HVAC/hot water inventory (*Statistics.csv).`;
    if (mpClear) mpClear.style.display = `none`;
  }

  var bCard = document.getElementById(`dropzone-baseline`);
  var bStat = document.getElementById(`status-baseline`);
  var bMeta = document.getElementById(`meta-baseline`);
  var bClear = document.getElementById(`clear-baseline`);

  if (appState.baseline) {
    if (bCard) bCard.classList.add(`loaded`);
    if (bStat) { bStat.textContent = `Loaded`; bStat.classList.add(`ok`); }
    if (bMeta) bMeta.textContent = `${appState.baseline.filename} · ${appState.baseline.starRating !== null ? appState.baseline.starRating.toFixed(1) + `★` : `Parsed`} · ${formatNumber(appState.baseline.total.emissionsKg)} kg CO₂-e`;
    if (bClear) bClear.style.display = `inline-flex`;
  } else {
    if (bCard) bCard.classList.remove(`loaded`);
    if (bStat) { bStat.textContent = `Awaiting CSV`; bStat.classList.remove(`ok`); }
    if (bMeta) bMeta.textContent = `RapidRate™ Star Rating, Heating/Cooling MJ/m²/yr, and appliance kWh, gas MJ & CO₂-e emissions.`;
    if (bClear) bClear.style.display = `none`;
  }

  var uCard = document.getElementById(`dropzone-upgraded`);
  var uStat = document.getElementById(`status-upgraded`);
  var uMeta = document.getElementById(`meta-upgraded`);
  var uClear = document.getElementById(`clear-upgraded`);

  if (appState.upgraded) {
    if (uCard) uCard.classList.add(`loaded`);
    if (uStat) { uStat.textContent = `Loaded`; uStat.classList.add(`ok`); }
    if (uMeta) uMeta.textContent = `${appState.upgraded.filename} · ${appState.upgraded.starRating !== null ? appState.upgraded.starRating.toFixed(1) + `★` : `Parsed`} · ${formatNumber(appState.upgraded.total.emissionsKg)} kg CO₂-e`;
    if (uClear) uClear.style.display = `inline-flex`;
  } else {
    if (uCard) uCard.classList.remove(`loaded`);
    if (uStat) { uStat.textContent = `Required`; uStat.classList.remove(`ok`); }
    if (uMeta) uMeta.textContent = `Required post-retrofit RapidRate™ export for the Current Home and Upgraded Home comparison.`;
    if (uClear) uClear.style.display = `none`;
  }

  var sumEl = document.getElementById(`toolbar-page-summary`);
  if (sumEl) {
    if (appState.magicplan || appState.baseline) {
      var addr = appState.settings.address || `Active Assessment`;
      sumEl.textContent = `${addr} · Page 1 & Page 2 Static A4 Ready`;
    } else {
      sumEl.textContent = `Awaiting CSV upload · 2 Static A4 Pages`;
    }
  }
}

function syncInputsFromState() {
  var appearance = normalizeAppearanceSettings(appState.settings);
  var versionCode = document.getElementById(`studio-version-code`);
  if (versionCode) versionCode.textContent = EDITOR_VERSION_CODE;
  var previewZoomPercent = Math.round((Number(appState.settings.previewZoom) || 0.82) * 100);
  previewZoomPercent = Math.max(50, Math.min(120, previewZoomPercent));
  var previewZoomSlider = document.getElementById(`fld-preview-zoom`);
  if (previewZoomSlider) previewZoomSlider.value = String(previewZoomPercent);
  var previewZoomOutput = document.getElementById(`preview-zoom-value`);
  if (previewZoomOutput) previewZoomOutput.textContent = `${previewZoomPercent}%`;
  var map = {
    'fld-address': appState.settings.address,
    'fld-client': appState.settings.clientName,
    'fld-assessor': appState.settings.assessor,
    'fld-date': appState.settings.assessmentDate,
    'fld-climate': String(appState.settings.climateZone),
    'fld-dwelling-type-fallback': appState.settings.dwellingTypeFallback,
    'fld-elec-rate': String(appState.settings.elecRateCents),
    'fld-gas-rate': String(appState.settings.gasRateCents),
    'fld-fit-rate': String(appState.settings.fitRateCents),
    'fld-average-star-rating': String(appState.settings.averageHomeStarRating),
    'fld-drive-folder': appState.settings.driveFolder,
    'fld-primary-color': appearance.primaryColor,
    'fld-page-color': appearance.pageColor,
    'fld-baseline-color': appearance.baselineColor,
    'fld-upgrade-color': appearance.upgradeColor,
    'fld-star-rating-scale': appState.settings.starRatingScale === `compressed` ? `compressed` : `linear`,
    'fld-headline-font': appearance.headlineFont,
    'fld-body-font': appearance.bodyFont,
    'copy-rating-heading': appState.copy.ratingHeading,
    'copy-upgraded-home-context': appState.copy.upgradedHomeContext,
    'copy-comfort-heading': appState.copy.comfortHeading,
    'copy-pathways-heading': appState.copy.pathwaysHeading,
    'copy-pathway1-title': appState.copy.pathway1Title,
    'copy-pathway1-text': appState.copy.pathway1Text,
    'copy-pathway2-title': appState.copy.pathway2Title,
    'copy-pathway2-text': appState.copy.pathway2Text,
    'copy-pathway3-title': appState.copy.pathway3Title,
    'copy-pathway3-text': appState.copy.pathway3Text
  };
  for (var id in map) {
    if (Object.prototype.hasOwnProperty.call(map, id)) {
      var el = document.getElementById(id);
      if (el) el.value = map[id] || ``;
    }
  }
  var pathwaysToggle = document.getElementById(`fld-show-pathways`);
  if (pathwaysToggle) pathwaysToggle.checked = appState.settings.showPathways !== false;
  var solarComparisonToggle = document.getElementById(`fld-show-solar-comparison`);
  if (solarComparisonToggle) solarComparisonToggle.checked = appState.settings.showSolarComparison !== false;
  var reductionModeSelect = document.getElementById(`fld-appliance-reduction-mode`);
  if (reductionModeSelect) reductionModeSelect.value = appState.settings.applianceReductionMode === `dollars` ? `dollars` : `percentage`;
  var applianceCostPiesToggle = document.getElementById(`fld-show-appliance-cost-pies`);
  if (applianceCostPiesToggle) applianceCostPiesToggle.checked = appState.settings.showApplianceCostPies !== false;
}
