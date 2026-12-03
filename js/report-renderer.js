/* ============================================================
   STATIC TWO-PAGE A4 REPORT RENDERER
   ============================================================ */
function buildCurrentRatingSummaryHtml(baseline, upgraded, average) {
  function buildHomeSummary(data, home) {
    var hasRating = data && data.starRating !== null && isFinite(Number(data.starRating));
    var rating = hasRating ? Number(data.starRating) : null;
    var band = hasRating ? getStarRatingBand(rating) : null;
    var isUpgraded = home === `upgraded-home`;
    var valueClass = isUpgraded ? `rating-upgraded-value` : ``;
    var summaryLabel = home === `upgraded-home` ? `Upgraded Home` : `Current Home`;
    var status = band ? band.label : `Awaiting ${home === `upgraded-home` ? `Upgraded Home` : `Current Home`} rating`;
    var context = isUpgraded ? `<div class="rating-home-context">${escapeHtml(appState.copy.upgradedHomeContext)}</div>` : ``;
    return `<div class="rating-current-summary ${home}">
      ${context}
      <div class="rating-current-value ${valueClass}">${hasRating ? rating.toFixed(1) : `—`}<span>Star</span></div>
      <div class="rating-current-label ${home}">${summaryLabel}</div>
      <div class="rating-quality-status">${status}</div>
    </div>`;
  }
  var compressedScaleNote = appState.settings.starRatingScale === `compressed`
    ? `<span>Ratings above 7 are compressed</span>`
    : ``;
  var unattainableScaleNote = `<span>8–10 stars shown as unattainable</span>`;
  return `<div class="rating-summary-row">
    ${buildHomeSummary(baseline, `current-home`)}
    ${buildHomeSummary(upgraded, `upgraded-home`)}
    <div class="rating-home-chart current-home">${buildStarRatingSvg(baseline, average, `current-home`)}</div>
    <div class="rating-home-chart upgraded-home">
      ${buildStarRatingSvg(upgraded, average, `upgraded-home`)}
    </div>
    <div class="rating-hero-footer">
      <div class="rating-comparison-label">${escapeHtml(appState.copy.ratingHeading)} · 0–10 Stars</div>
      <div class="rating-legend" aria-label="Star-rating scale and benchmark markers">
        <span><i class="legend-average"></i>Average home · ${Number(average).toFixed(1)}★</span>
        <span><i class="legend-new-home"></i>New home · 6★</span>
        ${compressedScaleNote}
        ${unattainableScaleNote}
      </div>
    </div>
  </div>`;
}

function buildPriorityPathwaysHtml(sectionTag) {
  if (appState.settings.showPathways === false) return ``;

  return `<div class="pathways-section">
    <div class="rpt-section-head report-section-head-clean">
      <h2>${escapeHtml(appState.copy.pathwaysHeading)}</h2>
      <span class="rpt-section-tag">${escapeHtml(sectionTag)}</span>
    </div>
    <div class="grid-3-col pathway-grid">
      <div class="leaf-card"><div class="rpt-label-inline">01</div><h3>${escapeHtml(appState.copy.pathway1Title)}</h3><p class="rpt-prose-sm">${escapeHtml(appState.copy.pathway1Text)}</p></div>
      <div class="leaf-card leaf-card-teal"><div class="rpt-label-inline">02</div><h3>${escapeHtml(appState.copy.pathway2Title)}</h3><p class="rpt-prose-sm">${escapeHtml(appState.copy.pathway2Text)}</p></div>
      <div class="leaf-card"><div class="rpt-label-inline">03</div><h3>${escapeHtml(appState.copy.pathway3Title)}</h3><p class="rpt-prose-sm">${escapeHtml(appState.copy.pathway3Text)}</p></div>
    </div>
  </div>`;
}

