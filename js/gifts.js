// After the payment link opens in a new tab, swap "pay" for "get certificate" + "try again".
// The swap lives only until a reload; "Bereits bezahlt?" covers a lost tab.
(() => {
    const showPaid = (actions) => {
        actions.querySelector('[data-state="pay"]').hidden = true;
        actions.querySelector('[data-state="paid"]').hidden = false;
    };

    document.querySelectorAll("[data-cert]").forEach((actions) => {
        actions.querySelector("[data-pay]").addEventListener("click", () => {
            // Let the new tab open first, then swap the buttons.
            setTimeout(() => showPaid(actions), 300);
        });
    });
})();
