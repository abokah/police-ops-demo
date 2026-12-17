// NEW: Mobile/src/services/gambiaDemoIdBarcodeService.ts
// SYNTHETIC SCANNER FOUNDATION ONLY. Not a Gambian government document parser.
// PDF417 describes barcode transport, not its identity payload or authenticity.
// Only the two exact invented demo fixtures below are accepted. Everything else
// is refused without returning/logging/persisting its raw payload or a URL.
// A real Gambian payload specification and authorized test fixtures are needed
// before national-ID/DL extraction. Never infer NIN lengths or birth dates here.
// No camera, permissions, API requests, storage, navigation or person creation.
// Import has no operations. Demo results must NEVER feed production lookup/create.

export const GAMBIA_DEMO_NATIONAL_ID_BARCODE =
  'POLICEAPP-DEMO-ID|1|GM|NATIONAL_ID|DEMO-GM-NID-001';
export const GAMBIA_DEMO_DRIVING_LICENCE_BARCODE =
  'POLICEAPP-DEMO-ID|1|GM|DRIVING_LICENCE|DEMO-GM-DL-001';
export const GAMBIA_DEMO_BARCODE_MAX_CHARACTERS = 2048;

export type GambiaDemoDocumentType = 'NATIONAL_ID' | 'DRIVING_LICENCE';
export type GambiaDemoBarcodeRefusalCode =
  | 'WRONG_BARCODE_TYPE' | 'INVALID_SCAN_DATA' | 'EMPTY_SCAN'
  | 'SCAN_TOO_LARGE' | 'UNSUPPORTED_DOCUMENT_FORMAT' | 'INVALID_DEMO_PAYLOAD';
export interface GambiaDemoBarcodePreview {
  readonly kind: 'DEMO_ACCEPTED';
  readonly countryCode: 'GM';
  readonly documentType: GambiaDemoDocumentType;
  readonly syntheticReference: 'DEMO-GM-NID-001' | 'DEMO-GM-DL-001';
  readonly verification: 'NOT_VERIFIED';
  readonly personLookupAllowed: false;
  readonly message: string;
}
export interface GambiaDemoBarcodeRefusal {
  readonly kind: 'REFUSED';
  readonly code: GambiaDemoBarcodeRefusalCode;
  readonly message: string;
}
export type GambiaDemoBarcodeResult =
  GambiaDemoBarcodePreview | GambiaDemoBarcodeRefusal;

function refuse(code: GambiaDemoBarcodeRefusalCode): GambiaDemoBarcodeRefusal {
  // Fixed message: do not echo ID numbers, names, raw barcode data or URLs.
  return Object.freeze({ kind: 'REFUSED', code,
    message: 'This prototype accepts synthetic demonstration barcodes only. Use manual lookup for real documents.' });
}

export function parseGambiaDemoIdBarcode(
  barcodeType: unknown,
  scanData: unknown
): GambiaDemoBarcodeResult {
  if (barcodeType !== 'pdf417') return refuse('WRONG_BARCODE_TYPE');
  if (typeof scanData !== 'string') return refuse('INVALID_SCAN_DATA');
  if (scanData.length === 0) return refuse('EMPTY_SCAN');
  if (scanData.length > GAMBIA_DEMO_BARCODE_MAX_CHARACTERS) return refuse('SCAN_TOO_LARGE');
  if (!scanData.startsWith('POLICEAPP-DEMO-ID|')) {
    return refuse('UNSUPPORTED_DOCUMENT_FORMAT');
  }
  // Exact fixtures, no coercion, trimming, JSON parsing, URL fetching or opening.
  // Whitelisting means additional fields/control characters cannot be accepted.
  if (scanData !== GAMBIA_DEMO_NATIONAL_ID_BARCODE
      && scanData !== GAMBIA_DEMO_DRIVING_LICENCE_BARCODE) {
    return refuse('INVALID_DEMO_PAYLOAD');
  }
  const national = scanData === GAMBIA_DEMO_NATIONAL_ID_BARCODE;
  return Object.freeze({
    kind: 'DEMO_ACCEPTED', countryCode: 'GM',
    documentType: national ? 'NATIONAL_ID' : 'DRIVING_LICENCE',
    syntheticReference: national ? 'DEMO-GM-NID-001' : 'DEMO-GM-DL-001',
    verification: 'NOT_VERIFIED', personLookupAllowed: false,
    message: 'Synthetic scanner demonstration only. Not a verified identity and not eligible for person lookup or creation.'
  });
}
