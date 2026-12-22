const svgUrl = (svg: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;

const FONT = 'font-family="Inter,Arial,sans-serif"';

/** A requests-per-minute chart for one host; `attack` is the red area over the legit traffic. */
const trafficChart = (title: string, attack: string, note: string, noteColor: string) =>
  svgUrl(
    `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="448" viewBox="0 0 800 448" ${FONT}>` +
      // The top band is left empty for the before/after labels.
      '<rect width="800" height="448" fill="#ffffff"/><g transform="translate(0 48)">' +
      `<text x="32" y="44" font-size="20" font-weight="600" fill="#1f2937">${title}</text>` +
      '<text x="32" y="70" font-size="14" fill="#6b7280">api.shop-prod.internal · requests per minute</text>' +
      '<g stroke="#e5e7eb">' +
      '<path d="M32 120h736M32 180h736M32 240h736M32 300h736M32 360h736"/></g>' +
      `<path d="${attack}" fill="#ef4444" fill-opacity="0.35" stroke="#dc2626" stroke-width="2"/>` +
      '<path d="M32 320 C120 300 180 310 260 300 S400 290 480 305 S640 295 768 300" fill="none" stroke="#2563eb" stroke-width="3"/>' +
      '<g font-size="12" fill="#6b7280"><text x="32" y="384">14:00</text><text x="272" y="384">14:20</text><text x="512" y="384">14:40</text><text x="730" y="384">15:00</text></g>' +
      `<rect x="560" y="28" width="208" height="32" rx="16" fill="${noteColor}" fill-opacity="0.12"/>` +
      `<text x="664" y="49" font-size="13" font-weight="600" fill="${noteColor}" text-anchor="middle">${note}</text>` +
      '</g></svg>',
  );

export const TRAFFIC_BEFORE = trafficChart(
  'Credential stuffing on /api/v1/login',
  'M32 360 L200 350 L260 150 L320 110 L380 140 L440 100 L500 130 L560 120 L620 160 L680 140 L768 150 L768 360 Z',
  '48,210 attacks, 0 blocked',
  '#dc2626',
);

export const TRAFFIC_AFTER = trafficChart(
  'Credential stuffing on /api/v1/login',
  'M32 360 L200 350 L260 340 L320 352 L380 348 L440 354 L500 350 L560 356 L620 352 L680 355 L768 356 L768 360 Z',
  '48,210 attacks, all blocked',
  '#16a34a',
);

/** A response to `GET /search?q=' OR 1=1--` as the attacker sees it. */
const responsePage = (status: string, statusColor: string, lines: string[], centered = false) =>
  svgUrl(
    `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="360" viewBox="0 0 800 360" ${FONT}>` +
      '<rect width="800" height="360" fill="#0f172a"/>' +
      '<rect x="0" y="0" width="800" height="48" fill="#1e293b"/>' +
      `<text x="24" y="30" font-size="14" fill="#cbd5e1" font-family="Menlo,monospace">GET /search?q=' OR 1=1-- HTTP/1.1</text>` +
      `<text x="776" y="30" font-size="14" font-weight="700" fill="${statusColor}" text-anchor="end" font-family="Menlo,monospace">${status}</text>` +
      lines
        .map((line, i) =>
          centered
            ? `<text x="400" y="${120 + i * 36}" font-size="${i === 0 ? 28 : 16}" font-weight="${i === 0 ? 700 : 400}" fill="${i === 0 ? statusColor : '#e2e8f0'}" text-anchor="middle" font-family="Menlo,monospace">${line}</text>`
            : `<text x="24" y="${92 + i * 28}" font-size="15" fill="#e2e8f0" font-family="Menlo,monospace">${line}</text>`,
        )
        .join('') +
      '</svg>',
  );

export const RESPONSE_BEFORE = responsePage('200 OK', '#f87171', [
  '[',
  '  { "id": 1, "email": "anna.k@shop.example", "card": "4111 **** 1111" },',
  '  { "id": 2, "email": "j.doe@shop.example", "card": "5500 **** 0004" },',
  '  { "id": 3, "email": "m.lee@shop.example", "card": "3400 **** 0009" },',
  '  { "id": 4, "email": "ops@shop.example", "role": "admin" },',
  '  ... 12,804 more rows',
  ']',
]);

export const RESPONSE_AFTER = responsePage(
  '403 Forbidden',
  '#4ade80',
  [
    'Request blocked',
    'attack_type: sqli',
    'rule: Virtual patch for /search, parameter q',
    'node: wallarm-node-eu-1',
    'request_id: 7f3c9a21e4b0',
  ],
  true,
);
