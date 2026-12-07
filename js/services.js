// Filters the services list as the visitor types; the search field stays hidden without JavaScript.
// Matching is fuzzy: every typed word must appear in the item, or be within a small typo distance of a word in it.
(() => {
    const root = document.querySelector("[data-services]");
    if (!root) return;
    const search = root.querySelector(".services-search");
    const groups = [...root.querySelectorAll(".services-group")];
    const empty = root.querySelector(".services-empty");

    const normalize = (text) => text.toLocaleLowerCase().normalize("NFD").replace(/\p{Diacritic}/gu, "").replace(/ß/g, "ss");

    const distance = (a, b) => {
        let previous = Array.from({ length: b.length + 1 }, (_, i) => i);
        for (let i = 1; i <= a.length; i++) {
            const current = [i];
            for (let j = 1; j <= b.length; j++) {
                current[j] = Math.min(previous[j] + 1, current[j - 1] + 1, previous[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
            }
            previous = current;
        }
        return previous[b.length];
    };

    // Short words must match exactly; longer ones allow one typo, or two from 7 letters on.
    const tokenMatches = (token, text, words) => {
        if (text.includes(token)) return true;
        if (token.length < 4) return false;
        const allowed = token.length >= 7 ? 2 : 1;
        return words.some((word) => distance(token, word.slice(0, token.length)) <= allowed || distance(token, word) <= allowed);
    };

    const entries = groups.map((group) => ({
        group,
        title: normalize(group.querySelector("h4").textContent),
        items: [...group.querySelectorAll("li")].map((item) => {
            const text = normalize(item.textContent);
            return { item, text, words: text.split(/[^a-z0-9]+/).filter(Boolean) };
        }),
    }));

    search.hidden = false;
    search.addEventListener("input", () => {
        const tokens = normalize(search.value).split(/\s+/).filter(Boolean);
        let found = 0;
        for (const { group, title, items } of entries) {
            const groupMatches = tokens.length > 0 && tokens.every((token) => title.includes(token));
            let visible = 0;
            for (const { item, text, words } of items) {
                const show = groupMatches || tokens.every((token) => tokenMatches(token, text, words));
                item.hidden = !show;
                if (show) visible++;
            }
            group.hidden = visible === 0;
            found += visible;
        }
        empty.hidden = found > 0;
    });
})();
