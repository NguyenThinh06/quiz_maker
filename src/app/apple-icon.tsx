import { ImageResponse } from "next/og";

export const size = {
  width: 180,
  height: 180,
};

export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "#FFD027",
        color: "#000000",
        fontSize: 120,
        fontWeight: 900,
        border: "8px solid #000000",
        borderRadius: "32px",
      }}
    >
      Q
    </div>,
    {
      ...size,
    },
  );
}
