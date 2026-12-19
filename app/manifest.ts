import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "JobRadar",
    short_name: "JobRadar",
    lang: "en",
    start_url: "/",
    display: "standalone",
    background_color: "#f6f8f7",
    theme_color: "#007354",
    icons: [192, 512].map((size) => ({
      src: "/radar-" + size + ".png",
      sizes: size + "x" + size,
      type: "image/png",
    })),
  };
}
