/* ============================================================
   STATE MODEL (ZERO MOCK PROPERTY DATA ON STARTUP)
   ============================================================ */
var DEFAULT_COPY = {
  ratingHeading: `Home star-rating comparison`,
  upgradedHomeContext: `This side shows your home with recommended upgrades.`,
  comfortHeading: `Cold & Hot Weather Comfort`,
  pathwaysHeading: `Priority Upgrade Pathways`,
  pathway1Title: `Seal & Insulate`,
  pathway1Text: `Seal avoidable air leaks and fixed vents, then improve insulation where survey findings indicate a need.`,
  pathway2Title: `Efficient Heating & Hot Water`,
  pathway2Text: `After improving the envelope, replace inefficient heating and water systems with right-sized efficient electric options.`,
  pathway3Title: `Glazing & Shading`,
  pathway3Text: `Improve glazing and external shading where they will reduce winter heat loss and summer heat gain.`
};

var DEFAULT_APPEARANCE = {
  primaryColor: `#14213d`,
  pageColor: `#f7f4ec`,
  baselineColor: `#b84233`,
  upgradeColor: `#0d6e6e`,
  headlineFont: `libre-caslon`,
  bodyFont: `inter`
};

var appState = {
  magicplan: null,
  baseline: null,
  upgraded: null,
  settings: {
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
  },
  copy: {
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
  }
};
