export async function exportQrPdf(
  endpoint: string,
  codes: string[],
  layout: "A5" | "A4-1" | "A4-2" | "A4-4",
  print = false,
) {
  const tab = print ? window.open("about:blank", "_blank") : null;
  if (print && !tab)
    throw new Error(
      "Allow popups to open the print-ready PDF, or download it instead.",
    );
  try {
    const response = await fetch("/api/" + endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ codes, layout }),
      signal: AbortSignal.timeout(120000),
    });
    if (!response.ok) {
      const body = await response.json();
      throw new Error(body.message || "Could not prepare the PDF.");
    }
    if (!response.headers.get("content-type")?.includes("application/pdf"))
      throw new Error("The PDF could not be generated.");
    const url = URL.createObjectURL(await response.blob());
    if (tab) {
      tab.opener = null;
      tab.location.href = url;
    } else {
      const link = document.createElement("a");
      link.href = url;
      link.download = "kemisto-qr-displays.pdf";
      document.body.append(link);
      link.click();
      link.remove();
    }
    window.setTimeout(() => URL.revokeObjectURL(url), 300000);
  } catch (error) {
    tab?.close();
    throw error;
  }
}
