const STATUS_CONFIG = {
  'TERSEWA BARU':  { color: '#16a34a', badgeBg: 'bg-emerald-50 text-emerald-700 border-emerald-200', kpiBg: 'bg-emerald-50 text-emerald-700', label: 'TERSEWA BARU', optionLabel: 'TERSEWA BARU' },
  'TERJUAL':       { color: '#dc2626', badgeBg: 'bg-red-50 text-red-700 border-red-200', kpiBg: 'bg-red-50 text-red-700', label: 'TERJUAL', optionLabel: 'TERJUAL' },
  'AVAILABLE':     { color: '#0284c7', badgeBg: 'bg-sky-50 text-sky-700 border-sky-200', kpiBg: 'bg-sky-50 text-sky-700', label: 'AVAILABLE', optionLabel: 'AVAILABLE' },
  'EVENT SPACE':   { color: '#c2651c', badgeBg: 'bg-orange-50 text-orange-800 border-orange-200', kpiBg: 'bg-orange-50 text-orange-800', label: 'EVENT SPACE', optionLabel: 'EVENT SPACE' },
  'SEWA EXISTING': { color: '#eab308', badgeBg: 'bg-yellow-50 text-yellow-800 border-yellow-200', kpiBg: 'bg-yellow-50 text-yellow-800', label: 'SEWA EXISTING', optionLabel: 'SEWA EXISTING (SEWA LAMA)' },
  'BOOKED':        { color: '#7e22ce', badgeBg: 'bg-purple-50 text-purple-700 border-purple-200', kpiBg: 'bg-purple-50 text-purple-700', label: 'BOOKED', optionLabel: 'BOOKED' }
};

/**
 * Builds the 67 commercial units for Trans Park Lampung (639 x 565).
 * @returns {Array<Object>}
 */