function buildApplianceCostComparisonHtml(baseline, upgraded, settings) {
  if (!baseline || baseline.appliances.length === 0) {
    return `<p class="appliance-chart-empty">Upload the Current Home RapidRate™ CSV to compare appliance costs.</p>`;
  }

  var items = [];
  var itemsByName = Object.create(null);

  function getItem(appliance) {
    var key = appliance.name.trim().toLowerCase();
    if (!itemsByName[key]) {
      itemsByName[key] = { name: appliance.name, current: null, upgraded: null };
      items.push(itemsByName[key]);
    }
    return itemsByName[key];
  }

  for (var currentIndex = 0; currentIndex < baseline.appliances.length; currentIndex++) {
    if (!isSolarAppliance(baseline.appliances[currentIndex])) {
      getItem(baseline.appliances[currentIndex]).current = baseline.appliances[currentIndex];
    }
  }
  if (upgraded) {
    for (var upgradedIndex = 0; upgradedIndex < upgraded.appliances.length; upgradedIndex++) {
      if (!isSolarAppliance(upgraded.appliances[upgradedIndex])) {
        getItem(upgraded.appliances[upgradedIndex]).upgraded = upgraded.appliances[upgradedIndex];
      }
    }
  }

  if (items.length === 0) {
    return `<p class="appliance-chart-empty">No non-solar appliance cost data available.</p>`;
  }

  var maxCost = 0;
  var currentTotalCost = 0;
  var upgradedTotalCost = 0;
  var currentTotalCostCount = 0;
  var upgradedTotalCostCount = 0;
  var currentTotalEnergy = 0;
  var upgradedTotalEnergy = 0;
  var currentTotalEnergyCount = 0;
  var upgradedTotalEnergyCount = 0;
  var reductionMode = settings.applianceReductionMode === `dollars` ? `dollars` : `percentage`;

  function getReduction(currentCost, upgradedCost) {
    if (currentCost === null || upgradedCost === null) {
      return { label: `—`, className: `unavailable` };
    }

    var difference = currentCost - upgradedCost;
    if (reductionMode === `dollars`) {
      if (difference > 0) return { label: `${formatCost(difference)} lower`, className: `reduced` };
      if (difference < 0) return { label: `${formatCost(Math.abs(difference))} higher`, className: `increased` };
      return { label: `$0 change`, className: `unchanged` };
    }

    if (currentCost <= 0) return { label: `—`, className: `unavailable` };
    var reductionPercent = (difference / currentCost) * 100;
    if (reductionPercent > 0) {
      return { label: `${formatNumber(reductionPercent, 0)}% lower`, className: `reduced` };
    }
    if (reductionPercent < 0) {
      return { label: `${formatNumber(Math.abs(reductionPercent), 0)}% higher`, className: `increased` };
    }
    return { label: `0% change`, className: `unchanged` };
  }

  for (var itemIndex = 0; itemIndex < items.length; itemIndex++) {
    var item = items[itemIndex];
    item.currentCost = item.current ? computeApplianceCost(item.current, settings) : null;
    item.upgradedCost = item.upgraded ? computeApplianceCost(item.upgraded, settings) : null;
    if (item.currentCost !== null) {
      currentTotalCost += item.currentCost;
      currentTotalCostCount++;
    }
    if (item.upgradedCost !== null) {
      upgradedTotalCost += item.upgradedCost;
      upgradedTotalCostCount++;
    }
    var currentEnergy = item.current ? computeApplianceEnergyKwh(item.current) : null;
    var upgradedEnergy = item.upgraded ? computeApplianceEnergyKwh(item.upgraded) : null;
    if (currentEnergy !== null) {
      currentTotalEnergy += currentEnergy;
      currentTotalEnergyCount++;
    }
    if (upgradedEnergy !== null) {
      upgradedTotalEnergy += upgradedEnergy;
      upgradedTotalEnergyCount++;
    }
    item.sortCost = Math.max(
      item.currentCost === null ? 0 : Math.abs(item.currentCost),
      item.upgradedCost === null ? 0 : Math.abs(item.upgradedCost)
    );
    maxCost = Math.max(maxCost, item.sortCost);
  }
  items.sort(function (a, b) { return b.sortCost - a.sortCost; });

  function formatCost(value) {
    if (value === null || value === undefined) return `—`;
    return value < 0 ? `-$${formatNumber(Math.abs(value))}` : `$${formatNumber(value)}`;
  }

  function renderCostBar(home, appliance, value) {
    var width = value === null || maxCost <= 0 ? 0 : (Math.abs(value) / maxCost) * 100;
    var energyKwh = appliance ? computeApplianceEnergyKwh(appliance) : null;
    var energyValue = energyKwh === null ? `—` : formatNumber(energyKwh, 0);
    var energyDescription = energyKwh === null ? `not available` : `${formatNumber(energyKwh, 0)} kWh per year`;
    var homeLabel = home === `current` ? `Current Home` : `Upgraded Home`;
    return `<div class="appliance-cost-bar-row ${home}-home" aria-label="${homeLabel} energy ${energyDescription}; annual appliance cost ${formatCost(value)} per year">
      <span class="appliance-cost-track"><i style="width:${width.toFixed(1)}%;"></i></span>
      <span class="appliance-energy-value">${energyValue}</span>
      <strong>${formatCost(value)}</strong>
    </div>`;
  }

  var rows = ``;
  for (var rowIndex = 0; rowIndex < items.length; rowIndex++) {
    var row = items[rowIndex];
    var reduction = getReduction(row.currentCost, row.upgradedCost);
    rows += `<div class="appliance-cost-row">
      <div class="appliance-cost-name"><i class="swatch-dot" style="background-color:${getApplianceSeriesPalette(row.name)};"></i><span>${escapeHtml(row.name)}</span></div>
      <div class="appliance-cost-bars current-home">
        ${renderCostBar(`current`, row.current, row.currentCost)}
      </div>
      <div class="appliance-cost-bars upgraded-home">
        ${renderCostBar(`upgraded`, row.upgraded, row.upgradedCost)}
      </div>
      <strong class="appliance-cost-reduction ${reduction.className}">${reduction.label}</strong>
    </div>`;
  }

  var totalReduction = getReduction(
    currentTotalCostCount ? currentTotalCost : null,
    upgradedTotalCostCount ? upgradedTotalCost : null
  );
  rows += `<div class="appliance-cost-row appliance-cost-total">
    <strong class="appliance-cost-name">Total</strong>
    <div class="appliance-cost-bars current-home">
      <div class="appliance-cost-bar-row current-home"><span aria-hidden="true"></span><span class="appliance-energy-value">${currentTotalEnergyCount ? formatNumber(currentTotalEnergy, 0) : `—`}</span><strong>${formatCost(currentTotalCostCount ? currentTotalCost : null)}</strong></div>
    </div>
    <div class="appliance-cost-bars upgraded-home">
      <div class="appliance-cost-bar-row upgraded-home"><span aria-hidden="true"></span><span class="appliance-energy-value">${upgradedTotalEnergyCount ? formatNumber(upgradedTotalEnergy, 0) : `—`}</span><strong>${formatCost(upgradedTotalCostCount ? upgradedTotalCost : null)}</strong></div>
    </div>
    <strong class="appliance-cost-reduction ${totalReduction.className}">${totalReduction.label}</strong>
  </div>`;

  return `<section class="appliance-cost-chart" aria-label="Annual cost by appliance">
    <div class="appliance-cost-chart-heading">
      <div>
        <h3>Annual cost by appliance</h3>
      </div>
    </div>
    <div class="appliance-cost-home-headings">
      <div class="appliance-cost-home-heading-cell current-home">
        <h4 class="appliance-cost-home-title">Current Home</h4>
      </div>
      <div class="appliance-cost-home-heading-cell upgraded-home">
        <h4 class="appliance-cost-home-title">Upgraded Home</h4>
      </div>
    </div>
    <div class="appliance-cost-columns" aria-hidden="true">
      <span>Appliance</span>
      <div class="appliance-cost-unit-cell current-home"><span>kWh/yr</span><span class="cost-unit">$/yr</span></div>
      <div class="appliance-cost-unit-cell upgraded-home"><span>kWh/yr</span><span class="cost-unit">$/yr</span></div>
      <strong>Reduction</strong>
    </div>
    <div class="appliance-cost-chart-rows">${rows}</div>
  </section>`;
}

