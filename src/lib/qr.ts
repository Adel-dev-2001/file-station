export type QrErrorCorrectionLevel = 'L' | 'M' | 'Q' | 'H';
export type QrEncodingMode = 'numeric' | 'alphanumeric' | 'byte';
export type QrCapacityUnit = 'chars' | 'bytes';

// Version 40 single-segment capacities (ISO/IEC 18004) matching qrcode.react's QrSegment.makeSegments.
export const QR_CAPACITY_BY_MODE: Record<
  QrEncodingMode,
  Record<QrErrorCorrectionLevel, number>
> = {
  numeric: { L: 7089, M: 5596, Q: 3993, H: 3057 },
  alphanumeric: { L: 4296, M: 3391, Q: 2420, H: 1852 },
  byte: { L: 2953, M: 2331, Q: 1663, H: 1273 },
};

export const QR_CAPACITY_BYTES: Record<QrErrorCorrectionLevel, number> =
  QR_CAPACITY_BY_MODE.byte;

export const QR_DEFAULT_LEVEL: QrErrorCorrectionLevel = 'H';
export const QR_SIZE_MIN = 128;
export const QR_SIZE_MAX = 512;
export const QR_SIZE_STEP = 8;
export const QR_DEFAULT_SIZE = 256;
export const QR_MARGIN_SIZE = 4;

const NUMERIC_MODE_RE = /^[0-9]+$/;
const ALPHANUMERIC_MODE_RE = /^[0-9A-Z $%*+\-./:]+$/;

export interface QrCapacityStatus {
  mode: QrEncodingMode;
  unit: QrCapacityUnit;
  used: number;
  max: number;
  remaining: number;
  isWithinCapacity: boolean;
}

const textEncoder = new TextEncoder();

export function getUtf8ByteLength(text: string): number {
  return textEncoder.encode(text).length;
}

export function detectQrEncodingMode(text: string): QrEncodingMode {
  if (!text) {
    return 'byte';
  }
  if (NUMERIC_MODE_RE.test(text)) {
    return 'numeric';
  }
  if (ALPHANUMERIC_MODE_RE.test(text)) {
    return 'alphanumeric';
  }
  return 'byte';
}

export function getQrCapacityStatus(
  text: string,
  level: QrErrorCorrectionLevel = QR_DEFAULT_LEVEL,
): QrCapacityStatus {
  const mode = detectQrEncodingMode(text);
  const unit: QrCapacityUnit = mode === 'byte' ? 'bytes' : 'chars';
  const used = mode === 'byte' ? getUtf8ByteLength(text) : text.length;
  const max = QR_CAPACITY_BY_MODE[mode][level];
  return {
    mode,
    unit,
    used,
    max,
    remaining: max - used,
    isWithinCapacity: used <= max,
  };
}
