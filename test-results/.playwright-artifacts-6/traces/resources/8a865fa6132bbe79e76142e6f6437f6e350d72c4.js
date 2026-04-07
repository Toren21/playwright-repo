window.getFormJsonConfig = function () {
    if (typeof appConfig !== 'undefined') {
        return appConfig.formJsonConfig;
    }
    try {
        if (typeof formJsonConfig === "string" && formJsonConfig.trim().length > 0) {
            const parsed = JSON.parse(formJsonConfig);
            if (parsed && typeof parsed === "object") {
                globalThis.appConfig = { formJsonConfig: parsed };
                return parsed;
            }
        }
    } catch (e) {
        console.warn("JSON parse error:", e);
    }
    return false;
}
window.mobileBreakpoint = 769;
window.tabletBreakpoint = 1025;
window.tooltipBreakpoint = 515;


document.addEventListener("DOMContentLoaded", () => {

    var toggleBtn = document.querySelector(".toggle-theme");

    function toggleTheme() {
        if (document.body.classList.contains('theme-dark')) {
            document.body.classList.replace('theme-dark', 'theme-light');
            localStorage.setItem("theme", "theme-light");
        } else {
            document.body.classList.replace('theme-light', 'theme-dark');
            localStorage.setItem("theme", "theme-dark");
        }
    }

    if (toggleBtn) {
        toggleBtn.addEventListener("click", toggleTheme);
    }


    function setFavicon() {
        const link = document.querySelector("link[rel~='icon']");
        if (!link) return;
        const isDark = document.body.classList.contains("theme-dark");
        if (isDark) {
            link.href = "/nova/img/icons/logo-dark.svg";
        } else {
            link.href = "/nova/img/icons/logo.svg";
        }
    }

    setFavicon();
    const observer = new MutationObserver(() => {
        setFavicon();
    });
    observer.observe(document.body, {attributes: true, attributeFilter: ['class']});

    if (!document.body.classList.contains('theme-dark') && !document.body.classList.contains('theme-light')) {
        var savedTheme = localStorage.getItem("theme");
        if (savedTheme) {
            document.body.classList.add(savedTheme);
        } else {
            const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
            document.body.classList.add(prefersDark ? 'theme-dark' : 'theme-light');
        }
    }


});