function buildApplianceCostPieLegendHtml(baseline, upgraded, settings) {
  var entries = [];
  var seen = Object.create(null);

  function addHome(rapidData) {
    if (!rapidData) return;
    for (var i = 0; i < rapidData.appliances.length; i++) {
      var appliance = rapidData.appliances[i];
      if (isSolarAppliance(appliance) || computeApplianceCost(appliance, settings) <= 0) continue;
      var key = appliance.name.trim().toLowerCase();
      if (seen[key]) continue;
      seen[key] = true;
      entries.push(`<span role="listitem"><i style="background-color:${getApplianceSeriesPalette(appliance.name)};"></i>${escapeHtml(appliance.name)}</span>`);
    }
  }

  addHome(baseline);
  addHome(upgraded);
  if (entries.length === 0) return ``;
  return `<div class="appliance-cost-pie-legend" role="list" aria-label="Pie chart colour key">${entries.join(``)}</div>`;
}

function buildSolarComparisonHtml(baseline, upgraded, settings) {
  if (appState.settings.showSolarComparison === false) return ``;

  if (!baseline) {
    return `<section class="solar-comparison" aria-label="Solar generation and annual savings">
      <h3>Solar generation vs electricity use</h3>
      <p class="solar-comparison-note">Upload the Current Home RapidRate™ data to compare solar generation, electricity use, and bill savings.</p>
    </section>`;
  }

  function getSolarProfile(rapidData) {
    if (!rapidData) return null;
    var hasSolar = false;
    var solarKwh = 0;
    for (var i = 0; i < rapidData.appliances.length; i++) {
      var appliance = rapidData.appliances[i];
      if (isSolarAppliance(appliance)) {
        hasSolar = true;
        solarKwh += Math.abs(Number(appliance.elecKwh) || 0);
      }
    }
    var annualCost = computeAnnualCost(rapidData, settings);
    return {
      hasSolar: hasSolar,
      solarKwh: solarKwh,
      electricUseKwh: annualCost ? annualCost.grossElecKwh : 0,
      grossCost: annualCost ? annualCost.grossCost : 0,
      netCost: annualCost ? annualCost.netCost : 0,
      billSavings: annualCost ? annualCost.billSavings : 0
    };
  }

  var current = getSolarProfile(baseline);
  var upg = getSolarProfile(upgraded);

  function renderSolarHomeGraph(home, profile) {
    var isCurrent = home === `current`;
    var homeLabel = isCurrent ? `Current Home` : `Upgraded Home`;
    var phaseLabel = isCurrent ? `Before upgrade` : `After upgrade`;
    if (!profile) {
      return `<section class="solar-home-graph ${home}-home" aria-label="${phaseLabel}, ${homeLabel}, awaiting data">
        <div class="solar-home-graph-heading"><span>${phaseLabel}</span><h4>${homeLabel}</h4></div>
        <div class="solar-coverage-summary"><strong>—</strong><span>Awaiting home data</span></div>
        <div class="solar-coverage-track" aria-hidden="true"></div>
        <div class="solar-usage-values"><div><span>Electricity used</span><strong>Awaiting data</strong></div><div><span>Solar generated</span><strong>Awaiting data</strong></div></div>
        <div class="solar-savings-callout"><span>Estimated annual bill saving</span><strong>—</strong></div>
      </section>`;
    }

    var hasUsage = profile.electricUseKwh > 0;
    var coveragePercent = hasUsage ? (profile.solarKwh / profile.electricUseKwh) * 100 : null;
    var fillPercent = coveragePercent === null ? 0 : Math.min(100, coveragePercent);
    var coverageLabel = coveragePercent === null ? `—` : `${formatNumber(coveragePercent, 0)}%`;
    var coverageDescription = !hasUsage
      ? `No electricity use recorded`
      : (coveragePercent > 100
        ? `${formatNumber(profile.solarKwh - profile.electricUseKwh, 1)} kWh generated above use`
        : (profile.hasSolar ? `of annual electricity use` : `No solar generation recorded`));
    var generationLabel = profile.hasSolar
      ? `${formatNumber(profile.solarKwh, 1)} kWh/yr`
      : `No solar · 0 kWh/yr`;
    var useLabel = `${formatNumber(profile.electricUseKwh, 1)} kWh/yr`;
    var savingsLabel = `$${formatNumber(profile.billSavings)}/yr`;
    var coverageAria = coveragePercent === null
      ? `${homeLabel}: no electricity use recorded`
      : `${homeLabel}: solar generation equals ${formatNumber(coveragePercent, 0)} percent of annual electricity use`;

    return `<section class="solar-home-graph ${home}-home" aria-label="${phaseLabel}, ${coverageAria}">
      <div class="solar-home-graph-heading"><span>${phaseLabel}</span><h4>${homeLabel}</h4></div>
      <div class="solar-coverage-summary"><strong>${coverageLabel}</strong><span>${coverageDescription}</span></div>
      <div class="solar-coverage-track" role="img" aria-label="${coverageAria}">
        <i style="width:${fillPercent.toFixed(1)}%;"></i>
      </div>
      <div class="solar-usage-values">
        <div><span>Electricity used</span><strong>${useLabel}</strong></div>
        <div><span>Solar generated</span><strong>${generationLabel}</strong></div>
      </div>
      <div class="solar-savings-callout">
        <span>Estimated annual bill saving</span><strong>${savingsLabel}</strong>
      </div>
      <p class="solar-bill-cost">Before solar $${formatNumber(profile.grossCost)}/yr · after $${formatNumber(profile.netCost)}/yr</p>
    </section>`;
  }

  return `<section class="solar-comparison" aria-label="Solar generation and annual savings comparison">
    <div class="solar-comparison-heading">
      <h3>Solar generation vs electricity use</h3>
    </div>
    <div class="solar-home-graph-grid">
      ${renderSolarHomeGraph(`current`, current)}
      ${renderSolarHomeGraph(`upgraded`, upg)}
    </div>
  </section>`;
}

