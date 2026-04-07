window.addEventListener("load", () => {
    const globalLoader = document.getElementById("globalLoader");
    const paymentFormCard = document.getElementById("paymentFormCard");
    const formFooterMobile = document.getElementById("formFooterMobile");

    if (formFooterMobile && (window.innerWidth < window.mobileBreakpoint)) {
        formFooterMobile.style.display = "block";
        formFooterMobile.style.marginTop = "auto";
    } else {
        formFooterMobile.style.display = "none";
    }

    globalLoader.style.display = "none";
    paymentFormCard.style.display = "block";
    mobileCorrector();
})

function handleResize() {
    const formFooterMobile = document.getElementById("formFooterMobile");
    const isMobile = /iPhone|iPad|iPod|Android|Mobile/i.test(navigator.userAgent);
    if (formFooterMobile) {
        if ((isMobile && window.innerWidth < window.mobileBreakpoint)) {
            formFooterMobile.style.display = "block";
            formFooterMobile.style.marginTop = "auto";
        } else if (!isMobile && window.innerWidth < window.mobileBreakpoint) {
            formFooterMobile.style.display = "block";
            formFooterMobile.style.marginTop = "auto";
        } else {
            formFooterMobile.style.display = "none";
        }
    } else {
        formFooterMobile.style.display = "none";
    }
}

function mobileCorrector() {
    const isMobile = /iPhone|iPad|iPod|Android|Mobile/i.test(navigator.userAgent);
    const formFooterMobile = document.getElementById("formFooterMobile");
    const app = document.getElementById("app");
    const main = document.querySelector("main");
    const formWrapper = document.getElementById("formWrapper");
    if (isMobile && window.innerWidth < window.mobileBreakpoint) {
        formFooterMobile.style.display = "block";
        formWrapper.style.marginBottom = "32px";
        app.style.minHeight = "0";
        app.style.height = "100%";
        main.style.minHeight = "0";
        main.style.height = "100%";
    }
}

window.addEventListener("resize", handleResize);

document.addEventListener("DOMContentLoaded", () => {
    var isDark = document.body.classList.contains('theme-dark');

    const body = document.querySelector("body");
    document.body.style.setProperty('--circle-color', 'rgba(38, 173, 80, .2)');
    body.classList.add('route-card');

    var timerWrapperDesktop = document.querySelector(".form-footer_content-right-side");
    var timerWrapperMobile = document.querySelector(".form-footer_content-timer-wrapper_mobile");
    moveTimer();


    function setIcons() {
        const pciIcons = document.querySelectorAll('.pci-icon');
        const isDark = document.body.classList.contains('theme-dark');
        const logo = document.getElementById("logo");
        if(pciIcons.length > 0){
            pciIcons.forEach((icon) => {
                icon.src = isDark
                    ? '/nova/img/icons/webp/lock-dark.webp'
                    : '/nova/img/icons/webp/lock.webp';
            });
        }
        if(logo){
            logo.src = isDark
                ? '/nova/img/icons/logo-dark.svg'
                : '/nova/img/icons/logo.svg';
        }
    }

    setIcons();
    const observer = new MutationObserver(() => {
        setIcons();
    });

    observer.observe(document.body, {attributes: true, attributeFilter: ['class']});

    function moveTimer() {
        const width = window.innerWidth;
        const timer = document.getElementById("timer");
        if (timer) {
            if (width < window.mobileBreakpoint) {
                const spans = timerWrapperMobile.querySelectorAll(".form-footer_content-timer-text");
                if (timer.parentNode !== timerWrapperMobile) {
                    timerWrapperMobile.insertBefore(timer, spans[1]);
                    timer.classList.remove("form-footer_content-timer");
                    timer.classList.add("form-footer_content-timer_mobile");

                }

            } else {
                if (timer.parentNode !== timerWrapperDesktop) {
                    timerWrapperDesktop.appendChild(timer);
                    timer.classList.remove("form-footer_content-timer_mobile");
                    timer.classList.add("form-footer_content-timer");
                }
            }
        }
    }

    window.addEventListener("resize", moveTimer);
});