function buildLampungUnits() {
  const units = [];

  // 1. EVENT SPACE (L-shaped polygon matching base layer cutout)
  units.push({
    id: 'EVENT SPACE',
    zone: 'East Anchor Zone',
    x: 52, y: 39, w: 155, h: 285,
    points: '51.2,39.2 206.5,39.8 207.2,348.2 175.4,349.5 173.8,323.9 59.5,322.7',
    status: 'EVENT SPACE',
    tenant: 'Trans Studio / Event Hall',
    notes: 'Main Exhibition & Event Anchor',
    fontSize: 13
  });

  // 2. TOP ROW LEFT (North Strip West: 30, 31, 32, 33, 35, 36, 37, 38, 39, 50)
  const topLeftIds = ['30', '31', '32', '33', '35', '36', '37', '38', '39', '50'];
  const topLeftStatuses = [
    'BOOKED', 'AVAILABLE', 'TERJUAL', 'TERJUAL', 'TERJUAL',
    'TERJUAL', 'AVAILABLE', 'AVAILABLE', 'TERJUAL', 'AVAILABLE'
  ];
  const tlBounds = [248.5, 261.8, 274.3, 287.0, 299.8, 312.5, 325.3, 338.0, 350.8, 363.5, 376.5];
  topLeftIds.forEach((id, idx) => {
    const x = tlBounds[idx];
    const w = +(tlBounds[idx + 1] - x - 0.8).toFixed(2);
    units.push({
      id, zone: 'South Strip East', x, y: 38.5, w, h: 35.5,
      status: topLeftStatuses[idx],
      tenant: topLeftStatuses[idx] === 'AVAILABLE' ? '' : `Tenant Unit ${id}`,
      notes: 'Ruko 2 Lantai', fontSize: 7.5
    });
  });

  // 3. TOP ROW RIGHT (North Strip East: 51, 52, 53, 55, 56, 57 + Corner: 58, 59, 60)
  const topRightIds = ['51', '52', '53', '55', '56', '57'];
  const topRightStatuses = ['TERJUAL', 'TERJUAL', 'TERJUAL', 'TERJUAL', 'TERSEWA BARU', 'TERSEWA BARU'];
  const trBounds = [383.5, 396.3, 409.3, 422.0, 434.8, 447.5, 460.5];
  topRightIds.forEach((id, idx) => {
    const x = trBounds[idx];
    const w = +(trBounds[idx + 1] - x - 0.8).toFixed(2);
    units.push({
      id, zone: 'South Strip West', x, y: 38.5, w, h: 35.5,
      status: topRightStatuses[idx],
      tenant: topRightStatuses[idx] === 'AVAILABLE' ? '' : `Tenant Unit ${id}`,
      notes: 'Ruko 2 Lantai', fontSize: 7.5
    });
  });
  units.push({ id: '58', zone: 'South-West Corner', x: 460.8, y: 38.5, w: 32.7, h: 10.0, status: 'TERJUAL', tenant: 'Tenant Unit 58', notes: 'Corner Hook Unit', fontSize: 7.2 });
  units.push({ id: '59', zone: 'South-West Corner', x: 460.8, y: 49.0, w: 32.7, h: 10.0, status: 'TERJUAL', tenant: 'Tenant Unit 59', notes: 'Corner Hook Unit', fontSize: 7.2 });
  units.push({ id: '60', zone: 'South-West Corner', x: 460.8, y: 59.5, w: 32.7, h: 14.5, status: 'TERJUAL', tenant: 'Tenant Unit 60', notes: 'Corner Hook Unit', fontSize: 7.5 });

  // 4. MIDDLE-LEFT STRIP UPPER (29, 28, 27, 26, 25, 23, 21, 20)
  const mlUpperIds = ['29', '28', '27', '26', '25', '23', '21', '20'];
  const mlUpperStatuses = ['TERJUAL', 'TERJUAL', 'TERJUAL', 'TERJUAL', 'AVAILABLE', 'AVAILABLE', 'AVAILABLE', 'TERJUAL'];
  const mluBounds = [114.5, 130.0, 143.0, 156.0, 168.0, 181.0, 194.0, 207.0, 221.0];
  mlUpperIds.forEach((id, idx) => {
    const y = mluBounds[idx];
    const h = +(mluBounds[idx + 1] - y - 0.8).toFixed(2);
    units.push({
      id, zone: 'Center-East Strip South', x: 209.8, y, w: 33.2, h,
      status: mlUpperStatuses[idx],
      tenant: mlUpperStatuses[idx] === 'AVAILABLE' ? '' : `Tenant Unit ${id}`,
      notes: 'Facing Promenade', fontSize: 7.5
    });
  });

  // 5. MIDDLE-LEFT STRIP LOWER (19, 18, 17, 16, 15, 12, 11B, 11A)
  const mlLowerSpecs = [
    { id: '19', y: 242.0, h: 17.2, status: 'TERSEWA BARU' },
    { id: '18', y: 260.0, h: 11.7, status: 'TERJUAL' },
    { id: '17', y: 272.5, h: 11.7, status: 'AVAILABLE' },
    { id: '16', y: 285.0, h: 11.7, status: 'TERJUAL' },
    { id: '15', y: 297.5, h: 11.7, status: 'TERJUAL' },
    { id: '12', y: 310.0, h: 14.2, status: 'TERJUAL' },
    { id: '11B', y: 325.0, h: 12.7, status: 'TERSEWA BARU' },
    { id: '11A', y: 338.5, h: 14.5, status: 'TERSEWA BARU' }
  ];
  mlLowerSpecs.forEach((item) => {
    units.push({
      id: item.id, zone: 'Center-East Strip North', x: 209.8, y: item.y, w: 33.2, h: item.h,
      status: item.status,
      tenant: item.id === '11A' ? 'PT. Kopi Bersama' : (item.status === 'AVAILABLE' ? '' : `Tenant Unit ${item.id}`),
      notes: item.id.startsWith('11') ? 'Double Frontage Corner' : 'Facing Promenade',
      fontSize: 7.5
    });
  });

  // 6. BOTTOM-CENTER ROW (7, 8, 9, 10, 11)
  const botCenterIds = ['7', '8', '9', '10', '11'];
  const botCenterBounds = [177.5, 192.5, 205.5, 218.0, 231.0, 246.0];
  botCenterIds.forEach((id, idx) => {
    const x = botCenterBounds[idx];
    const w = +(botCenterBounds[idx + 1] - x - 0.8).toFixed(2);
    units.push({
      id, zone: 'North Plaza Row', x, y: 354.0, w, h: 35.5,
      status: 'TERJUAL', tenant: `Tenant Unit ${id}`, notes: 'South Entrance Access', fontSize: 7.5
    });
  });

  // 7. MIDDLE-RIGHT MALL STRIP UPPER (61, 62, 63, 65, 66, 67, 68, 69)
  const mrUpperIds = ['61', '62', '63', '65', '66', '67', '68', '69'];
  const mrUpperStatuses = ['TERJUAL', 'AVAILABLE', 'AVAILABLE', 'TERJUAL', 'TERJUAL', 'TERJUAL', 'TERJUAL', 'TERJUAL'];
  const mruBounds = [118.0, 133.0, 145.5, 158.0, 171.0, 184.0, 196.0, 209.0, 222.0];
  mrUpperIds.forEach((id, idx) => {
    const y = mruBounds[idx];
    const h = +(mruBounds[idx + 1] - y - 0.8).toFixed(2);
    units.push({
      id, zone: 'Mall East Wing South', x: 294.8, y, w: 34.5, h,
      status: mrUpperStatuses[idx],
      tenant: mrUpperStatuses[idx] === 'AVAILABLE' ? '' : `Tenant Unit ${id}`,
      notes: 'Attached to Main Mall', fontSize: 7.2
    });
  });

  // 8. MIDDLE-RIGHT MALL STRIP LOWER (70, 71, 72, 73, 75, 76 + 77, 78)
  const mrLowerIds = ['70', '71', '72', '73', '75', '76'];
  const mrLowerStatuses = ['TERJUAL', 'TERJUAL', 'TERJUAL', 'TERJUAL', 'TERSEWA BARU', 'TERJUAL'];
  const mrlBounds = [241.5, 254.5, 267.0, 280.0, 293.0, 305.5, 318.0];
  mrLowerIds.forEach((id, idx) => {
    const y = mrlBounds[idx];
    const h = +(mrlBounds[idx + 1] - y - 0.8).toFixed(2);
    units.push({
      id, zone: 'Mall East Wing North', x: 294.8, y, w: 34.5, h,
      status: mrLowerStatuses[idx], tenant: `Tenant Unit ${id}`, notes: 'Attached to Main Mall', fontSize: 7.2
    });
  });
  units.push({ id: '77', zone: 'Mall North-East Corner', x: 294.8, y: 318.5, w: 17.0, h: 34.5, status: 'TERJUAL', tenant: 'Tenant Unit 77', notes: 'Corner Mall Unit', fontSize: 7.2 });
  units.push({ id: '78', zone: 'Mall North-East Corner', x: 312.3, y: 318.5, w: 17.0, h: 34.5, status: 'TERJUAL', tenant: 'Tenant Unit 78', notes: 'Corner Mall Unit', fontSize: 7.2 });

  // 9. BOTTOM-LEFT DETACHED BLOCK (79..83 & 1..6)
  const blBounds = [62.0, 77.0, 90.0, 102.5, 115.5, 130.0];
  ['79', '80', '81', '82', '83'].forEach((id, idx) => {
    const x = blBounds[idx];
    const w = +(blBounds[idx + 1] - x - 0.7).toFixed(2);
    const status = idx === 0 ? 'TERSEWA BARU' : 'TERJUAL';
    units.push({
      id, zone: 'North-East Pavilion', x, y: 363.5, w, h: 34.8,
      status, tenant: `Tenant Unit ${id}`, notes: 'Pavilion North Facing', fontSize: 7.0
    });
  });
  ['1', '2', '3', '5', '6'].forEach((id, idx) => {
    const x = blBounds[idx];
    const w = +(blBounds[idx + 1] - x - 0.7).toFixed(2);
    const status = idx === 0 ? 'TERSEWA BARU' : 'TERJUAL';
    units.push({
      id, zone: 'North-East Pavilion', x, y: 399.0, w, h: 33.8,
      status, tenant: `Tenant Unit ${id}`, notes: 'Pavilion South Facing', fontSize: 7.0
    });
  });

  return units;
}

