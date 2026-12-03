function resetStudio(btn) {
  if (btn && btn.dataset.armed !== `true`) {
    btn.dataset.armed = `true`;
    btn.textContent = `Click again to confirm reset`;
    return;
  }
  if (btn) {
    btn.dataset.armed = `false`;
    btn.textContent = `Reset All Uploaded Data`;
  }

  appState.magicplan = null;
  appState.baseline = null;
  appState.upgraded = null;
  appState.settings = {
    address: ``,
    clientName: ``,
    assessor: ``,
    assessmentDate: ``,
    climateZone: 6,
    dwellingTypeFallback: `house`,
    elecRateCents: 34.0,
    gasRateCents: 4.2,
    fitRateCents: 5.0,
    averageHomeStarRating: 3.0,
    driveFolder: `Enfort Audits / 2026 / Client Reports`,
    previewZoom: 0.82,
    primaryColor: DEFAULT_APPEARANCE.primaryColor,
    pageColor: DEFAULT_APPEARANCE.pageColor,
    baselineColor: DEFAULT_APPEARANCE.baselineColor,
    upgradeColor: DEFAULT_APPEARANCE.upgradeColor,
    starRatingScale: `linear`,
    headlineFont: DEFAULT_APPEARANCE.headlineFont,
    bodyFont: DEFAULT_APPEARANCE.bodyFont,
    showPathways: true,
    showSolarComparison: true,
    applianceReductionMode: `percentage`,
    showApplianceCostPies: true
  };
  appState.copy = {
    ratingHeading: DEFAULT_COPY.ratingHeading,
    upgradedHomeContext: DEFAULT_COPY.upgradedHomeContext,
    comfortHeading: DEFAULT_COPY.comfortHeading,
    pathwaysHeading: DEFAULT_COPY.pathwaysHeading,
    pathway1Title: DEFAULT_COPY.pathway1Title,
    pathway1Text: DEFAULT_COPY.pathway1Text,
    pathway2Title: DEFAULT_COPY.pathway2Title,
    pathway2Text: DEFAULT_COPY.pathway2Text,
    pathway3Title: DEFAULT_COPY.pathway3Title,
    pathway3Text: DEFAULT_COPY.pathway3Text
  };

  var ids = [`input-magicplan`, `input-baseline`, `input-upgraded`];
  for (var i = 0; i < ids.length; i++) {
    var inp = document.getElementById(ids[i]);
    if (inp) inp.value = ``;
  }

  syncInputsFromState();
  renderAll();
  persistState();
  showBanner(`Studio cleared. Awaiting fresh CSV uploads.`, `success`);
}

/* ============================================================
   DRAG & DROP + PERSISTENCE LIFECYCLE
   ============================================================ */
function setupDropzones() {
  var zones = [
    { id: `dropzone-magicplan`, slot: `magicplan` },
    { id: `dropzone-baseline`, slot: `baseline` },
    { id: `dropzone-upgraded`, slot: `upgraded` }
  ];
  zones.forEach(function (z) {
    var el = document.getElementById(z.id);
    if (!el) return;
    el.addEventListener(`dragover`, function (e) {
      e.preventDefault();
      el.classList.add(`drag-over`);
    });
    el.addEventListener(`dragleave`, function () {
      el.classList.remove(`drag-over`);
    });
    el.addEventListener(`drop`, function (e) {
      e.preventDefault();
      el.classList.remove(`drag-over`);
      var dtFiles = e.dataTransfer && e.dataTransfer.files;
      if (dtFiles && dtFiles[0]) {
        var f = dtFiles[0];
        var reader = new FileReader();
        reader.onload = function (ev) {
          processCsvText(ev.target.result, f.name, z.slot);
        };
        reader.readAsText(f);
      }
    });
  });
}

function persistState() {
  if (window.notebookAppApi && typeof window.notebookAppApi.setAppState === `function`) {
    window.notebookAppApi.setAppState(appState).catch(function () {});
  }
}

async function initStudio() {
  setupDropzones();
  if (window.notebookAppApi && typeof window.notebookAppApi.getAppState === `function`) {
    try {
      var saved = await window.notebookAppApi.getAppState();
      if (saved && typeof saved === `object`) {
        if (saved.magicplan !== undefined) appState.magicplan = saved.magicplan;
        if (saved.baseline !== undefined) appState.baseline = saved.baseline;
        if (saved.upgraded !== undefined) appState.upgraded = saved.upgraded;
        if (saved.settings) {
          for (var sk in saved.settings) {
            if (sk !== `editorVersionCode` && Object.prototype.hasOwnProperty.call(saved.settings, sk)) {
              appState.settings[sk] = saved.settings[sk];
            }
          }
        }
        if (saved.copy) {
          for (var ck in DEFAULT_COPY) {
            if (Object.prototype.hasOwnProperty.call(DEFAULT_COPY, ck) && saved.copy[ck] !== undefined) {
              appState.copy[ck] = saved.copy[ck];
            }
          }
        }
      }
    } catch (err) {
      /* Clean start if state load fails */
    }
  }

  syncInputsFromState();
  renderAll();

  if (window.notebookAppApi && typeof window.notebookAppApi.notifyAppReady === `function`) {
    window.notebookAppApi.notifyAppReady();
  }
}

document.addEventListener(`DOMContentLoaded`, initStudio);
