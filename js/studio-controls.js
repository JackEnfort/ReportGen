/* ============================================================
   USER INTERACTION HANDLERS (HOISTED FUNCTIONS)
   ============================================================ */
function showBanner(msg, kind) {
  var banner = document.getElementById(`studio-status`);
  if (!banner) return;
  banner.textContent = msg;
  banner.className = `status-banner visible ${kind || ``}`;
}

function triggerUpload(inputId) {
  var input = document.getElementById(inputId);
  if (input) input.click();
}

var STUDIO_TAB_NAMES = [`sources`, `assessment`, `content`, `appearance`, `export`];

function selectStudioTab(tabName, focusTab) {
  if (STUDIO_TAB_NAMES.indexOf(tabName) === -1) {
    throw new Error(`Unknown studio tab: ${tabName}`);
  }

  STUDIO_TAB_NAMES.forEach(function (name) {
    var tab = document.getElementById(`tab-${name}`);
    var panel = document.getElementById(`panel-${name}`);
    var isSelected = name === tabName;
    if (tab) {
      tab.setAttribute(`aria-selected`, String(isSelected));
      tab.tabIndex = isSelected ? 0 : -1;
    }
    if (panel) panel.hidden = !isSelected;
  });

  if (focusTab) document.getElementById(`tab-${tabName}`).focus();
}

function handleStudioTabKeydown(event, tabName) {
  var currentIndex = STUDIO_TAB_NAMES.indexOf(tabName);
  var nextIndex = currentIndex;
  if (event.key === `ArrowRight`) nextIndex = (currentIndex + 1) % STUDIO_TAB_NAMES.length;
  else if (event.key === `ArrowLeft`) nextIndex = (currentIndex - 1 + STUDIO_TAB_NAMES.length) % STUDIO_TAB_NAMES.length;
  else if (event.key === `Home`) nextIndex = 0;
  else if (event.key === `End`) nextIndex = STUDIO_TAB_NAMES.length - 1;
  else return;

  event.preventDefault();
  selectStudioTab(STUDIO_TAB_NAMES[nextIndex], true);
}

function ensureRequiredVariation(action) {
  if (appState.upgraded) return true;
  showBanner(`Upload the required Upgraded Home Variation RapidRate™ CSV before ${action}.`, `error`);
  selectStudioTab(`sources`);
  var uploadButton = document.querySelector(`#dropzone-upgraded .btn-secondary`);
  if (uploadButton) uploadButton.focus();
  return false;
}

function processCsvText(text, filename, slot) {
  if (slot === `magicplan`) {
    var parsedMp = parseMagicplanCsv(text, filename);
    if (!parsedMp.livingArea && parsedMp.floors.length === 0) {
      showBanner(`Could not recognise Magicplan Statistics structure in ${filename}. Please upload a *Statistics.csv export.`, `error`);
      return;
    }
    appState.magicplan = parsedMp;
    if (!appState.settings.address) {
      appState.settings.address = inferAddressFromFilename(filename);
    }
    if (!appState.settings.assessor && parsedMp.author) {
      appState.settings.assessor = parsedMp.author;
    }
    if (!appState.settings.assessmentDate && parsedMp.projectDate) {
      appState.settings.assessmentDate = parsedMp.projectDate;
    }
    showBanner(`Loaded Magicplan survey: ${filename}`, `success`);
  } else {
    var parsedRr = parseRapidRateCsv(text, filename);
    if (!parsedRr) {
      showBanner(`Could not recognise RapidRate™ columns in ${filename}. Check that Star rating, Heating, Cooling, and Appliance rows exist.`, `error`);
      return;
    }
    if (slot === `baseline`) {
      appState.baseline = parsedRr;
      if (!appState.settings.address) {
        appState.settings.address = inferAddressFromFilename(filename);
      }
      showBanner(`Loaded Current Home RapidRate™ CSV: ${filename}`, `success`);
    } else {
      appState.upgraded = parsedRr;
      showBanner(`Loaded Upgraded Home Variation RapidRate™ CSV: ${filename}`, `success`);
    }
  }

  syncInputsFromState();
  renderAll();
  persistState();
}

function handleFileSelect(event, slot) {
  var files = event.target && event.target.files;
  if (!files || !files[0]) return;
  var file = files[0];
  var reader = new FileReader();
  reader.onload = function (e) {
    processCsvText(e.target.result, file.name, slot);
  };
  reader.readAsText(file);
}

function clearCsvSource(slot) {
  appState[slot] = null;
  var input = document.getElementById(`input-${slot}`);
  if (input) input.value = ``;
  showBanner(`Removed ${slot} CSV source.`, `success`);
  renderAll();
  persistState();
}

function updateSetting(key, val) {
  if (key === `averageHomeStarRating`) {
    val = Number(val);
    if (!isFinite(val)) val = 3.0;
    val = Math.max(0, Math.min(10, val));
    var averageInput = document.getElementById(`fld-average-star-rating`);
    if (averageInput) averageInput.value = val.toFixed(1);
  }
  appState.settings[key] = val;
  renderAll();
  persistState();
}

function updateCopy(key, val) {
  if (!Object.prototype.hasOwnProperty.call(DEFAULT_COPY, key)) {
    throw new Error(`Unknown report copy field: ${key}`);
  }
  appState.copy[key] = val;
  renderAll();
  persistState();
}

function setPreviewZoom(scale, shouldPersist) {
  var zoomPercent = Math.round(Number(scale) * 100);
  if (!isFinite(zoomPercent)) zoomPercent = 82;
  zoomPercent = Math.max(50, Math.min(120, zoomPercent));
  appState.settings.previewZoom = zoomPercent / 100;
  applyPreviewZoom();
  if (shouldPersist !== false) persistState();
}

function adjustPreviewZoom(stepPercent) {
  var currentZoom = Math.round((Number(appState.settings.previewZoom) || 0.82) * 100);
  setPreviewZoom((currentZoom + stepPercent) / 100);
}

function applyPreviewZoom() {
  var root = document.getElementById(`report-pages-container`);
  if (!root) return;
  var zoomPercent = Math.round((Number(appState.settings.previewZoom) || 0.82) * 100);
  zoomPercent = Math.max(50, Math.min(120, zoomPercent));
  var z = zoomPercent / 100;
  appState.settings.previewZoom = z;
  var slider = document.getElementById(`fld-preview-zoom`);
  var output = document.getElementById(`preview-zoom-value`);
  if (slider) slider.value = String(zoomPercent);
  if (output) output.textContent = `${zoomPercent}%`;
  root.style.transform = `scale(${z})`;
  /* Adjust bottom margin so scaled element does not leave dead scroll space */
  var unscaledH = root.scrollHeight || 2260;
  root.style.marginBottom = `${Math.round((z - 1) * unscaledH)}px`;
}

function printReport() {
  if (!ensureRequiredVariation(`printing the report`)) return;
  window.print();
}