/**
 * Builds the 18 commercial units for Trans Park Jember (1063 x 874).
 * @returns {Array<Object>}
 */
function buildJemberUnits() {
  const units = [];

  // Block A (West Anchor Strip: A1, A2, A3)
  const aSpecs = [
    { id: 'A1', y: 121.6, h: 39.4, status: 'TERJUAL' },
    { id: 'A2', y: 162.0, h: 39.0, status: 'TERJUAL' },
    { id: 'A3', y: 202.0, h: 45.0, status: 'TERJUAL' }
  ];
  aSpecs.forEach((item) => {
    units.push({
      id: item.id, zone: 'Block A (North)', x: 277.5, y: item.y, w: 99.0, h: item.h,
      status: item.status, tenant: `Tenant Unit ${item.id}`, notes: 'Anchor Commercial Bay', fontSize: 13
    });
  });

  // Block B Left (B18, B17, B16, B15, B12, B11, B10)
  const bLeftIds = ['B18', 'B17', 'B16', 'B15', 'B12', 'B11', 'B10'];
  const bLeftStatuses = ['TERJUAL', 'BOOKED', 'AVAILABLE', 'TERJUAL', 'TERJUAL', 'AVAILABLE', 'TERJUAL'];
  const bLeftBounds = [377.5, 416.5, 454.5, 493.0, 531.8, 571.0, 609.4, 650.0];
  bLeftIds.forEach((id, idx) => {
    const x = bLeftBounds[idx];
    const w = +(bLeftBounds[idx + 1] - x - 1.0).toFixed(2);
    units.push({
      id, zone: 'Block B North', x, y: 146.5, w, h: 99.5,
      status: bLeftStatuses[idx],
      tenant: bLeftStatuses[idx] === 'AVAILABLE' ? '' : `Tenant Unit ${id}`,
      notes: 'Ruko Promenade', fontSize: 11.5
    });
  });

  // Block B Right (B9, B8, B7, B6, B5, B3, B2, B1)
  const bRightIds = ['B9', 'B8', 'B7', 'B6', 'B5', 'B3', 'B2', 'B1'];
  const bRightStatuses = ['TERJUAL', 'TERJUAL', 'TERSEWA BARU', 'AVAILABLE', 'AVAILABLE', 'BOOKED', 'BOOKED', 'BOOKED'];
  const bRightBounds = [672.5, 711.5, 751.0, 790.0, 829.0, 868.5, 908.5, 948.5, 987.0];
  bRightIds.forEach((id, idx) => {
    const x = bRightBounds[idx];
    const w = +(bRightBounds[idx + 1] - x - 1.0).toFixed(2);
    units.push({
      id, zone: 'Block B South', x, y: 148.5, w, h: 98.5,
      status: bRightStatuses[idx],
      tenant: bRightStatuses[idx] === 'AVAILABLE' ? '' : `Tenant Unit ${id}`,
      notes: 'Ruko Promenade', fontSize: 11.5
    });
  });

  return units;
}

