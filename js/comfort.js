/* ============================================================
   THERMAL COMFORT ENGINE (EXACT PORT OF PYTHON ALGORITHM)
   ============================================================ */
var HOT_THRESHOLDS = [
  { cutoff: 15.0, bars: 5, label: `Very easy to keep cool` },
  { cutoff: 22.0, bars: 4, label: `Easy to keep cool` },
  { cutoff: 28.0, bars: 3, label: `Medium comfort` },
  { cutoff: 35.0, bars: 2, label: `Hard to keep cool` },
  { cutoff: Infinity, bars: 1, label: `Very hard to keep cool` }
];

var COLD_THRESHOLDS = [
  { cutoff: 95.0, bars: 5, label: `Very easy to keep warm` },
  { cutoff: 150.0, bars: 4, label: `Easy to keep warm` },
  { cutoff: 230.0, bars: 3, label: `Medium comfort` },
  { cutoff: 310.0, bars: 2, label: `Hard to keep warm` },
  { cutoff: Infinity, bars: 1, label: `Very hard to keep warm` }
];

function getHotRating(coolingMj) {
  for (var i = 0; i < HOT_THRESHOLDS.length; i++) {
    if (coolingMj <= HOT_THRESHOLDS[i].cutoff) {
      return {
        bars: HOT_THRESHOLDS[i].bars,
        label: HOT_THRESHOLDS[i].label,
        coolingMj: Math.round(coolingMj * 10) / 10
      };
    }
  }
  return { bars: 1, label: `Very hard to keep cool`, coolingMj: coolingMj };
}

function getColdRating(heatingMj) {
  for (var i = 0; i < COLD_THRESHOLDS.length; i++) {
    if (heatingMj <= COLD_THRESHOLDS[i].cutoff) {
      return {
        bars: COLD_THRESHOLDS[i].bars,
        label: COLD_THRESHOLDS[i].label,
        heatingMj: Math.round(heatingMj * 10) / 10
      };
    }
  }
  return { bars: 1, label: `Very hard to keep warm`, heatingMj: heatingMj };
}

function calculateAnnualComfortHours(heatingMj, coolingMj, climateZone, isApartment, hasDeepEaves) {
  var baseHeat;
  if (climateZone === 7) {
    baseHeat = 10.8 * Math.log(Math.max(10.0, heatingMj)) + 7.8;
  } else {
    baseHeat = 10.2 * Math.log(Math.max(10.0, heatingMj)) + 1.0;
  }
  if (isApartment) {
    baseHeat -= 8.5;
  }
  var heatPct = Math.round(Math.max(35.0, Math.min(80.0, baseHeat)));

  var baseCool = 1.0 + (coolingMj / 12.0);
  if (hasDeepEaves) {
    baseCool *= 0.5;
  } else if (isApartment) {
    baseCool *= 0.75;
  }
  var coolPct = Math.round(Math.max(1.0, Math.min(8.0, baseCool)));
  var comfortPct = Math.max(10, 100 - heatPct - coolPct);

  return {
    needsHeatingPct: heatPct,
    comfortablePct: comfortPct,
    needsCoolingPct: coolPct,
    heatingHours: Math.round((heatPct / 100.0) * 8760),
    comfortableHours: Math.round((comfortPct / 100.0) * 8760),
    coolingHours: Math.round((coolPct / 100.0) * 8760)
  };
}

function evaluateThermalComfort(coolingMj, heatingMj, climateZone, isApartment, hasDeepEaves) {
  return {
    hot: getHotRating(coolingMj),
    cold: getColdRating(heatingMj),
    duration: calculateAnnualComfortHours(heatingMj, coolingMj, climateZone, isApartment, hasDeepEaves)
  };
}
