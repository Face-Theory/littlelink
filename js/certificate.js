// Builds the first-visit certificate PDF in the browser: no backend, the receipt number is verified in the studio
// against the SumUp dashboard. Positions match the Figma export (A5 landscape, 595 x 420 pt, back = page 2).
(() => {
    const CERTIFICATES = {
        beratung: { file: "/assets/certificates/beratung.pdf", filename: "Face-Theory-Zertifikat-Erste-Beratung.pdf" },
        behandlung: { file: "/assets/certificates/behandlung.pdf", filename: "Face-Theory-Zertifikat-Erste-Behandlung.pdf" },
    };
    const FONT_URL = "/fonts/montserrat-regular-stamp.ttf";
    const SCRIPTS = ["/js/vendor/pdf-lib.min.js", "/js/vendor/fontkit.umd.min.js"];

    // "Gültig für 12 Monate ab Ausstellungsdatum" is Montserrat Regular 10 pt, #CBC2AD, baseline 35.5 pt, x 52.8 pt.
    const VALIDITY_TEXT = "Gültig für 12 Monate ab Ausstellungsdatum";
    const TEXT_X = 52.8;
    const VALIDITY_BASELINE = 35.5;
    const RECEIPT_BASELINE = 21;
    const FONT_SIZE = 10;
    const MIN_FONT_SIZE = 7;
    const MAX_RECEIPT_WIDTH = 320; // stays clear of the gold wave in the bottom-right corner
    const RECEIPT_LABEL = "Beleg-Nr.: ";

    const isEnglish = document.documentElement.lang === "en";
    const TEXT = isEnglish
        ? { working: "Creating your certificate…", done: "Your certificate has been downloaded.", empty: "Please enter your receipt number.", error: "The certificate could not be created. Please try again or contact us." }
        : { working: "Ihr Zertifikat wird erstellt…", done: "Ihr Zertifikat wurde heruntergeladen.", empty: "Bitte geben Sie Ihre Belegnummer ein.", error: "Das Zertifikat konnte nicht erstellt werden. Bitte versuchen Sie es erneut oder kontaktieren Sie uns." };

    const form = document.getElementById("certificate-form");
    const receiptInput = document.getElementById("receipt");
    const status = document.getElementById("status");
    const result = document.getElementById("result");
    const openLink = document.getElementById("open-pdf");
    const submit = form.querySelector('button[type="submit"]');

    const preset = new URLSearchParams(location.search).get("c");
    // A certificate passed from its card replaces the picker; the picker stays for "already paid" visits.
    if (Object.hasOwn(CERTIFICATES, preset)) {
        const radio = form.querySelector(`input[name="cert"][value="${preset}"]`);
        radio.checked = true;
        const [name, price] = radio.parentElement.querySelectorAll("span");
        const chosen = document.getElementById("chosen");
        chosen.textContent = `${name.textContent} · ${price.textContent}`;
        chosen.hidden = false;
        document.getElementById("cert-picker").hidden = true;
    }

    const loadScript = (src) =>
        new Promise((resolve, reject) => {
            if (document.querySelector(`script[src="${src}"]`)) return resolve();
            const script = document.createElement("script");
            script.src = src;
            script.onload = resolve;
            script.onerror = reject;
            document.head.append(script);
        });

    let libraries;
    const loadLibraries = () => (libraries ??= Promise.all(SCRIPTS.map(loadScript)));
    (window.requestIdleCallback || setTimeout)(loadLibraries);

    // Keep characters the embedded Latin-1 subset can draw.
    const cleanReceipt = (value) =>
        value
            .replace(/[^\x20-\x7E -ÿ]/g, "")
            .replace(/\s+/g, " ")
            .trim()
            .slice(0, 80);

    const fitText = (font, text) => {
        let size = FONT_SIZE;
        while (size > MIN_FONT_SIZE && font.widthOfTextAtSize(text, size) > MAX_RECEIPT_WIDTH) size -= 0.25;
        while (text.length > RECEIPT_LABEL.length + 1 && font.widthOfTextAtSize(text, size) > MAX_RECEIPT_WIDTH) text = `${text.slice(0, -2)}…`;
        return { text, size };
    };

    const buildPdf = async (certificate, receipt) => {
        await loadLibraries();
        const { PDFDocument, rgb } = window.PDFLib;
        const [pdfBytes, fontBytes] = await Promise.all(
            [certificate.file, FONT_URL].map((url) =>
                fetch(url).then((response) => {
                    if (!response.ok) throw new Error(`${url}: ${response.status}`);
                    return response.arrayBuffer();
                }),
            ),
        );
        const pdf = await PDFDocument.load(pdfBytes);
        pdf.registerFontkit(window.fontkit);
        const font = await pdf.embedFont(fontBytes, { subset: true });
        const back = pdf.getPage(1);
        const color = rgb(203 / 255, 194 / 255, 173 / 255);
        const issued = new Date().toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit", year: "numeric" });

        back.drawText(`: ${issued}`, { x: TEXT_X + font.widthOfTextAtSize(VALIDITY_TEXT, FONT_SIZE), y: VALIDITY_BASELINE, size: FONT_SIZE, font, color });
        const line = fitText(font, `${RECEIPT_LABEL}${receipt}`);
        back.drawText(line.text, { x: TEXT_X, y: RECEIPT_BASELINE, size: line.size, font, color });

        pdf.setTitle(`Face Theory – Zertifikat (${receipt})`);
        pdf.setAuthor("Face Theory Boutique-Kosmetikstudio");
        return pdf.save();
    };

    const download = (bytes, filename) => {
        const url = URL.createObjectURL(new Blob([bytes], { type: "application/pdf" }));
        const link = document.createElement("a");
        link.href = url;
        link.download = filename;
        document.body.append(link);
        link.click();
        link.remove();
        return url;
    };

    const say = (message) => {
        status.textContent = message;
        status.hidden = false;
    };

    form.addEventListener("submit", async (event) => {
        event.preventDefault();
        const receipt = cleanReceipt(receiptInput.value);
        if (!receipt) {
            say(TEXT.empty);
            receiptInput.focus();
            return;
        }
        const certificate = CERTIFICATES[new FormData(form).get("cert")];
        submit.disabled = true;
        result.hidden = true;
        say(TEXT.working);
        try {
            const url = download(await buildPdf(certificate, receipt), certificate.filename);
            openLink.href = url;
            result.hidden = false;
            say(TEXT.done);
        } catch (error) {
            console.error(error);
            say(TEXT.error);
        } finally {
            submit.disabled = false;
        }
    });
})();