/**
 * Builds the 65 commercial units for Trans Park Kupang (1133 x 608).
 * Coordinates calibrated directly to assets/kupang-base.png bay walls.
 * @returns {Array<Object>}
 */
function buildKupangUnits() {
  const units = [];

  // 1. West Strip Upper (55, 53, 52, 51, 50, 39, 38, 37, 36) -> x=61..129, y=33..272
  const wUpIds = ['55', '53', '52', '51', '50', '39', '38', '37', '36'];
  const wUpStatuses = ['SEWA EXISTING', 'SEWA EXISTING', 'SEWA EXISTING', 'SEWA EXISTING', 'AVAILABLE', 'AVAILABLE', 'AVAILABLE', 'AVAILABLE', 'AVAILABLE'];
  const wUpStartY = 33.0, wUpStep = (272.0 - 33.0) / wUpIds.length;
  wUpIds.forEach((id, idx) => {
    units.push({
      id, zone: 'North-East Strip East',
      x: 61.5, y: +(wUpStartY + idx * wUpStep).toFixed(2),
      w: 67.0, h: +(wUpStep - 1.0).toFixed(2),
      status: wUpStatuses[idx],
      tenant: wUpStatuses[idx] === 'AVAILABLE' ? '' : `Tenant Unit ${id}`,
      notes: 'West Perimeter Ruko', fontSize: 10.5
    });
  });

  // 2. West Strip Lower (35, 33, 32, 31, 30) -> x=61..129, y=289..448 (30 taller at bottom)
  const wLoSpecs = [
    { id: '35', y: 289.0, h: 26.5, status: 'AVAILABLE' },
    { id: '33', y: 316.5, h: 26.5, status: 'AVAILABLE' },
    { id: '32', y: 344.0, h: 26.5, status: 'AVAILABLE' },
    { id: '31', y: 371.5, h: 26.5, status: 'AVAILABLE' },
    { id: '30', y: 399.0, h: 49.0, status: 'BOOKED' }
  ];
  wLoSpecs.forEach((item) => {
    units.push({
      id: item.id, zone: 'North-East Strip North',
      x: 61.5, y: item.y, w: 67.0, h: item.h,
      status: item.status,
      tenant: item.status === 'AVAILABLE' ? '' : `Tenant Unit ${item.id}`,
      notes: 'West Perimeter Ruko', fontSize: 10.5
    });
  });

  // 3. Inner Mall West Top Row (66, 67, 68, 69) -> x=278..381, y=68..132
  const imTopIds = ['66', '67', '68', '69'];
  const imTopStartX = 278.0, imTopStep = (381.0 - 278.0) / imTopIds.length;
  imTopIds.forEach((id, idx) => {
    units.push({
      id, zone: 'Inner Mall South-East',
      x: +(imTopStartX + idx * imTopStep).toFixed(2), y: 68.0,
      w: +(imTopStep - 1.0).toFixed(2), h: 64.0,
      status: 'SEWA EXISTING', tenant: `Tenant Unit ${id}`, notes: 'Mall Frontage', fontSize: 10.0
    });
  });

  // 4. Inner Mall West Upper (65, 63, 62, 61, 60) -> x=279..342, y=132..272
  const imUpIds = ['65', '63', '62', '61', '60'];
  const imUpStatuses = ['SEWA EXISTING', 'SEWA EXISTING', 'AVAILABLE', 'AVAILABLE', 'AVAILABLE'];
  const imUpStartY = 132.0, imUpStep = (272.0 - 132.0) / imUpIds.length;
  imUpIds.forEach((id, idx) => {
    units.push({
      id, zone: 'Inner Mall North-East East',
      x: 279.0, y: +(imUpStartY + idx * imUpStep).toFixed(2),
      w: 63.0, h: +(imUpStep - 1.0).toFixed(2),
      status: imUpStatuses[idx],
      tenant: imUpStatuses[idx] === 'AVAILABLE' ? '' : `Tenant Unit ${id}`,
      notes: 'Mall Frontage', fontSize: 10.5
    });
  });

  // 5. Inner Mall West Lower (59, 58, 57, 56) -> x=279..342, y=339..446
  const imLoIds = ['59', '58', '57', '56'];
  const imLoStatuses = ['SEWA EXISTING', 'AVAILABLE', 'AVAILABLE', 'AVAILABLE'];
  const imLoStartY = 339.0, imLoStep = (446.0 - 339.0) / imLoIds.length;
  imLoIds.forEach((id, idx) => {
    units.push({
      id, zone: 'Inner Mall North-East North',
      x: 279.0, y: +(imLoStartY + idx * imLoStep).toFixed(2),
      w: 63.0, h: +(imLoStep - 1.0).toFixed(2),
      status: imLoStatuses[idx],
      tenant: imLoStatuses[idx] === 'AVAILABLE' ? '' : `Tenant Unit ${id}`,
      notes: 'Mall Frontage', fontSize: 10.5
    });
  });

  // 6. North Mall Strip Left (70, 71, 72) -> x=431..513, y=68..132
  const nLeftIds = ['70', '71', '72'];
  const nLeftStatuses = ['AVAILABLE', 'AVAILABLE', 'TERJUAL'];
  const nLeftStartX = 431.0, nLeftStep = (513.0 - 431.0) / nLeftIds.length;
  nLeftIds.forEach((id, idx) => {
    units.push({
      id, zone: 'South-East Mall Strip East',
      x: +(nLeftStartX + idx * nLeftStep).toFixed(2), y: 68.0,
      w: +(nLeftStep - 1.0).toFixed(2), h: 64.0,
      status: nLeftStatuses[idx],
      tenant: nLeftStatuses[idx] === 'AVAILABLE' ? '' : `Tenant Unit ${id}`,
      notes: 'North Mall Wing', fontSize: 10.0
    });
  });

  // 7. North Mall Strip Right (73, 75, 76, 77, 78, 79, 80, 81, 82) -> x=546..790, y=68..132
  const nRightIds = ['73', '75', '76', '77', '78', '79', '80', '81', '82'];
  const nRightStatuses = [
    'AVAILABLE', 'AVAILABLE', 'TERSEWA BARU', 'TERSEWA BARU', 'TERSEWA BARU',
    'SEWA EXISTING', 'SEWA EXISTING', 'TERSEWA BARU', 'TERJUAL'
  ];
  const nRightStartX = 546.0, nRightStep = (790.0 - 546.0) / nRightIds.length;
  nRightIds.forEach((id, idx) => {
    units.push({
      id, zone: 'South-East Mall Strip South',
      x: +(nRightStartX + idx * nRightStep).toFixed(2), y: 68.0,
      w: +(nRightStep - 1.0).toFixed(2), h: 64.0,
      status: nRightStatuses[idx],
      tenant: nRightStatuses[idx] === 'AVAILABLE' ? '' : `Tenant Unit ${id}`,
      notes: 'North Mall Wing', fontSize: 10.0
    });
  });

  // North-East Corner (85 top, 83 bottom) -> x=791..854, y=58..132
  units.push({ id: '85', zone: 'South Corner', x: 791.0, y: 58.0, w: 63.0, h: 36.5, status: 'TERJUAL', tenant: 'Tenant Unit 85', notes: 'Corner Unit', fontSize: 11.0 });
  units.push({ id: '83', zone: 'South Corner', x: 791.0, y: 95.5, w: 63.0, h: 36.5, status: 'TERJUAL', tenant: 'Tenant Unit 83', notes: 'Corner Unit', fontSize: 11.0 });

  // 8. South Strip West (29..15) -> x=157..530, y=515..581
  units.push({ id: '29', zone: 'North-West Strip North', x: 157.0, y: 515.0, w: 52.0, h: 66.0, status: 'AVAILABLE', tenant: '', notes: 'South Corner Wide', fontSize: 11.0 });
  const sWestIds = ['28', '27', '26', '25', '23', '21', '20', '19', '18', '17', '16', '15'];
  const sWestStartX = 210.0, sWestStep = (530.0 - 210.0) / sWestIds.length;
  sWestIds.forEach((id, idx) => {
    units.push({
      id, zone: 'North-West Strip North',
      x: +(sWestStartX + idx * sWestStep).toFixed(2), y: 515.0,
      w: +(sWestStep - 1.0).toFixed(2), h: 66.0,
      status: 'AVAILABLE', tenant: '', notes: 'South Promenade', fontSize: 10.0
    });
  });

  // 9. South Strip East (12, 11, 10, 9, 8, 7, 6, 5, 3) -> x=553..795, y=515..581
  const sEastIds = ['12', '11', '10', '9', '8', '7', '6', '5', '3'];
  const sEastStartX = 553.0, sEastStep = (795.0 - 553.0) / sEastIds.length;
  sEastIds.forEach((id, idx) => {
    units.push({
      id, zone: 'North-West Strip West',
      x: +(sEastStartX + idx * sEastStep).toFixed(2), y: 515.0,
      w: +(sEastStep - 1.0).toFixed(2), h: 66.0,
      status: 'AVAILABLE', tenant: '', notes: 'South Promenade', fontSize: 10.0
    });
  });

  // South-East Corner (2 top, 1 bottom) -> x=795..866, y=515..588
  units.push({ id: '2', zone: 'West Corner', x: 795.5, y: 515.0, w: 70.5, h: 36.5, status: 'TERSEWA BARU', tenant: 'Tenant Unit 2', notes: 'Corner Unit', fontSize: 11.0 });
  units.push({ id: '1', zone: 'West Corner', x: 795.5, y: 552.5, w: 70.5, h: 35.5, status: 'TERJUAL', tenant: 'Tenant Unit 1', notes: 'Corner Unit', fontSize: 11.0 });

  return units;
}

