// Phone and email appear only after a real press-and-hold in a real, visible browser.
// The values are never in the source as text: each is split into chunks stored in reverse order,
// and every char code is XOR-ed with a key that changes per position.
(() => {
    const HOLD_MS = 800;
    const DATA = {
        phone: { seed: 91, chunks: [[148, 152, 159, 132, 136], [73, 188, 172, 162, 174], [112, 86, 80, 80, 70]] },
        email: { seed: 173, chunks: [[124, 77, 71, 28, 90, 47, 42], [151, 141, 149, 159, 114, 72, 104, 123], [193, 221, 206, 160, 166, 166, 167, 191]] },
    };

    const decode = ({ seed, chunks }) =>
        chunks
            .toReversed()
            .flat()
            .map((code, index) => String.fromCharCode(code ^ ((seed + index * 7) & 0xff)))
            .join("");

    // Rejects automation flags, headless builds, windows without a screen and software-only GPUs.
    const isRealBrowser = () => {
        if (navigator.webdriver || /headless/i.test(navigator.userAgent)) return false;
        // outerWidth is skipped on purpose: some in-app browsers (Instagram) report 0 there.
        if (document.visibilityState !== "visible" || !screen.width || !screen.height || !window.innerWidth || !window.innerHeight) return false;
        try {
            const gl = document.createElement("canvas").getContext("webgl");
            if (!gl) return true;
            const info = gl.getExtension("WEBGL_debug_renderer_info");
            const renderer = gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER);
            return !/swiftshader|llvmpipe|softpipe|software/i.test(renderer);
        } catch {
            return true;
        }
    };

    const reveal = (kind) => {
        const value = decode(DATA[kind]);
        document.querySelectorAll(`[data-contact="${kind}"]`).forEach((button) => {
            const link = document.createElement("a");
            link.className = "contact-value";
            link.href = kind === "phone" ? `tel:${value.replaceAll(" ", "")}` : `mailto:${value}`;
            link.textContent = value;
            button.replaceWith(link);
        });
    };

    document.querySelectorAll("[data-contact]").forEach((button) => {
        let timer = null;
        const start = (event) => {
            if (!event.isTrusted || timer) return;
            button.classList.add("is-holding");
            timer = setTimeout(() => {
                timer = null;
                button.classList.remove("is-holding");
                if (isRealBrowser()) reveal(button.dataset.contact);
            }, HOLD_MS);
        };
        const stop = () => {
            clearTimeout(timer);
            timer = null;
            button.classList.remove("is-holding");
        };
        button.addEventListener("pointerdown", start);
        button.addEventListener("keydown", (event) => {
            if (event.key !== "Enter" && event.key !== " ") return;
            event.preventDefault();
            if (!event.repeat) start(event);
        });
        for (const type of ["pointerup", "pointerleave", "pointercancel", "keyup", "blur"]) button.addEventListener(type, stop);
        button.addEventListener("contextmenu", (event) => event.preventDefault());
    });
})();