function renderAwaitingPages() {
  var averageHomeStarRating = Number(appState.settings.averageHomeStarRating);
  if (!isFinite(averageHomeStarRating)) averageHomeStarRating = 3.0;
  averageHomeStarRating = Math.max(0, Math.min(10, averageHomeStarRating));

  return `
    <section class="a4-page" aria-label="Page 1 of 2 — Home Envelope and Comfort">
      <div class="report-title-band">
        <div class="report-title-layout">
          <img class="report-main-logo" src="${ENFORT_MAIN_LOGO_DATA_URI}" alt="Enfort">
          <div class="report-title-content">
            <span class="report-kicker">HOME ENERGY &amp; COMFORT ASSESSMENT</span>
            <h1>Awaiting Home Assessment</h1>
            <p class="report-title-lede">
              <span>Upload the Magicplan survey and RapidRate™ Whole of Home data to build this report.</span>
            </p>
          </div>
        </div>
      </div>
      <div class="rating-hero">
        ${buildCurrentRatingSummaryHtml(null, null, averageHomeStarRating)}
      </div>
      <div class="a4-body">
        <div class="comfort-section">
          <div class="rpt-section-head report-section-head-clean">
            <h2>${escapeHtml(appState.copy.comfortHeading)}</h2>
            <span class="rpt-section-tag">Current Home &amp; Upgraded Home comparison</span>
          </div>
          <div class="leaf-card comfort-rating-card awaiting-card">
            ${buildSteppedComfortHtml(null, null)}
          </div>
        </div>
        ${buildPriorityPathwaysHtml(`Editable in studio settings`)}
      </div>
      <div class="a4-footer">
        <span>Enfort Pty Ltd · RapidRate™ Whole of Home Studio</span>
        <span class="a4-page-num">Page 1 of 2</span>
      </div>
    </section>

    <section class="a4-page" aria-label="Page 2 of 2 — Appliance Data">
      <div class="report-running-band">
        <h2 class="report-running-title">Appliance Performance</h2>
        <div class="report-running-brand">
          <span class="report-running-sub">Awaiting RapidRate™ CSV</span>
          <img class="report-en-mark" src="${ENFORT_EN_LOGO_DATA_URI}" alt="Enfort">
        </div>
      </div>
      <div class="a4-body">
        <div class="awaiting-panel">
          <div class="awaiting-card">
            <div class="rpt-label-inline">Appliance data</div>
            <h2 class="rpt-subhead" style="font-size:12pt; font-weight:400;">Upload the Current Home RapidRate™ CSV</h2>
            <p class="rpt-prose">
              Page 2 will show the emissions breakdown, estimated running cost and unit-labelled appliance energy, cost and emissions table.
            </p>
          </div>
        </div>
      </div>
      <div class="a4-footer">
        <span>Enfort Pty Ltd · Assessment Record</span>
        <span class="a4-page-num">Page 2 of 2</span>
      </div>
    </section>
  `;
}

