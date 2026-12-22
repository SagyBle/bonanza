import html2canvas from "html2canvas";
import { jsPDF } from "jspdf";

export const WIDE_DISPLAY_CAPTURE_ID = "wide-display-capture";

export function waitForImages(root) {
  const images = Array.from(root.querySelectorAll("img"));

  return Promise.all(
    images.map((img) => {
      if (img.complete) {
        return Promise.resolve();
      }

      return new Promise((resolve) => {
        const finish = () => resolve();
        img.addEventListener("load", finish, { once: true });
        img.addEventListener("error", finish, { once: true });
        setTimeout(finish, 4000);
      });
    })
  );
}

export async function waitForElement(id, timeoutMs = 5000) {
  const start = Date.now();

  while (Date.now() - start < timeoutMs) {
    const element = document.getElementById(id);
    if (element) return element;
    await new Promise((resolve) => requestAnimationFrame(resolve));
  }

  throw new Error("Wide display is not ready for PDF capture");
}

export function buildTablePdfFilename(title) {
  const safeTitle = String(title || "table")
    .trim()
    .replace(/[^\w\u0590-\u05FF-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40);

  return `bonanza-${safeTitle || "table"}.pdf`;
}

export async function captureElementToPdfBlob(element) {
  const canvas = await html2canvas(element, {
    backgroundColor: "#000000",
    useCORS: true,
    allowTaint: false,
    scale: Math.min(2, window.devicePixelRatio || 1.5),
    logging: false,
    width: element.clientWidth,
    height: element.clientHeight,
    windowWidth: element.clientWidth,
    windowHeight: element.clientHeight,
  });

  const imageData = canvas.toDataURL("image/jpeg", 0.92);
  const orientation = canvas.width >= canvas.height ? "landscape" : "portrait";
  const pdf = new jsPDF({
    orientation,
    unit: "px",
    format: [canvas.width, canvas.height],
    compress: true,
  });

  pdf.addImage(imageData, "JPEG", 0, 0, canvas.width, canvas.height);
  return pdf.output("blob");
}

export async function shareOrDownloadPdf(blob, filename) {
  const file = new File([blob], filename, { type: "application/pdf" });

  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({
        files: [file],
        title: filename,
      });
      return "shared";
    } catch (error) {
      if (error?.name === "AbortError") {
        return "cancelled";
      }
    }
  }

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
  return "downloaded";
}