const PROJECTS = {
  lampung: {
    id: 'lampung',
    name: 'Trans Park Lampung',
    shortName: 'Lampung',
    logo: 'assets/transpark-logo.png',
    viewBox: '0 0 639 565',
    width: 639,
    height: 565,
    baseImage: 'assets/masterplan-base.png',
    topImage: { href: 'assets/masterplan-top.png', x: 50.94, y: 37.67, width: 461.15, height: 425.60 },
    sheetUrl: 'https://docs.google.com/spreadsheets/d/1ymO4XiN7V3t4Lsf9yyCYEJI189rYRC3w4ovyDt3xahE/edit',
    sheetName: 'Trans_Park_Lampung_Masterplan_Stock',
    storageKey: 'transpark_lampung_units_v6',
    logKey: 'transpark_lampung_logs_v5',
    syncKey: 'transpark_lampung_sync_v2',
    defaultUnitId: '11A',
    compassDeg: 180,
    statuses: ['TERSEWA BARU', 'TERJUAL', 'AVAILABLE', 'EVENT SPACE', 'BOOKED'],
    buildUnits: buildLampungUnits
  },
  jember: {
    id: 'jember',
    name: 'Trans Park Jember',
    shortName: 'Jember',
    logo: 'assets/jember-logo.png',
    viewBox: '0 0 1063 874',
    width: 1063,
    height: 874,
    baseImage: 'assets/jember-base.png',
    topImage: { href: 'assets/jember-top.png', x: 0, y: 0, width: 1335.51, height: 260.61 },
    sheetUrl: 'https://docs.google.com/spreadsheets/d/1ymO4XiN7V3t4Lsf9yyCYEJI189rYRC3w4ovyDt3xahE/edit#gid=922847149',
    sheetName: 'Trans_Park_Jember_Masterplan_Stock',
    storageKey: 'transpark_jember_units_v2',
    logKey: 'transpark_jember_logs_v1',
    syncKey: 'transpark_jember_sync_v1',
    defaultUnitId: 'B16',
    compassDeg: 270,
    statuses: ['TERSEWA BARU', 'TERJUAL', 'AVAILABLE', 'SEWA EXISTING', 'BOOKED'],
    buildUnits: buildJemberUnits
  },
  kupang: {
    id: 'kupang',
    name: 'Trans Park Kupang',
    shortName: 'Kupang',
    logo: 'assets/kupang-logo.png',
    viewBox: '0 0 1133 608',
    width: 1133,
    height: 608,
    baseImage: 'assets/kupang-base.png',
    topImage: null,
    sheetUrl: 'https://docs.google.com/spreadsheets/d/1ymO4XiN7V3t4Lsf9yyCYEJI189rYRC3w4ovyDt3xahE/edit#gid=1064518902',
    sheetName: 'Trans_Park_Kupang_Masterplan_Stock',
    storageKey: 'transpark_kupang_units_v4',
    logKey: 'transpark_kupang_logs_v3',
    syncKey: 'transpark_kupang_sync_v1',
    defaultUnitId: '70',
    compassDeg: 235,
    statuses: ['TERSEWA BARU', 'TERJUAL', 'AVAILABLE', 'SEWA EXISTING', 'BOOKED'],
    buildUnits: buildKupangUnits
  }
};