function renderStaticA4Report() {
  var mp = appState.magicplan;
  var base = appState.baseline;
  var upg = appState.upgraded;
  var cfg = appState.settings;

  if (!mp && !base) {
    return renderAwaitingPages();
  }

  var address = cfg.address || (base ? inferAddressFromFilename(base.filename) : inferAddressFromFilename(mp.filename)) || `Property Assessment`;
  var assessor = cfg.assessor || (mp && mp.author) || `Accredited Assessor`;
  var assessDate = cfg.assessmentDate || (mp && mp.projectDate) || `Current Assessment`;
  var areaVal = mp && mp.livingArea ? `${mp.livingArea.toFixed(1)} m²` : `—`;
  var averageHomeStarRating = Number(cfg.averageHomeStarRating);
  if (!isFinite(averageHomeStarRating)) averageHomeStarRating = 3.0;
  averageHomeStarRating = Math.max(0, Math.min(10, averageHomeStarRating));
  var currentRatingSummaryHtml = buildCurrentRatingSummaryHtml(base, upg, averageHomeStarRating);

  var baseCost = base ? computeAnnualCost(base, cfg) : null;
  var upgCost = upg ? computeAnnualCost(upg, cfg) : null;

  var isApt = mp ? mp.isApartment : cfg.dwellingTypeFallback === `apartment`;
  var hasEaves = mp ? mp.hasDeepEaves : false;

  var baseComfort = (base && base.heatingMj !== null && base.coolingMj !== null)
    ? evaluateThermalComfort(base.coolingMj, base.heatingMj, cfg.climateZone, isApt, hasEaves)
    : null;
  var upgComfort = (upg && upg.heatingMj !== null && upg.coolingMj !== null)
    ? evaluateThermalComfort(upg.coolingMj, upg.heatingMj, cfg.climateZone, isApt, true)
    : null;

  /* ---------------- PAGE 1: ENVELOPE & COMFORT ---------------- */

  var comfortVisualHtml = buildSteppedComfortHtml(baseComfort, upgComfort);

  var page1 = `
    <section class="a4-page" aria-label="Page 1 of 2 — Home Envelope and Comfort">
      <div class="report-title-band">
        <div class="report-title-layout">
          <img class="report-main-logo" src="${ENFORT_MAIN_LOGO_DATA_URI}" alt="Enfort">
          <div class="report-title-content">
            <span class="report-kicker">HOME ENERGY &amp; COMFORT ASSESSMENT</span>
            <h1 class="report-address">${escapeHtml(address)}</h1>
            <p class="report-title-lede">
              <span><strong>Assessment date</strong> ${escapeHtml(assessDate)}</span>
              <span><strong>Assessor</strong> ${escapeHtml(assessor)}</span>
              <span><strong>House area</strong> ${escapeHtml(areaVal)}</span>
            </p>
            <p class="report-source-note">Results shown are estimates based on Magicplan survey inputs and RapidRate™ Whole of Home calculations.</p>
          </div>
        </div>
      </div>

      <div class="rating-hero">
        ${currentRatingSummaryHtml}
      </div>

      <div class="a4-body">
        <div class="comfort-section">
          <div class="rpt-section-head report-section-head-clean">
            <h2>${escapeHtml(appState.copy.comfortHeading)}</h2>
            <span class="rpt-section-tag">Current Home &amp; Upgraded Home comparison</span>
          </div>
          <div class="leaf-card comfort-rating-card">
            ${comfortVisualHtml}
          </div>
        </div>

        ${buildPriorityPathwaysHtml(`Sequenced Action Plan`)}
      </div>

      <div class="a4-footer">
        <span>Enfort Home Envelope &amp; Comfort · RapidRate™ Whole of Home · enfort.com.au</span>
        <span class="a4-page-num">Page 1 of 2</span>
      </div>
    </section>
  `;

  /* ---------------- PAGE 2: APPLIANCE PERFORMANCE ---------------- */
  var applianceCostComparisonHtml = buildApplianceCostComparisonHtml(base, upg, cfg);
  var applianceCostPiesHtml = ``;
  if (cfg.showApplianceCostPies !== false) {
    var currentCostDonutHtml = buildApplianceCostDonutSvg(base, baseCost ? baseCost.netCost : null, cfg, `Current Home`);
    var upgradedCostDonutHtml = buildApplianceCostDonutSvg(upg, upgCost ? upgCost.netCost : null, cfg, `Upgraded Home`);
    var applianceCostPieLegendHtml = buildApplianceCostPieLegendHtml(base, upg, cfg);
    applianceCostPiesHtml = `<div class="appliance-cost-pies">
      <section class="appliance-cost-pie-card current-home">
        <h3>Current Home</h3>
        ${currentCostDonutHtml}
      </section>
      <section class="appliance-cost-pie-card upgraded-home">
        <h3>Upgraded Home</h3>
        ${upgradedCostDonutHtml}
      </section>
    </div>
    ${applianceCostPieLegendHtml}`;
  }
  var solarComparisonHtml = buildSolarComparisonHtml(base, upg, cfg);

  var page2 = `
    <section class="a4-page" aria-label="Page 2 of 2 — Appliance Data">
      <div class="report-running-band">
        <h2 class="report-running-title">${escapeHtml(address)} — Appliance Performance</h2>
        <div class="report-running-brand">
          <span class="report-running-sub">${escapeHtml(assessDate)}</span>
          <img class="report-en-mark" src="${ENFORT_EN_LOGO_DATA_URI}" alt="Enfort">
        </div>
      </div>

      <div class="a4-body">
        <div>
          <div class="rpt-section-head report-section-head-clean">
            <h2>Appliance Cost Comparison</h2>
            <span class="rpt-section-tag">${base ? `Annual modelled values` : `Awaiting RapidRate™ CSV`}</span>
          </div>
          ${applianceCostPiesHtml}
          ${applianceCostComparisonHtml}
        </div>

        ${solarComparisonHtml}

      </div>

      <div class="a4-footer">
        <span>Enfort Pty Ltd · RapidRate™ Whole of Home · ${escapeHtml(assessDate)}</span>
        <span class="a4-page-num">Page 2 of 2</span>
      </div>
    </section>
  `;

  return page1 + page2;
}
