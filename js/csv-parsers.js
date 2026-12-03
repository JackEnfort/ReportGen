/* ============================================================
   RFC-4180 CSV PARSER & DOMAIN PARSERS
   ============================================================ */
function parseCsvMatrix(text) {
  var rows = [];
  var row = [];
  var cur = ``;
  var inQuotes = false;
  var clean = String(text || ``).replace(/^\uFEFF/, ``).replace(/\r\n/g, `\n`).replace(/\r/g, `\n`);

  for (var i = 0; i < clean.length; i++) {
    var ch = clean[i];
    if (inQuotes) {
      if (ch === `"`) {
        if (clean[i + 1] === `"`) {
          cur += `"`;
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        cur += ch;
      }
    } else {
      if (ch === `"`) {
        inQuotes = true;
      } else if (ch === `,`) {
        row.push(cur.trim());
        cur = ``;
      } else if (ch === `\n`) {
        row.push(cur.trim());
        rows.push(row);
        row = [];
        cur = ``;
      } else {
        cur += ch;
      }
    }
  }
  if (cur.length > 0 || row.length > 0) {
    row.push(cur.trim());
    rows.push(row);
  }
  return rows;
}

function cleanDotEnum(val) {
  if (!val) return ``;
  return String(val).replace(/\./g, ` `).replace(/\s+/g, ` `).trim();
}

function parseNum(val) {
  if (val === undefined || val === null || val === ``) return null;
  var m = String(val).replace(/,/g, ``).match(/-?\d+(\.\d+)?/);
  return m ? parseFloat(m[0]) : null;
}

function parsePiRange(val) {
  if (!val) return null;
  var matches = String(val).match(/-?\d+(\.\d+)?/g);
  if (matches && matches.length >= 2) {
    return [parseFloat(matches[0]), parseFloat(matches[1])];
  }
  return null;
}

function parseMagicplanCsv(text, filename) {
  var rows = parseCsvMatrix(text);
  var planAttrs = {};
  var floors = [];
  var rooms = [];
  var objectCounts = [];
  var objectAttributes = [];

  var currentSection = ``;
  var floorHeaders = [];
  var roomHeaders = [];
  var objCountHeaders = [];
  var objAttrHeaders = [];
  var currentRoomFloor = `Ground Floor`;

  for (var r = 0; r < rows.length; r++) {
    var row = rows[r];
    var first = (row[0] || ``).trim();
    var second = (row[1] || ``).trim();

    var isEmptyRow = row.every(function (cell) { return cell === ``; });
    if (isEmptyRow) {
      continue;
    }

    if (first === `PLAN ATTRIBUTES`) {
      currentSection = `PLAN`;
      continue;
    } else if (first === `FLOOR ATTRIBUTES`) {
      currentSection = `FLOOR`;
      floorHeaders = row;
      continue;
    } else if (first === `ROOM ATTRIBUTES`) {
      currentSection = `ROOM`;
      roomHeaders = row;
      continue;
    } else if (first === `WALL ATTRIBUTES`) {
      currentSection = `WALL`;
      continue;
    } else if (first === `OBJECT COUNT`) {
      currentSection = `OBJ_COUNT`;
      objCountHeaders = row;
      continue;
    } else if (first === `Object Attributes`) {
      currentSection = `OBJ_ATTR`;
      continue;
    }

    if (currentSection === `PLAN`) {
      if (first) {
        planAttrs[first] = second;
      }
    } else if (currentSection === `FLOOR`) {
      if (first) {
        var floorObj = { level: first, fields: [], rawMap: {} };
        for (var c = 1; c < floorHeaders.length; c++) {
          var hdr = floorHeaders[c];
          var val = row[c] || ``;
          if (hdr) {
            floorObj.fields.push({ header: hdr, value: val });
            if (!(hdr in floorObj.rawMap)) {
              floorObj.rawMap[hdr] = val;
            }
          }
        }
        /* Extract wall construction & insulation occurring after Frame/Glazing columns */
        var constructions = [];
        var insulations = [];
        for (var k = 0; k < floorObj.fields.length; k++) {
          if (floorObj.fields[k].header === `Construction`) {
            constructions.push(floorObj.fields[k].value);
          }
          if (floorObj.fields[k].header === `Insulation`) {
            insulations.push(floorObj.fields[k].value);
          }
        }
        floorObj.floorConstruction = cleanDotEnum(constructions[0] || ``);
        floorObj.wallConstruction = cleanDotEnum(constructions[1] || ``);
        floorObj.floorInsulation = cleanDotEnum(insulations[0] || ``);
        floorObj.wallInsulation = cleanDotEnum(insulations[1] || ``);
        floors.push(floorObj);
      }
    } else if (currentSection === `ROOM`) {
      if (first && second === `` && (first.indexOf(`Floor`) !== -1 || first === `Ground Floor` || first === `1st Floor` || first === `2nd Floor`)) {
        currentRoomFloor = first;
        continue;
      }
      if (first) {
        var roomObj = { floor: currentRoomFloor, name: first };
        for (var rc = 1; rc < roomHeaders.length; rc++) {
          if (roomHeaders[rc]) {
            roomObj[roomHeaders[rc]] = row[rc] || ``;
          }
        }
        rooms.push(roomObj);
      }
    } else if (currentSection === `OBJ_COUNT`) {
      if (first && second) {
        var planTotalIdx = objCountHeaders.indexOf(`Plan`);
        var totalVal = planTotalIdx >= 0 ? parseNum(row[planTotalIdx]) : null;
        objectCounts.push({ category: first, symbol: second, planTotal: totalVal });
      }
    } else if (currentSection === `OBJ_ATTR`) {
      if (objAttrHeaders.length === 0 && second === `Floor`) {
        objAttrHeaders = row;
        continue;
      }
      if (objAttrHeaders.length > 0 && first) {
        var attrObj = { category: first };
        for (var ac = 1; ac < objAttrHeaders.length; ac++) {
          if (objAttrHeaders[ac]) {
            attrObj[objAttrHeaders[ac]] = row[ac] || ``;
          }
        }
        objectAttributes.push(attrObj);
      }
    }
  }

  /* Derive aggregated ventilation, draughts, and appliances */
  var wallVents = 0;
  var unsealedCeilingFans = 0;
  var sealedExhaustFans = 0;
  var chimneys = 0;
  var chimneysWithDamper = 0;
  var gapsAndCracks = 0;

  for (var rm = 0; rm < rooms.length; rm++) {
    var rItem = rooms[rm];
    wallVents += parseNum(rItem[`Number of wall vents and/or fixed open louvre windows and permanently open holes?`]) || 0;
    unsealedCeilingFans += parseNum(rItem[`Number of unsealed ceiling exhaust fans?`]) || 0;
    sealedExhaustFans += (parseNum(rItem[`Number of sealed wall exhaust fans?`]) || 0) + (parseNum(rItem[`Number of sealed ceiling exhaust fans?`]) || 0);
    if ((rItem[`Is there a chimney?`] || ``).toLowerCase() === `yes`) {
      chimneys++;
      if ((rItem[`Does the chimney have a damper?`] || ``).toLowerCase() === `yes`) {
        chimneysWithDamper++;
      }
    }
    if ((rItem[`Are there gaps and cracks in construction?`] || ``).toLowerCase() === `yes`) {
      gapsAndCracks++;
    }
  }

  var hvacAppliances = [];
  var seenHvacKeys = {};
  for (var oa = 0; oa < objectAttributes.length; oa++) {
    var obj = objectAttributes[oa];
    if (obj.category && obj.category.indexOf(`Heating & Cooling`) !== -1) {
      var key = `${obj.Symbol || ``}|${obj.Name || ``}|${obj[`Star rating`] || ``}`;
      if (!seenHvacKeys[key]) {
        seenHvacKeys[key] = {
          symbol: obj.Symbol || ``,
          name: obj.Name || ``,
          starRating: obj[`Star rating`] || ``,
          systemType: cleanDotEnum(obj[`System type`] || ``),
          gasType: cleanDotEnum(obj[`Gas type`] || ``),
          year: cleanDotEnum(obj[`Year (age of appliance)`] || ``),
          notes: obj.Notes || ``,
          rooms: []
        };
      }
      if (obj.Room) {
        seenHvacKeys[key].rooms.push(obj.Room);
      }
    }
  }
  for (var hk in seenHvacKeys) {
    if (Object.prototype.hasOwnProperty.call(seenHvacKeys, hk)) {
      hvacAppliances.push(seenHvacKeys[hk]);
    }
  }

  var buildingClass = cleanDotEnum(planAttrs[`Building class?`] || ``);
  var isApartment = buildingClass.toLowerCase().indexOf(`class 2`) !== -1 || buildingClass.toLowerCase().indexOf(`apartment`) !== -1;
  var hasDeepEaves = false;
  for (var fi = 0; fi < floors.length; fi++) {
    var eavesFlag = (floors[fi].rawMap[`Are there eaves on this level?`] || ``).toLowerCase();
    var eaveW = floors[fi].rawMap[`Eave width`] || ``;
    var shadeOther = (floors[fi].rawMap[`Are there any other shade features on this level? (e.g. pergolas, patios, porches, verandahs)`] || ``).toLowerCase();
    if (eavesFlag === `yes` || eaveW.indexOf(`600`) !== -1 || eaveW.indexOf(`900`) !== -1 || shadeOther === `yes`) {
      hasDeepEaves = true;
    }
  }

  return {
    filename: filename,
    planAttrs: planAttrs,
    livingArea: parseNum(planAttrs[`Total living area: m²`] || planAttrs[`Above grade living area: m²`]),
    volume: parseNum(planAttrs[`Volume: m³`]),
    perimeter: parseNum(planAttrs[`Exterior perimeter: m`]),
    floorsCount: parseNum(planAttrs[`Floors`] || planAttrs[`Floor`]),
    roomsCount: parseNum(planAttrs[`Rooms`]),
    bedroomsCount: parseNum(planAttrs[`Bedrooms`] || planAttrs[`Bedroom`]),
    bathroomsCount: parseNum(planAttrs[`Bathrooms`] || planAttrs[`Bathroom`]),
    windowsCount: parseNum(planAttrs[`Windows`]),
    author: planAttrs[`Author`] || ``,
    projectDate: planAttrs[`Project creation date`] || ``,
    buildingClass: buildingClass,
    isApartment: isApartment,
    hasDeepEaves: hasDeepEaves,
    yearBuilt: planAttrs[`Year of construction (approval)?`] || ``,
    exposure: cleanDotEnum(planAttrs[`Exposure type?`] || ``),
    cooktop: cleanDotEnum(planAttrs[`What type of cooktop is installed?`] || ``),
    oven: cleanDotEnum(planAttrs[`What type of oven is installed?`] || ``),
    waterHeaterType: cleanDotEnum(planAttrs[`System type`] || ``),
    waterHeaterEff: cleanDotEnum(planAttrs[`Efficiency`] || ``),
    waterHeaterNotes: planAttrs[`Notes`] || ``,
    floors: floors,
    rooms: rooms,
    hvacAppliances: hvacAppliances,
    draughts: {
      wallVents: wallVents,
      unsealedCeilingFans: unsealedCeilingFans,
      sealedExhaustFans: sealedExhaustFans,
      chimneys: chimneys,
      chimneysWithDamper: chimneysWithDamper,
      gapsAndCracks: gapsAndCracks
    }
  };
}

function parseRapidRateCsv(text, filename) {
  var rows = parseCsvMatrix(text);
  var starRating = null;
  var starPi = null;
  var coolingMj = null;
  var coolingPi = null;
  var heatingMj = null;
  var heatingPi = null;
  var globalModel = ``;

  var appliances = [];
  var totalRow = null;
  var inApplianceTable = false;
  var colIdx = { app: 0, elec: 1, gas: 2, lpg: 3, other: 4, co2: 5 };

  for (var r = 0; r < rows.length; r++) {
    var row = rows[r];
    var c0 = (row[0] || ``).trim();
    var c0Lower = c0.toLowerCase();

    if (!c0) continue;

    if (c0Lower === `star rating`) {
      starRating = parseNum(row[1]);
      starPi = parsePiRange(row[2]);
    } else if (c0Lower === `cooling`) {
      coolingMj = parseNum(row[1]);
      coolingPi = parsePiRange(row[2]);
    } else if (c0Lower === `heating`) {
      heatingMj = parseNum(row[1]);
      heatingPi = parsePiRange(row[2]);
    } else if (c0Lower === `appliance`) {
      inApplianceTable = true;
      for (var c = 0; c < row.length; c++) {
        var h = (row[c] || ``).toLowerCase();
        if (h.indexOf(`appliance`) !== -1) colIdx.app = c;
        else if (h.indexOf(`electricity`) !== -1) colIdx.elec = c;
        else if (h.indexOf(`natural gas`) !== -1) colIdx.gas = c;
        else if (h.indexOf(`lpg`) !== -1) colIdx.lpg = c;
        else if (h.indexOf(`other`) !== -1) colIdx.other = c;
        else if (h.indexOf(`emission`) !== -1 || h.indexOf(`co2`) !== -1) colIdx.co2 = c;
      }
      continue;
    } else if (c0Lower === `global system model`) {
      inApplianceTable = false;
      globalModel = (row[1] || ``).replace(/^Model:\s*/i, ``).trim();
      continue;
    }

    if (inApplianceTable) {
      var item = {
        name: c0,
        elecKwh: parseNum(row[colIdx.elec]) || 0,
        gasMj: parseNum(row[colIdx.gas]) || 0,
        lpgMj: parseNum(row[colIdx.lpg]) || 0,
        otherMj: parseNum(row[colIdx.other]) || 0,
        emissionsKg: parseNum(row[colIdx.co2]) || 0
      };
      if (c0Lower === `total`) {
        totalRow = item;
      } else {
        appliances.push(item);
      }
    }
  }

  if (!totalRow && appliances.length > 0) {
    totalRow = appliances.reduce(function (acc, a) {
      acc.elecKwh += a.elecKwh;
      acc.gasMj += a.gasMj;
      acc.lpgMj += a.lpgMj;
      acc.otherMj += a.otherMj;
      acc.emissionsKg += a.emissionsKg;
      return acc;
    }, { name: `Total`, elecKwh: 0, gasMj: 0, lpgMj: 0, otherMj: 0, emissionsKg: 0 });
  }

  if (starRating === null && coolingMj === null && heatingMj === null && appliances.length === 0) {
    return null;
  }

  return {
    filename: filename,
    starRating: starRating,
    starPi: starPi,
    coolingMj: coolingMj,
    coolingPi: coolingPi,
    heatingMj: heatingMj,
    heatingPi: heatingPi,
    appliances: appliances,
    total: totalRow || { name: `Total`, elecKwh: 0, gasMj: 0, lpgMj: 0, otherMj: 0, emissionsKg: 0 },
    globalModel: globalModel || `RapidRate™ Whole of Home`
  };
}

function inferAddressFromFilename(filename) {
  if (!filename) return ``;
  var base = filename.replace(/\.csv$/i, ``)
    .replace(/\s*Statistics$/i, ``)
    .replace(/^(\d+)-(\d+)\s+/, `$1/$2 `)
    .replace(/^(\d+)\s+(\d+)\s+/, `$1/$2 `)
    .trim();
  return base;
}
