import { useMemo } from 'react';
import QRCode from 'qrcode';

/**
 * Renderiza un código QR estándar ISO/IEC 18004 real en SVG vectorial nítido.
 */
export default function QrCodeSvg({ seedText = 'RV-000001', size = 172 }) {
  const { viewSize, pathData } = useMemo(() => {
    const content = String(seedText || 'RV-000001');
    const qr = QRCode.create(content, { errorCorrectionLevel: 'M' });
    const count = qr.modules.size;
    const margin = 2;
    const total = count + margin * 2;
    const cmds = [];

    for (let r = 0; r < count; r += 1) {
      for (let c = 0; c < count; c += 1) {
        if (qr.modules.get(r, c)) {
          cmds.push(`M${c + margin},${r + margin}h1v1h-1z`);
        }
      }
    }

    return { viewSize: total, pathData: cmds.join('') };
  }, [seedText]);

  return (
    <svg
      viewBox={`0 0 ${viewSize} ${viewSize}`}
      width={size}
      height={size}
      shapeRendering="crispEdges"
      role="img"
      aria-label={`Código QR ${seedText}`}
      style={{
        display: 'block',
        margin: '0 auto',
        background: '#ffffff',
        border: '1px solid var(--border-200)',
        borderRadius: '12px',
      }}
    >
      <rect width={viewSize} height={viewSize} fill="#ffffff" />
      <path d={pathData} fill="#0f2419" />
    </svg>
  );
}
