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

function getLandscapeCaptureSize() {
  const viewportWidth = window.innerWidth;
  const viewportHeight = window.innerHeight;

  return {
    width: Math.max(viewportWidth, viewportHeight),
    height: Math.min(viewportWidth, viewportHeight),
    shouldForceLandscape: viewportHeight > viewportWidth,
  };
}

async function renderElementToCanvas(target, width, height) {
  return html2canvas(target, {
    backgroundColor: "#000000",
    useCORS: true,
    allowTaint: false,
    scale: Math.min(2, window.devicePixelRatio || 1.5),
    logging: false,
    width,
    height,
    windowWidth: width,
    windowHeight: height,
  });
}

async function captureLandscapeClone(element, width, height) {
  const host = document.createElement("div");
  host.setAttribute("data-pdf-landscape-host", "true");
  host.style.position = "fixed";
  host.style.top = "0";
  host.style.left = "0";
  host.style.width = `${width}px`;
  host.style.height = `${height}px`;
  host.style.overflow = "hidden";
  host.style.background = "#000000";
  host.style.zIndex = "9999";

  const clone = element.cloneNode(true);
  clone.removeAttribute("id");
  clone.style.position = "relative";
  clone.style.inset = "auto";
  clone.style.top = "auto";
  clone.style.left = "auto";
  clone.style.right = "auto";
  clone.style.bottom = "auto";
  clone.style.width = "100%";
  clone.style.height = "100%";

  host.appendChild(clone);
  document.body.appendChild(host);

  try {
    await waitForImages(clone);
    await new Promise((resolve) => {
      requestAnimationFrame(() => requestAnimationFrame(resolve));
    });
    return await renderElementToCanvas(host, width, height);
  } finally {
    host.remove();
  }
}

export async function captureElementToPdfBlob(element) {
  const { width, height, shouldForceLandscape } = getLandscapeCaptureSize();

  await waitForImages(element);

  const canvas = shouldForceLandscape
    ? await captureLandscapeClone(element, width, height)
    : await renderElementToCanvas(
        element,
        element.clientWidth,
        element.clientHeight
      );

  const imageData = canvas.toDataURL("image/jpeg", 0.92);
  const pdf = new jsPDF({
    orientation: "landscape",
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
