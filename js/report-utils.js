/* ============================================================
   COST & EMISSIONS CALCULATIONS
   ============================================================ */
function isSolarAppliance(appliance) {
  return !!appliance && String(appliance.name || ``).toLowerCase().indexOf(`solar`) !== -1;
}

function computeAnnualCost(rapidData, settings) {
  if (!rapidData || !rapidData.total) return null;
  var elecRate = (Number(settings.elecRateCents) || 34.0) / 100.0;
  var gasRate = (Number(settings.gasRateCents) || 4.2) / 100.0;
  var fitRate = (Number(settings.fitRateCents) || 5.0) / 100.0;

  var grossElecKwh = 0;
  var solarKwh = 0;
  var totalGasMj = rapidData.total.gasMj + rapidData.total.lpgMj;

  for (var i = 0; i < rapidData.appliances.length; i++) {
    var ap = rapidData.appliances[i];
    if (isSolarAppliance(ap)) {
      solarKwh += Math.abs(ap.elecKwh);
    } else {
      grossElecKwh += Math.max(0, ap.elecKwh);
    }
  }

  var elecCost = grossElecKwh * elecRate;
  var gasCost = totalGasMj * gasRate;
  var solarCredit = solarKwh * fitRate;
  var grossCost = elecCost + gasCost;
  var netCost = Math.max(0, grossCost - solarCredit);
  var roundedGrossCost = Math.round(grossCost);
  var roundedNetCost = Math.round(netCost);

  return {
    grossElecKwh: grossElecKwh,
    solarKwh: solarKwh,
    totalGasMj: totalGasMj,
    elecCost: Math.round(elecCost),
    gasCost: Math.round(gasCost),
    solarCredit: Math.round(solarCredit),
    grossCost: roundedGrossCost,
    billSavings: Math.max(0, roundedGrossCost - roundedNetCost),
    netCost: roundedNetCost
  };
}

function computeApplianceCost(ap, settings) {
  var elecRate = (Number(settings.elecRateCents) || 34.0) / 100.0;
  var gasRate = (Number(settings.gasRateCents) || 4.2) / 100.0;
  var fitRate = (Number(settings.fitRateCents) || 5.0) / 100.0;

  if (isSolarAppliance(ap)) {
    return -Math.round(Math.abs(ap.elecKwh) * fitRate);
  }
  return Math.round((ap.elecKwh * elecRate) + ((ap.gasMj + ap.lpgMj) * gasRate));
}

function computeApplianceEnergyKwh(ap) {
  if (!ap) return null;
  if (isSolarAppliance(ap)) {
    return Math.abs(Number(ap.elecKwh) || 0);
  }
  var elecKwh = Math.max(0, Number(ap.elecKwh) || 0);
  var otherEnergyMj = Math.max(0, Number(ap.gasMj) || 0)
    + Math.max(0, Number(ap.lpgMj) || 0)
    + Math.max(0, Number(ap.otherMj) || 0);
  return elecKwh + (otherEnergyMj / 3.6);
}

