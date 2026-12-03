function buildStandaloneStaticHtml() {
      var container = document.getElementById(`report-pages-container`);
      var pagesHtml = container ? container.innerHTML : ``;
      var addr = appState.settings.address || `Enfort Home Energy & Comfort Summary`;

      var cssText = `
    :root {
      color-scheme: light;
      --background: #f7f4ec;
      --surface-container-low: #fffdf8;
      --surface-container: #ece5d4;
      --surface-container-high: #e3dac4;
      --on-surface: #1c1f26;
      --on-surface-variant: #4f5360;
      --outline: #b08d57;
      --outline-variant: #d9cfb8;
      --report-track: #cfd3d8;
      --report-track-alt: #e1e4e8;
      --report-rule: #6f7782;
      --primary: #14213d;
      --on-primary: #f7f4ec;
      --secondary: #2d5a4a;
      --tertiary: #8a6a35;
      --error: #9b2c2c;
      --baseline-coral: #b84233;
      --baseline-coral-tint: #f8ebe8;
      --efficiency-teal: #0d6e6e;
      --efficiency-teal-tint: #e6f2f2;
      --on-navy-brass: #d9c59d;
      --on-navy-muted: #ced4e0;
      --data-1: #14213d;
      --data-2: #8a6a35;
      --data-3: #2d5a4a;
      --data-4: #5b7aa0;
      --data-5: #b84233;
      --data-6: #0d6e6e;
      --font-headline: 'Libre Caslon Text', Georgia, serif;
      --font-body: 'Inter', system-ui, -apple-system, sans-serif;
      --font-label: 'Inter', system-ui, -apple-system, sans-serif;
      --rounded: 0.125rem;
      --brass-rule: 2px solid var(--outline);
      --brass-rule-thick: 3px solid var(--outline);
      --hairline: 1px solid var(--outline-variant);
      --leaf-underline: 0 1px 0 var(--outline-variant);
    }
    ${buildAppearanceCssOverrides(appState.settings)}
    *, *::before, *::after { box-sizing: border-box; }
    @page { size: A4 portrait; margin: 0; }
    html, body {
      margin: 0; padding: 0;
      background-color: var(--background);
      color: var(--on-surface);
      font-family: var(--font-body);
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .a4-document-root { display: flex; flex-direction: column; align-items: center; gap: 16px; padding: 16px 0; }
    .a4-page {
      width: 210mm; height: auto; min-height: 297mm; max-height: none;
      background-color: var(--background); color: var(--on-surface);
      box-shadow: 0 0 0 1px var(--outline-variant);
      display: flex; flex-direction: column; overflow: visible;
      break-after: page; page-break-after: always;
    }
    .a4-page:last-child { break-after: auto; page-break-after: auto; }
    @media print {
      .a4-document-root { display: block; padding: 0; gap: 0; }
      .a4-page { height: auto; min-height: 297mm; max-height: none; overflow: visible; box-shadow: none; margin: 0; break-inside: auto; page-break-inside: auto; }
    }
    .report-title-band { background-color: var(--primary); color: var(--on-primary); padding: 5mm 12mm 4mm; border-bottom: var(--brass-rule-thick); }
    .report-title-layout { display: flex; justify-content: space-between; align-items: center; gap: 8mm; }
    .report-title-content { display: flex; flex: 1 1 0%; min-width: 0; flex-direction: column; align-items: stretch; }
    .report-main-logo { display: block; flex: 0 0 auto; width: 45mm; height: auto; }
    .report-kicker { font-family: var(--font-label); font-size: 17pt; font-weight: 600; letter-spacing: 0.03em; line-height: 1.1; text-transform: uppercase; color: var(--on-navy-brass); display: block; max-width: 100%; }
    .report-title-band h1 { font-family: var(--font-headline); font-weight: 400; font-size: 25pt; line-height: 1.12; letter-spacing: -0.01em; color: var(--on-primary); margin: 0 0 2mm; }
    .report-title-band h1.report-address { font-size: 10.5pt; line-height: 1.2; margin-top: 1mm; }
    .report-title-lede { width: 100%; font-size: 9pt; line-height: 1.35; color: var(--on-navy-muted); margin: 0; display: flex; flex-wrap: wrap; gap: 2.5mm 6mm; }
    .report-title-lede strong { color: var(--on-navy-brass); font-weight: 600; }
    .report-source-note { width: 100%; max-width: 100%; margin: 2.5mm 0 0; color: var(--on-navy-muted); font-size: 8.5pt; line-height: 1.25; }
    .rating-hero { display: block; margin-top: 4mm; padding: 2mm 6mm 1.5mm; background-color: var(--surface-container-low); border-bottom: 1px solid var(--report-rule); }
    .rating-summary-row { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0 5mm; }
    .rating-home-chart.current-home { --home-accent: var(--baseline-coral); }
    .rating-home-chart.upgraded-home { --home-accent: var(--efficiency-teal); }
    .rating-home-context { position: absolute; top: 0; left: 0; width: 36mm; max-width: 48%; padding: 1mm 2mm; border: 1px solid #d5d9dc; border-radius: 2mm; background-color: #f2f3f4; color: #515960; font-family: var(--font-body); font-size: 7pt; font-weight: 600; line-height: 1.2; text-align: left; z-index: 1; }
    .rating-current-summary.upgraded-home, .rating-home-chart.upgraded-home { position: relative; }
    .rating-current-summary.upgraded-home::before, .rating-home-chart.upgraded-home::before { content: ""; position: absolute; top: 0; bottom: 0; left: -2.5mm; width: 2px; background-color: var(--report-rule); }
    .rating-hero-footer { grid-column: 1 / -1; display: flex; justify-content: center; align-items: center; flex-wrap: wrap; gap: 1mm 3mm; margin-top: 0.5mm; text-align: center; }
    .rating-legend { display: flex; justify-content: center; align-items: center; flex-wrap: wrap; gap: 0.5mm 2.5mm; color: var(--on-surface-variant); font-size: 7pt; line-height: 1.15; }
    .rating-legend span { display: inline-flex; align-items: center; gap: 1mm; white-space: nowrap; }
    .rating-legend i { display: inline-block; flex: 0 0 auto; width: 2.5mm; height: 1.5mm; background-color: var(--on-surface-variant); }
    .rating-legend .legend-average { width: 1px; height: 3mm; background-color: var(--tertiary); }
    .rating-legend .legend-new-home { width: 1px; height: 3mm; border-left: 1px dashed var(--outline); background: none; }
    .rating-current-summary { display: flex; flex: 1; flex-direction: column; align-items: flex-start; min-width: 0; }
    .rating-current-summary.current-home { align-items: flex-start; }
    .rating-current-summary.upgraded-home { align-items: flex-end; text-align: right; }
    .rating-current-summary { padding-inline: 5.5%; }
    .rating-current-value { font-family: var(--font-headline); font-size: 27pt; line-height: 1; color: var(--baseline-coral); font-variant-numeric: tabular-nums lining-nums; }
    .rating-current-value span { margin-left: 1mm; font-family: var(--font-body); font-size: 9pt; font-weight: 600; }
    .rating-upgraded-value { color: var(--efficiency-teal); }
    .rating-current-label { margin-top: 0.7mm; font-family: var(--font-label); font-size: 8.2pt; font-weight: 700; letter-spacing: 0.07em; text-transform: uppercase; color: var(--baseline-coral); }
    .rating-current-label.upgraded-home { color: var(--efficiency-teal); }
    .rating-comparison-label { margin: 0; font-family: var(--font-label); font-size: 7.5pt; font-weight: 600; line-height: 1.15; letter-spacing: 0.02em; color: var(--on-surface-variant); }
    .rating-quality-status { margin-top: 0.6mm; font-family: var(--font-body); font-size: 12pt; font-weight: 700; line-height: 1.15; }
    .rating-current-summary.current-home .rating-quality-status { color: var(--baseline-coral); }
    .rating-current-summary.upgraded-home .rating-quality-status { color: var(--efficiency-teal); }
    .rating-home-chart { min-width: 0; width: 100%; }
    .rating-home-chart svg { display: block; width: 100%; height: auto; }
    .report-running-band { background-color: var(--primary); color: var(--on-primary); padding: 4mm 12mm; border-bottom: var(--brass-rule-thick); display: flex; justify-content: space-between; align-items: center; gap: 6mm; }
    .report-running-brand { display: flex; align-items: center; gap: 3mm; margin-left: auto; }
    .report-en-mark { display: block; flex: 0 0 auto; width: 8mm; height: 8mm; object-fit: contain; }
    .report-running-title { font-family: var(--font-headline); font-weight: 400; font-size: 12pt; color: var(--on-primary); margin: 0; }
    .report-running-sub { font-family: var(--font-label); font-size: 7.5pt; letter-spacing: 0.05em; text-transform: uppercase; color: var(--on-navy-brass); white-space: nowrap; }
    .a4-body { padding: 5.5mm 12mm 4.5mm; flex: 1 0 auto; display: flex; flex-direction: column; gap: 4.2mm; min-height: 0; }
    .a4-page[aria-label^="Page 1"] .a4-body { padding-top: 2.5mm; padding-bottom: 2.5mm; gap: 2.5mm; }
    .comfort-section, .pathways-section { flex: 0 0 auto; }
    .comfort-section { margin-inline: -3mm; }
    .pathways-section { margin-inline: -3mm; }
    .report-section-head-clean { padding: 1.2mm 0 1.3mm; margin-bottom: 1.5mm; border-top: 0; border-bottom: 1px solid var(--outline-variant); }
    .report-section-head-clean h2 { font-size: 13pt; }
    .report-section-head-clean .rpt-section-tag { font-size: 8pt; }
    .comfort-section .comfort-rating-card { padding: 1mm 0; border-top: 0; box-shadow: none; background-color: transparent; }
    .a4-page[aria-label^="Page 1"] .report-section-head-clean { border-bottom-color: var(--report-rule); }
    .a4-page[aria-label^="Page 2"] { --outline-variant: var(--report-rule); }
    .comfort-visual { display: block; }
    .comfort-comparison-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 2mm; }
    .comfort-home-panel { --home-accent: var(--baseline-coral); display: flex; flex-direction: column; gap: 1mm; min-width: 0; padding: 1mm 0.5mm; border-top: 0; background-color: var(--surface-container-low); }
    .comfort-home-panel.upgraded-home { --home-accent: var(--efficiency-teal); position: relative; }
    .comfort-home-panel.upgraded-home::before { content: ""; position: absolute; top: 0; bottom: 0; left: -1.1mm; width: 2px; background-color: var(--report-rule); }
    .comfort-home-heading { display: flex; justify-content: flex-start; align-items: center; gap: 1mm; min-height: 6mm; padding: 0.8mm 1.4mm; border-left: 2px solid var(--home-accent); border-bottom: 1px solid var(--report-rule); background-color: var(--background); }
    .comfort-home-heading h3 { margin: 0; color: var(--home-accent); font-family: var(--font-headline); font-size: 10.5pt; font-weight: 700; letter-spacing: 0.03em; text-transform: uppercase; }
    .comfort-meter-list { display: flex; flex-direction: column; gap: 1.5mm; }
    .comfort-meter { min-width: 0; padding-bottom: 0; border-bottom: 0; }
    .comfort-meter-heading { display: flex; justify-content: space-between; align-items: center; gap: 1mm; color: var(--home-accent); font-family: var(--font-body); font-size: 8pt; font-weight: 700; text-transform: uppercase; }
    .comfort-meter-heading span { display: inline-flex; align-items: center; gap: 1mm; }
    .comfort-meter-heading span::before { content: ""; display: inline-block; width: 1.6mm; height: 1.6mm; flex: 0 0 auto; border-radius: 50%; background-color: var(--home-accent); }
    .comfort-meter-heading strong { font-size: 9pt; font-variant-numeric: tabular-nums; }
    .comfort-meter-chart svg { display: block; width: 100%; height: auto; }
    .comfort-current-summary { margin: 0; color: var(--on-surface); font-family: var(--font-body); font-size: 7.3pt; font-weight: 600; line-height: 1.2; }
    .comfort-hours { grid-column: 1 / -1; padding: 1.2mm 1.5mm 0; border-top: 1px solid var(--report-rule); }
    .comfort-hours-title { margin-bottom: 1mm; color: var(--primary); font-family: var(--font-body); font-size: 12pt; font-weight: 700; text-align: center; }
    .comfort-hours-table { width: 100%; table-layout: fixed; border-collapse: collapse; font-size: 7.5pt; }
    .comfort-hours-table col.comfort-hours-copy-column { width: 42%; }
    .comfort-hours-table thead th { padding: 0.8mm 1mm; border-bottom: 1px solid var(--report-rule); text-align: center; font-size: 8pt; font-weight: 700; text-transform: uppercase; }
    .comfort-hours-table thead th:first-child { text-align: left; }
    .comfort-hours-table .current-home-heading { text-align: left; }
    .comfort-hours-table .upgraded-home-heading { text-align: right; }
    .comfort-hours-table .current-home-heading { color: var(--baseline-coral); }
    .comfort-hours-table .upgraded-home-heading { color: var(--efficiency-teal); }
    .comfort-hours-table tbody th, .comfort-hours-table tbody td { padding: 1mm; border-bottom: 1px solid var(--report-rule); vertical-align: middle; }
    .comfort-hours-description { text-align: center; font-weight: 400; }
    .comfort-hours-description strong { display: block; color: var(--on-surface); font-size: 8pt; }
    .comfort-hours-description span { display: block; margin-top: 0.3mm; color: var(--on-surface-variant); font-size: 7pt; line-height: 1.2; }
    .comfort-hours-value-inner { display: grid; grid-template-columns: 11mm minmax(0, 1fr); align-items: center; gap: 1.5mm; }
    .comfort-hours-value strong { color: var(--home-accent); font-size: 9pt; font-variant-numeric: tabular-nums; }
    .comfort-hours-value.current-home { --home-accent: var(--baseline-coral); }
    .comfort-hours-value.upgraded-home { --home-accent: var(--efficiency-teal); }
    .comfort-hours-chart-bar { width: 100%; height: 3mm; overflow: hidden; border: 1px solid var(--report-rule); background-color: var(--report-track); }
    .comfort-hours-chart-bar span { display: block; height: 100%; background-color: var(--home-accent); }
    .comfort-awaiting { margin: auto 0; color: var(--on-surface-variant); font-size: 8.5pt; line-height: 1.35; }
    .pathway-grid .leaf-card { padding: 2mm 2.5mm; }
    .pathway-grid h3 { font-family: var(--font-headline); font-size: 9.5pt; line-height: 1.2; margin: 0 0 1.5mm; }
    .pathway-grid .rpt-label-inline { margin-bottom: 1mm; font-size: 7.5pt; }
    .pathway-grid .rpt-prose-sm { font-size: 8.2pt; line-height: 1.3; }
    .a4-footer { padding: 3mm 12mm 3.5mm; border-top: 1px solid var(--outline-variant); background-color: var(--background); display: flex; justify-content: space-between; align-items: center; font-family: var(--font-label); font-size: 8pt; color: var(--on-surface-variant); letter-spacing: 0.03em; }
    .a4-page-num { font-weight: 600; color: var(--primary); font-variant-numeric: tabular-nums; }
    .rpt-section-head { border-top: var(--brass-rule); border-bottom: var(--hairline); padding: 1.8mm 0 1.4mm; margin-bottom: 2.2mm; display: flex; justify-content: space-between; align-items: baseline; gap: 4mm; }
    .rpt-section-head h2 { font-family: var(--font-headline); font-weight: 400; font-size: 11.5pt; line-height: 1.18; color: var(--on-surface); margin: 0; }
    .rpt-section-tag { font-family: var(--font-label); font-size: 7pt; font-weight: 600; text-transform: uppercase; letter-spacing: 0.06em; color: var(--tertiary); }
    .leaf-card { background-color: var(--surface-container-low); border-top: var(--brass-rule); box-shadow: var(--leaf-underline); border-radius: var(--rounded); padding: 3.2mm 3.8mm; }
    .leaf-card-teal { border-top-color: var(--efficiency-teal); }
    .leaf-card-coral { border-top-color: var(--baseline-coral); }
    .kpi-grid-3 { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 2.8mm; }
    .kpi-card { background-color: var(--surface-container-low); border-top: var(--brass-rule); box-shadow: var(--leaf-underline); border-radius: var(--rounded); padding: 2.4mm 3mm; }
    .kpi-label { font-family: var(--font-label); font-size: 6.8pt; font-weight: 600; text-transform: uppercase; letter-spacing: 0.06em; color: var(--on-surface-variant); margin-bottom: 0.8mm; }
    .kpi-value { font-family: var(--font-headline); font-weight: 400; font-size: 15pt; line-height: 1.1; font-variant-numeric: tabular-nums lining-nums; color: var(--on-surface); }
    .kpi-value.coral { color: var(--baseline-coral); }
    .kpi-value.teal { color: var(--efficiency-teal); }
    .kpi-delta { font-size: 7.2pt; font-weight: 600; color: var(--tertiary); margin-top: 0.8mm; line-height: 1.25; }
    .kpi-delta.teal { color: var(--efficiency-teal); }
    .split-62-38 { display: grid; grid-template-columns: minmax(0, 1.55fr) minmax(0, 1fr); gap: 4mm; align-items: start; }
    .split-50-50 { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 3.6mm; align-items: stretch; }
    .split-38-62 { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.65fr); gap: 4mm; align-items: start; }
    .split-58-42 { display: grid; grid-template-columns: minmax(0, 1.38fr) minmax(0, 1fr); gap: 3.8mm; align-items: start; }
    .grid-3-col { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 3mm; }
    .rpt-prose { font-size: 8.4pt; line-height: 1.48; color: var(--on-surface); margin: 0; }
    .rpt-prose-sm { font-size: 7.8pt; line-height: 1.42; color: var(--on-surface-variant); margin: 0; }
    .rpt-subhead { font-family: var(--font-headline); font-weight: 700; font-size: 9pt; color: var(--on-surface); margin: 0 0 1.4mm; }
    .rpt-label-inline { font-family: var(--font-label); font-size: 7pt; font-weight: 600; text-transform: uppercase; letter-spacing: 0.06em; color: var(--tertiary); margin-bottom: 1mm; }
    .rpt-table { width: 100%; border-collapse: collapse; font-size: 7.6pt; line-height: 1.3; }
    .rpt-table th { background-color: var(--surface-container-high); color: var(--on-surface); font-family: var(--font-label); font-size: 6.7pt; font-weight: 600; text-transform: uppercase; letter-spacing: 0.05em; text-align: left; padding: 1.5mm 2mm; border-bottom: 1px solid var(--outline); }
    .rpt-table th.num, .rpt-table td.num { text-align: right; font-variant-numeric: tabular-nums lining-nums; white-space: nowrap; }
    .rpt-table td { padding: 1.45mm 2mm; border-bottom: 1px solid var(--outline-variant); color: var(--on-surface); vertical-align: top; }
    .rpt-table tr.total-row td { border-top: var(--brass-rule); border-bottom: var(--brass-rule); background-color: var(--surface-container); font-weight: 700; }
    .rpt-table tr.upgrade-row td { background-color: var(--efficiency-teal-tint); color: var(--efficiency-teal); font-weight: 600; border-bottom: 1px solid var(--efficiency-teal); }
    .appliance-cost-pies { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 4mm; margin-bottom: 1mm; }
    .appliance-cost-pie-card { --home-accent: var(--baseline-coral); display: flex; flex-direction: column; align-items: center; min-width: 0; padding: 1.5mm 2mm 1mm; border-top: 2px solid var(--home-accent); background-color: var(--surface-container-low); }
    .appliance-cost-pie-card.upgraded-home { --home-accent: var(--efficiency-teal); }
    .appliance-cost-pie-card h3 { align-self: stretch; margin: 0; padding-bottom: 1mm; border-bottom: 1px solid var(--outline-variant); color: var(--home-accent); font-family: var(--font-body); font-size: 9pt; font-weight: 700; text-transform: uppercase; }
    .appliance-cost-pie-card svg { display: block; width: 63mm; height: auto; max-width: 100%; }
    .appliance-cost-pie-legend { display: flex; flex-wrap: wrap; justify-content: center; gap: 1mm 2mm; margin: 0 0 1mm; color: var(--on-surface-variant); font-size: 8pt; line-height: 1.15; }
    .appliance-cost-pie-legend span { display: inline-flex; align-items: center; gap: 1mm; }
    .appliance-cost-pie-legend i { display: inline-block; flex: 0 0 auto; width: 2.5mm; height: 2.5mm; }
    .appliance-cost-chart { min-width: 0; }
    .appliance-cost-chart-heading { display: flex; align-items: flex-end; justify-content: space-between; gap: 4mm; margin-bottom: 1mm; }
    .appliance-cost-chart-heading h3 { margin: 0; font-family: var(--font-headline); font-size: 15pt; font-weight: 500; }
    .appliance-cost-chart-heading p { margin: 0.7mm 0 0; color: var(--on-surface-variant); font-size: 8pt; }
    .appliance-cost-chart-rows { border-top: 1px solid var(--outline-variant); }
    .appliance-cost-columns, .appliance-cost-row { display: grid; grid-template-columns: 30mm minmax(0, 1fr) minmax(0, 1fr) 21mm; align-items: center; gap: 1.5mm; }
    .appliance-cost-home-headings { display: grid; grid-template-columns: 30mm minmax(0, 1fr) minmax(0, 1fr) 21mm; align-items: center; gap: 1.5mm; margin: 2mm 0 1.2mm; }
    .appliance-cost-home-heading-cell { display: grid; grid-template-columns: minmax(0, 1fr) 15mm 17mm; align-items: center; gap: 1.3mm; min-width: 0; }
    .appliance-cost-home-title { grid-column: 1; margin: 0; font-family: var(--font-body); font-size: 10.5pt; font-weight: 700; letter-spacing: 0.02em; text-align: center; white-space: nowrap; }
    .appliance-cost-home-heading-cell.current-home { grid-column: 2; padding-right: 1.5mm; border-right: 1px solid transparent; }
    .appliance-cost-home-heading-cell.upgraded-home { grid-column: 3 / 5; display: block; }
    .appliance-cost-home-heading-cell.current-home .appliance-cost-home-title { justify-self: center; width: max-content; max-width: 100%; color: var(--baseline-coral); }
    .appliance-cost-home-heading-cell.upgraded-home .appliance-cost-home-title { grid-column: auto; display: table; margin: 0 auto; color: var(--efficiency-teal); }
    .appliance-cost-columns { padding: 0.8mm 1.2mm; border-top: 1px solid var(--outline-variant); border-bottom: 1px solid var(--outline-variant); background-color: var(--surface-container-low); color: var(--on-surface-variant); font-size: 7.5pt; font-weight: 700; letter-spacing: 0.03em; text-transform: uppercase; }
    .appliance-cost-columns strong { text-align: right; white-space: nowrap; }
    .appliance-cost-bars.current-home, .appliance-cost-columns .current-home { padding-right: 1.5mm; border-right: 1px solid transparent; }
    .appliance-cost-bars.upgraded-home, .appliance-cost-columns .upgraded-home { padding-left: 1.5mm; border-left: 1px solid var(--report-rule); }
    .appliance-cost-unit-cell { display: grid; grid-template-columns: minmax(0, 1fr) 15mm 17mm; align-items: center; gap: 1.3mm; min-width: 0; }
    .appliance-cost-unit-cell span { grid-column: 2; text-align: right; white-space: nowrap; }
    .appliance-cost-unit-cell .cost-unit { grid-column: 3; }
    .appliance-cost-row { padding: 1.1mm 0; border-bottom: 1px solid var(--outline-variant); }
    .appliance-cost-total { margin-top: 1mm; padding: 1.5mm 0; border-top: 1.5px solid var(--report-rule); border-bottom: 1px solid var(--outline-variant); background-color: var(--surface-container-low); }
    .appliance-cost-name { display: flex; align-items: center; min-width: 0; color: var(--on-surface); font-size: 9pt; font-weight: 600; line-height: 1.15; }
    .appliance-cost-name .swatch-dot { flex: 0 0 auto; margin-right: 1.2mm; }
    .appliance-cost-bars { display: block; min-width: 0; }
    .appliance-cost-bar-row { display: grid; grid-template-columns: minmax(0, 1fr) 15mm 17mm; align-items: center; gap: 1.3mm; min-width: 0; }
    .appliance-cost-track { display: block; height: 3.2mm; overflow: hidden; border: 1px solid var(--report-rule); background-color: var(--report-track); }
    .appliance-cost-track i { display: block; height: 100%; }
    .appliance-cost-bar-row.current-home .appliance-cost-track i { background-color: var(--baseline-coral); }
    .appliance-cost-bar-row.upgraded-home .appliance-cost-track i { background-color: var(--efficiency-teal); }
    .appliance-energy-value { color: var(--on-surface-variant); font-size: 8pt; font-variant-numeric: tabular-nums; text-align: right; white-space: nowrap; }
    .appliance-cost-bar-row strong { color: var(--on-surface); font-size: 8.5pt; font-variant-numeric: tabular-nums; text-align: right; white-space: nowrap; }
    .appliance-cost-reduction { font-size: 8pt; font-variant-numeric: tabular-nums; text-align: right; white-space: nowrap; }
    .appliance-cost-reduction.reduced { color: var(--efficiency-teal); }
    .appliance-cost-reduction.increased { color: var(--baseline-coral); }
    .appliance-cost-reduction.unchanged, .appliance-cost-reduction.unavailable { color: var(--on-surface-variant); }
    .solar-comparison { margin-top: auto; padding: 2mm 2.5mm 1.5mm; border-top: 1px solid var(--outline-variant); background-color: var(--surface-container-low); }
    .solar-comparison-heading { display: flex; align-items: center; justify-content: space-between; gap: 3mm; margin-bottom: 1mm; }
    .solar-comparison-heading h3 { margin: 0; font-family: var(--font-headline); font-size: 9pt; font-weight: 400; }
    .solar-home-graph-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 3mm; }
    .solar-home-graph { --solar-home-accent: var(--baseline-coral); min-width: 0; padding: 1.5mm 2.2mm; border-top: 1.5px solid var(--solar-home-accent); background-color: var(--background); }
    .solar-home-graph.upgraded-home { --solar-home-accent: var(--efficiency-teal); }
    .solar-home-graph-heading { display: flex; align-items: baseline; justify-content: space-between; gap: 2mm; margin-bottom: 0.8mm; }
    .solar-home-graph-heading span { color: var(--solar-home-accent); font-size: 6pt; font-weight: 700; letter-spacing: 0.05em; text-transform: uppercase; }
    .solar-home-graph-heading h4 { margin: 0; color: var(--solar-home-accent); font-size: 7.5pt; font-weight: 700; text-transform: uppercase; }
    .solar-coverage-summary { display: flex; align-items: baseline; gap: 1.5mm; margin-bottom: 0.8mm; }
    .solar-coverage-summary strong { color: var(--secondary); font-family: var(--font-headline); font-size: 18pt; font-weight: 700; line-height: 1; font-variant-numeric: tabular-nums; }
    .solar-coverage-summary span { color: var(--on-surface-variant); font-size: 6.2pt; line-height: 1.2; }
    .solar-coverage-track { display: block; height: 3.2mm; overflow: hidden; border: 1px solid var(--report-rule); background-color: var(--report-track); }
    .solar-coverage-track i { display: block; height: 100%; background-color: var(--secondary); }
    .solar-usage-values { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 2mm; margin-top: 1mm; }
    .solar-usage-values div { display: flex; flex-direction: column; gap: 0.2mm; }
    .solar-usage-values span { color: var(--on-surface-variant); font-size: 6pt; }
    .solar-usage-values strong { color: var(--on-surface); font-size: 7pt; font-variant-numeric: tabular-nums; white-space: nowrap; }
    .solar-savings-callout { display: flex; align-items: baseline; justify-content: space-between; gap: 2mm; margin-top: 1.2mm; padding: 0.8mm 1.2mm; border-left: 1.5px solid var(--tertiary); background-color: var(--surface-container); }
    .solar-savings-callout span { color: var(--on-surface-variant); font-size: 6.1pt; }
    .solar-savings-callout strong { color: var(--tertiary); font-size: 9pt; font-weight: 700; font-variant-numeric: tabular-nums; white-space: nowrap; }
    .solar-bill-cost { margin: 1.5mm 0 0; color: var(--on-surface-variant); font-size: 5.8pt; line-height: 1.15; }
    .solar-comparison-note { margin: 0.8mm 0 0; color: var(--on-surface-variant); font-size: 6.2pt; line-height: 1.2; }
    .appliance-chart-empty { margin: 0; padding: 8mm; color: var(--on-surface-variant); font-size: 8.5pt; text-align: center; }
    .swatch-dot { display: inline-block; width: 2.3mm; height: 2.3mm; border-radius: 1px; margin-right: 1.4mm; vertical-align: middle; }
    .stamp-tag { display: inline-block; border: 1px solid var(--outline); color: var(--tertiary); font-family: var(--font-label); font-size: 6.5pt; font-weight: 600; text-transform: uppercase; letter-spacing: 0.05em; padding: 0.4mm 1.5mm; border-radius: var(--rounded); }
    .stamp-tag.teal { border-color: var(--efficiency-teal); color: var(--efficiency-teal); background-color: var(--efficiency-teal-tint); }
    .compare-card { background-color: var(--surface-container-low); border-top: var(--brass-rule); box-shadow: var(--leaf-underline); padding: 2.6mm 3mm; display: flex; flex-direction: column; gap: 1.6mm; }
    .compare-row { display: grid; grid-template-columns: minmax(0, 1fr); gap: 1.4mm; }
    .compare-box { padding: 1.6mm 2.2mm; border-radius: var(--rounded); font-size: 7.3pt; line-height: 1.35; }
    .compare-box.baseline { background-color: var(--baseline-coral-tint); border-left: 2.5px solid var(--baseline-coral); }
    .compare-box.upgrade { background-color: var(--efficiency-teal-tint); border-left: 2.5px solid var(--efficiency-teal); }
    .compare-box strong { display: block; font-size: 6.8pt; text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 0.4mm; }
    .compare-box.baseline strong { color: var(--baseline-coral); }
    .compare-box.upgrade strong { color: var(--efficiency-teal); }
    .awaiting-panel { flex: 1; display: flex; flex-direction: column; justify-content: center; padding: 10mm 8mm; }
    .awaiting-card { background-color: var(--surface-container-low); border-top: var(--brass-rule-thick); border-bottom: var(--hairline); padding: 8mm 8mm; }
    .awaiting-checklist { margin: 4mm 0 0; padding: 0; list-style: none; display: grid; gap: 2.5mm; }
    .awaiting-checklist li { display: flex; gap: 3mm; align-items: flex-start; font-size: 8.8pt; padding: 2.2mm 3mm; background-color: var(--background); border-left: 2.5px solid var(--outline); }
      `;

      return `<!DOCTYPE html>
<html lang="en-GB">
<head>
  <meta charset="UTF-8">
  <title>${escapeHtml(addr)} — Enfort Static A4 Report</title>
  <link href="https://fonts.googleapis.com/css2?family=Libre+Caslon+Text:ital,wght@0,400;0,700;1,400&family=Inter:wght@100..900&display=swap" rel="stylesheet">
  <style>${cssText}</style>
</head>
<body>
  <div class="a4-document-root">${pagesHtml}</div>
</body>
</html>`;
    }

    function exportStaticHtml() {
      if (!ensureRequiredVariation(`exporting the report`)) return;
      var slug = (appState.settings.address || `enfort-home-energy-report`)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, `-`)
        .replace(/^-|-$/g, ``);
      var filename = `${slug}-a4-static.html`;
      var htmlDoc = buildStandaloneStaticHtml();

      if (window.notebookAppApi && typeof window.notebookAppApi.triggerFileDownload === `function`) {
        window.notebookAppApi.triggerFileDownload({
          content: htmlDoc,
          contentType: `text/plain`,
          encoding: `UTF-8`,
          filename: filename
        });
        showBanner(`Exported static two-page A4 HTML report: ${filename}`, `success`);
      } else {
        var blob = new Blob([htmlDoc], { type: `text/html;charset=utf-8` });
        var url = URL.createObjectURL(blob);
        var a = document.createElement(`a`);
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        showBanner(`Downloaded static two-page A4 HTML report: ${filename}`, `success`);
      }
    }

    function syncDrivePackage() {
      if (!ensureRequiredVariation(`preparing the Drive package`)) return;
      var folder = appState.settings.driveFolder || `Enfort Audits`;
      var addr = (appState.settings.address || `enfort-report`).toLowerCase().replace(/[^a-z0-9]+/g, `-`);
      var summaryCsv = `Property,RapidRate Star Rating,Heating (MJ/m2/yr),Cooling (MJ/m2/yr),Electricity (kWh),Natural Gas (MJ),Emissions (kg CO2-e),Drive Folder\n`;
      var b = appState.baseline;
      summaryCsv += `"${(appState.settings.address || `Awaiting CSV`).replace(/"/g, `""`)}",${b && b.starRating !== null ? b.starRating : ``},${b && b.heatingMj !== null ? b.heatingMj : ``},${b && b.coolingMj !== null ? b.coolingMj : ``},${b ? b.total.elecKwh : ``},${b ? b.total.gasMj : ``},${b ? b.total.emissionsKg : ``},"${folder.replace(/"/g, `""`)}"\n`;

      if (window.notebookAppApi && typeof window.notebookAppApi.triggerFileDownload === `function`) {
        window.notebookAppApi.triggerFileDownload({
          content: summaryCsv,
          contentType: `text/csv`,
          encoding: `UTF-8`,
          filename: `${addr}-drive-summary.csv`
        });
      }
      showBanner(`Prepared Drive-ready summary CSV (${addr}-drive-summary.csv) for synced folder: ${folder}. Use Export Static HTML or Print/Save PDF for the 2-page A4 report.`, `success`);
    }
