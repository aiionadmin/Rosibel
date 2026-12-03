import QRCode from "qrcode";

export async function qrDataUrl(text: string, size = 160): Promise<string> {
  return QRCode.toDataURL(text, {
    width: size,
    margin: 1,
    color: { dark: "#141a31", light: "#f6f3ee" },
    errorCorrectionLevel: "M",
  });
}

export async function qrSvgString(text: string): Promise<string> {
  return QRCode.toString(text, {
    type: "svg",
    margin: 1,
    color: { dark: "#141a31", light: "#f6f3ee" },
    errorCorrectionLevel: "M",
  });
}