function escapeHtml(str) {
  if (str === undefined || str === null) return ``;
  return String(str)
    .replace(/&/g, `&amp;`)
    .replace(/</g, `&lt;`)
    .replace(/>/g, `&gt;`)
    .replace(/"/g, `&quot;`)
    .replace(/'/g, `&#39;`);
}

function formatNumber(n, decimals) {
  if (n === null || n === undefined || isNaN(n)) return `—`;
  return Number(n).toLocaleString(`en-GB`, {
    minimumFractionDigits: decimals || 0,
    maximumFractionDigits: decimals || 0
  });
}

/* ============================================================
   STATIC INLINE VECTOR SVG BUILDERS
   ============================================================ */
var STAR_RATING_BANDS = [
  { label: `Below average`, className: `below-average`, start: 0, end: 3 },
  { label: `Average`, className: `average`, start: 3, end: 3.6 },
  { label: `Above average`, className: `above-average`, start: 3.6, end: 5.1 },
  { label: `Excellent`, className: `excellent`, start: 5.1, end: 7 },
  { label: `Well above average`, className: `well-above-average`, start: 7, end: 10 }
];

function getStarRatingBand(stars) {
  var rating = Number(stars);
  if (!isFinite(rating)) return null;
  rating = Math.round(rating * 10) / 10;

  for (var i = 0; i < STAR_RATING_BANDS.length; i++) {
    var band = STAR_RATING_BANDS[i];
    if (rating >= band.start && (rating < band.end || i === STAR_RATING_BANDS.length - 1)) {
      return band;
    }
  }
  return rating < 0 ? STAR_RATING_BANDS[0] : STAR_RATING_BANDS[STAR_RATING_BANDS.length - 1];
}

function buildStarRatingSvg(rapidData, average, home) {
  var w = 400;
  var compressHighRatings = appState.settings.starRatingScale === `compressed`;
  var h = 58;
  var padL = 22;
  var padR = 22;
  var trackW = w - padL - padR;
  var trackY = 21;
  var isUpgraded = home === `upgraded-home`;
  var homeLabel = isUpgraded ? `Upgraded Home` : `Current Home`;
  var compressedOffsets = [0, 0.0388, 0.073, 0.1118];
  var compressedScaleEnd = 0.7 + compressedOffsets[3];
  var rating = rapidData && rapidData.starRating !== null && isFinite(Number(rapidData.starRating))
    ? Math.max(0, Math.min(10, Number(rapidData.starRating)))
    : null;

  function xPos(stars) {
    var clamped = Math.max(0, Math.min(10, stars));
    if (compressHighRatings) {
      if (clamped <= 7) {
        return padL + ((clamped / 10) / compressedScaleEnd) * trackW;
      }
      var highRating = clamped - 7;
      var wholeStars = Math.floor(highRating);
      var fraction = highRating - wholeStars;
      var startOffset = compressedOffsets[wholeStars];
      var endOffset = compressedOffsets[Math.min(wholeStars + 1, 3)];
      var compressedPosition = 0.7 + startOffset + ((endOffset - startOffset) * fraction);
      return padL + (compressedPosition / compressedScaleEnd) * trackW;
    }
    return padL + (clamped / 10) * trackW;
  }

  var x6 = xPos(6.0);
  var x7 = xPos(7.0);
  var x10 = xPos(10.0);
  var avgX = xPos(average);
  var scaleDescription = compressHighRatings ? `; ratings above 7 are compressed` : ``;
  var unavailablePatternId = `unattainable-stars-${home}`;
  var svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="100%" role="img" aria-label="${homeLabel} 10-star rating with average-home and new-home markers; ratings from 8 to 10 are shown as unattainable${scaleDescription}">`;
  svg += `<defs><pattern id="${unavailablePatternId}" width="5" height="5" patternUnits="userSpaceOnUse"><rect width="5" height="5" fill="var(--report-track-alt)"/><path d="M-1 1L1 -1M0 5L5 0M4 6L6 4" stroke="#8c929a" stroke-width="0.7" opacity="0.65"/></pattern></defs>`;
  svg += `<rect x="${padL}" y="${trackY - 9}" width="${trackW}" height="18" fill="var(--report-track)"/>`;
  for (var band = 0; band < STAR_RATING_BANDS.length; band++) {
    var segment = STAR_RATING_BANDS[band];
    var segmentX = xPos(segment.start);
    var segmentWidth = xPos(segment.end) - segmentX;
    svg += `<rect x="${segmentX}" y="${trackY - 9}" width="${segmentWidth}" height="18" fill="${band % 2 ? `var(--report-track-alt)` : `var(--report-track)`}"/>`;
  }
  svg += `<rect x="${x7}" y="${trackY - 9}" width="${x10 - x7}" height="18" fill="url(#${unavailablePatternId})"/>`;
  svg += `<rect x="${padL}" y="${trackY - 9}" width="${trackW}" height="18" fill="none" stroke="var(--report-rule)" stroke-width="1.5"/>`;
  svg += `<line x1="${x6}" y1="${trackY - 12}" x2="${x6}" y2="${trackY + 14}" stroke="var(--report-rule)" stroke-width="1.5" stroke-dasharray="4,3"/>`;
  svg += `<line x1="${x7}" y1="${trackY - 11}" x2="${x7}" y2="${trackY + 14}" stroke="#8c929a" stroke-width="1.5" stroke-dasharray="2,2"/>`;

  for (var s = 0; s <= 10; s++) {
    var tx = xPos(s);
    var isUnavailableRating = s >= 8;
    var tickFontSize = compressHighRatings && isUnavailableRating ? 9.5 : 12;
    var tickColor = isUnavailableRating ? `#8c929a` : `var(--on-surface-variant)`;
    svg += `<line x1="${tx}" y1="${trackY + 9}" x2="${tx}" y2="${trackY + 14}" stroke="${tickColor}" stroke-width="1"/>`;
    svg += `<text x="${tx}" y="${trackY + 29}" text-anchor="middle" font-family="Inter, sans-serif" font-size="${tickFontSize}" fill="${tickColor}">${s}★</text>`;
  }
  if (rating !== null) {
    var markerX = xPos(rating);
    svg += `<rect x="${padL}" y="${trackY - 7}" width="${Math.max(2, markerX - padL)}" height="14" rx="2" fill="var(--home-accent)"/>`;
    svg += `<line x1="${markerX}" y1="${trackY - 13}" x2="${markerX}" y2="${trackY + 13}" stroke="var(--home-accent)" stroke-width="3"/>`;
  }

  svg += `<line x1="${avgX}" y1="${trackY - 14}" x2="${avgX}" y2="${trackY + 13}" stroke="var(--tertiary)" stroke-width="3" stroke-dasharray="3,2"/>`;
  svg += `<circle cx="${x6}" cy="${trackY}" r="3" fill="var(--surface-container-low)" stroke="var(--report-rule)" stroke-width="1.5"/>`;
  svg += `</svg>`;
  return svg;
}

function buildComfortMeterHtml(title, rating, season) {
  var width = 280;
  var height = 72;
  var baseline = 65;
  var firstStepHeight = 8;
  var svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="100%" role="img" aria-label="${title}, rated ${rating.bars} out of 5">`;

  for (var bar = 0; bar < 5; bar++) {
    var barHeight = firstStepHeight * (bar + 1);
    var barY = baseline - barHeight;
    var filled = bar < rating.bars;
    svg += `<rect x="${5 + bar * 54}" y="${barY}" width="46" height="${barHeight}" rx="2" fill="${filled ? `var(--home-accent)` : `var(--report-track)`}" stroke="${filled ? `var(--home-accent)` : `var(--report-rule)`}" stroke-width="1.5"/>`;
  }
  svg += `</svg>`;

  var summary = rating.bars === 3
    ? `has moderate ${season}-weather comfort`
    : `is ${rating.label.charAt(0).toLowerCase()}${rating.label.slice(1)}`;

  return `<div class="comfort-meter comfort-meter-${season}">
    <div class="comfort-meter-heading"><span>${title} weather comfort</span><strong>${rating.bars}/5</strong></div>
    <div class="comfort-meter-chart">${svg}</div>
    <p class="comfort-current-summary">At ${rating.bars}/5, this home ${summary}.</p>
  </div>`;
}

function buildAnnualComfortHtml(currentComfort, upgradedComfort) {
  function getPercentage(comfort, key) {
    if (!comfort || !comfort.duration) return null;
    var percentage = Number(comfort.duration[key]);
    if (!isFinite(percentage)) return null;
    return Math.max(0, Math.min(100, Math.round(percentage)));
  }

  var items = [
    { key: `heating`, label: `Needs Heating`, durationKey: `needsHeatingPct`, description: `Share of the year when heating is needed.` },
    { key: `comfortable`, label: `Comfortable`, durationKey: `comfortablePct`, description: `Share of the year when no heating or cooling is required.` },
    { key: `cooling`, label: `Needs Cooling`, durationKey: `needsCoolingPct`, description: `Share of the year when cooling is needed.` }
  ];
  items.forEach(function (item) {
    item.current = getPercentage(currentComfort, item.durationKey);
    item.upgraded = getPercentage(upgradedComfort, item.durationKey);
  });
  items.sort(function (a, b) {
    return Math.max(b.current || 0, b.upgraded || 0) - Math.max(a.current || 0, a.upgraded || 0);
  });

  function renderHomeBar(item, home) {
    var percentage = item[home];
    var homeLabel = home === `current` ? `Current Home` : `Upgraded Home`;
    var accentClass = home === `current` ? `current-home` : `upgraded-home`;
    var value = percentage === null ? `—` : `${percentage}%`;
    var ariaValue = percentage === null ? `not available` : `${percentage}% of the year`;
    var barWidth = percentage === null ? 0 : percentage;
    return `<td class="comfort-hours-value ${accentClass}">
      <div class="comfort-hours-value-inner" role="img" aria-label="${homeLabel}, ${item.label}: ${ariaValue}">
        <strong>${value}</strong>
        <span class="comfort-hours-chart-bar"><span style="width:${barWidth}%;"></span></span>
      </div>
    </td>`;
  }

  var rows = items.map(function (item) {
    return `<tr class="comfort-hours-${item.key}">
      ${renderHomeBar(item, `current`)}
      <th scope="row" class="comfort-hours-description"><strong>${item.label}</strong><span>${item.description}</span></th>
      ${renderHomeBar(item, `upgraded`)}
    </tr>`;
  }).join(``);

  return `<div class="comfort-hours">
    <div class="comfort-hours-title">Annual comfort estimate</div>
    <table class="comfort-hours-table">
      <colgroup><col><col class="comfort-hours-copy-column"><col></colgroup>
      <thead><tr><th scope="col" class="current-home-heading">Current Home</th><th scope="col"></th><th scope="col" class="upgraded-home-heading">Upgraded Home</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
  </div>`;
}

function buildComfortHomePanelHtml(comfort, home) {
  var isUpgraded = home === `upgraded`;
  var title = isUpgraded ? `Upgraded Home` : `Current Home`;
  var panel = `<section class="comfort-home-panel ${isUpgraded ? `upgraded-home` : `current-home`}">
    <div class="comfort-home-heading">
      <h3>${title}</h3>
    </div>`;

  if (!comfort) {
    var missingText = isUpgraded
      ? `Upload the required Upgraded Home Variation RapidRate™ CSV to compare this home.`
      : `Upload the Current Home RapidRate™ CSV to show current-home comfort.`;
    return `${panel}<p class="comfort-awaiting">${missingText}</p></section>`;
  }

  return `${panel}
    <div class="comfort-meter-list">
      ${buildComfortMeterHtml(`Cold`, comfort.cold, `cold`)}
      ${buildComfortMeterHtml(`Hot`, comfort.hot, `hot`)}
    </div>
  </section>`;
}

function buildSteppedComfortHtml(currentComfort, upgradedComfort) {
  return `<div class="comfort-comparison-grid">
    ${buildComfortHomePanelHtml(currentComfort, `current`)}
    ${buildComfortHomePanelHtml(upgradedComfort, `upgraded`)}
    ${buildAnnualComfortHtml(currentComfort, upgradedComfort)}
  </div>`;
}

function getApplianceSeriesPalette(name) {
  var n = name.toLowerCase();
  if (n.indexOf(`space heat`) !== -1) return `var(--baseline-coral)`;
  if (n.indexOf(`water heat`) !== -1) return `var(--tertiary)`;
  if (n.indexOf(`plug`) !== -1) return `var(--primary)`;
  if (n.indexOf(`space cool`) !== -1) return `var(--data-4)`;
  if (n.indexOf(`cook`) !== -1 || n.indexOf(`oven`) !== -1) return `var(--secondary)`;
  if (n.indexOf(`light`) !== -1) return `var(--outline)`;
  if (n.indexOf(`solar`) !== -1) return `var(--efficiency-teal)`;
  return `var(--on-surface-variant)`;
}

function buildApplianceCostDonutSvg(rapidData, netAnnualCost, settings, homeLabel) {
  var size = 240;
  var cx = size / 2;
  var cy = size / 2;
  var rOuter = 104;
  var rInner = 62;

  var slices = [];
  var totalPositiveCost = 0;

  for (var i = 0; rapidData && i < rapidData.appliances.length; i++) {
    var ap = rapidData.appliances[i];
    if (isSolarAppliance(ap)) continue;
    var applianceCost = computeApplianceCost(ap, settings);
    if (applianceCost > 0) {
      totalPositiveCost += applianceCost;
      slices.push({
        name: ap.name,
        value: applianceCost,
        color: getApplianceSeriesPalette(ap.name)
      });
    }
  }

  var costLabel = netAnnualCost === null || netAnnualCost === undefined ? `awaiting data` : `$${formatNumber(netAnnualCost)} per year`;
  var svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" role="img" aria-label="${homeLabel} appliance cost mix with net annual cost ${costLabel}">`;
  var startAngle = -Math.PI / 2;

  if (totalPositiveCost <= 0) {
    svg += `<circle cx="${cx}" cy="${cy}" r="${(rOuter + rInner) / 2}" fill="none" stroke="var(--surface-container)" stroke-width="${rOuter - rInner}"/>`;
  }

  for (var s = 0; s < slices.length; s++) {
    var slice = slices[s];
    var frac = slice.value / totalPositiveCost;
    var angle = frac * Math.PI * 2;
    var endAngle = startAngle + angle;

    if (frac >= 0.999) {
      svg += `<circle cx="${cx}" cy="${cy}" r="${(rOuter + rInner) / 2}" fill="none" stroke="${slice.color}" stroke-width="${rOuter - rInner}"/>`;
    } else {
      var largeArc = angle > Math.PI ? 1 : 0;
      var x1 = cx + rOuter * Math.cos(startAngle);
      var y1 = cy + rOuter * Math.sin(startAngle);
      var x2 = cx + rOuter * Math.cos(endAngle);
      var y2 = cy + rOuter * Math.sin(endAngle);
      var x3 = cx + rInner * Math.cos(endAngle);
      var y3 = cy + rInner * Math.sin(endAngle);
      var x4 = cx + rInner * Math.cos(startAngle);
      var y4 = cy + rInner * Math.sin(startAngle);

      var d = `M ${x1.toFixed(2)} ${y1.toFixed(2)} A ${rOuter} ${rOuter} 0 ${largeArc} 1 ${x2.toFixed(2)} ${y2.toFixed(2)} L ${x3.toFixed(2)} ${y3.toFixed(2)} A ${rInner} ${rInner} 0 ${largeArc} 0 ${x4.toFixed(2)} ${y4.toFixed(2)} Z`;
      svg += `<path d="${d}" fill="${slice.color}" stroke="var(--surface-container-low)" stroke-width="1.4"><title>${escapeHtml(slice.name)}: $${formatNumber(slice.value)} per year</title></path>`;
    }
    startAngle = endAngle;
  }

  svg += `<circle cx="${cx}" cy="${cy}" r="${rInner - 1}" fill="var(--surface-container-low)"/>`;
  svg += `<text x="${cx}" y="${cy - 16}" text-anchor="middle" font-family="Inter, sans-serif" font-size="11" font-weight="600" letter-spacing="0.06em" fill="var(--on-surface-variant)">NET ANNUAL COST</text>`;
  svg += `<text x="${cx}" y="${cy + 14}" text-anchor="middle" font-family="Libre Caslon Text, serif" font-size="27" fill="var(--on-surface)">${netAnnualCost === null || netAnnualCost === undefined ? `—` : `$${formatNumber(netAnnualCost)}`}</text>`;
  svg += `<text x="${cx}" y="${cy + 33}" text-anchor="middle" font-family="Inter, sans-serif" font-size="11" fill="var(--on-surface-variant)">per year</text>`;
  svg += `</svg>`;
  return svg;
}
