// Google Analytics loads only after explicit consent (TTDSG §25 / DSGVO). Choice is kept in localStorage.
(() => {
    const GA_ID = "G-8GK2FEEHTP";
    const KEY = "ft-consent";
    const isEnglish = document.documentElement.lang === "en";
    const TEXT = isEnglish
        ? { message: "We use Google Analytics.", privacy: "Privacy", more: "More", accept: "OK", decline: "Reject", privacyUrl: "/privacy#analytics" }
        : { message: "Wir nutzen Google Analytics.", privacy: "Datenschutz", more: "Mehr", accept: "OK", decline: "Ablehnen", privacyUrl: "/privacy#analytics" };

    const read = () => {
        try {
            return localStorage.getItem(KEY);
        } catch {
            return null;
        }
    };

    const write = (value) => {
        try {
            localStorage.setItem(KEY, value);
        } catch {}
    };

    const loadAnalytics = () => {
        if (window.gtag) return;
        window.dataLayer = window.dataLayer || [];
        window.gtag = function () {
            window.dataLayer.push(arguments);
        };
        window.gtag("js", new Date());
        window.gtag("config", GA_ID);
        const script = document.createElement("script");
        script.async = true;
        script.src = `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`;
        document.head.append(script);
    };

    const clearAnalyticsCookies = () => {
        const domain = location.hostname.replace(/^www\./, "");
        document.cookie.split(";").forEach((cookie) => {
            const name = cookie.split("=")[0].trim();
            if (!name.startsWith("_ga")) return;
            for (const scope of ["", `; domain=${domain}`, `; domain=.${domain}`]) {
                document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/${scope}`;
            }
        });
    };

    const showBanner = () => {
        if (document.querySelector(".consent")) return;
        const banner = document.createElement("div");
        banner.className = "consent";
        banner.setAttribute("role", "region");
        banner.setAttribute("aria-label", TEXT.privacy);
        banner.innerHTML = `<p>${TEXT.message} <a href="${TEXT.privacyUrl}">${TEXT.more}</a></p>
            <div class="consent-actions"><button type="button" data-choice="denied">${TEXT.decline}</button><button type="button" data-choice="granted">${TEXT.accept}</button></div>`;
        banner.addEventListener("click", (event) => {
            const choice = event.target.closest("button")?.dataset.choice;
            if (!choice) return;
            const previous = read();
            write(choice);
            banner.remove();
            if (choice === "granted") loadAnalytics();
            else if (previous === "granted") {
                clearAnalyticsCookies();
                location.reload();
            }
        });
        document.body.append(banner);
    };

    document.addEventListener("click", (event) => {
        if (event.target.closest("[data-consent-open]")) showBanner();
    });

    const choice = read();
    if (choice === "granted") loadAnalytics();
    else if (choice !== "denied") {
        if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", showBanner);
        else showBanner();
    }
})();
