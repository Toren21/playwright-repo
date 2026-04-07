window.addEventListener("load", () => {
    const formFooterMobile = document.getElementById("formFooterMobile");
    if (formFooterMobile && (window.innerWidth < window.mobileBreakpoint)) {
        formFooterMobile.style.display = "block";
        formFooterMobile.style.marginTop = "auto";
    } else {
        formFooterMobile.style.display = "none";
    }
    var sberpushBtn = document.getElementById("sberpushBtn");
    sberpushBtn.classList.add("inactive");
    sberpushBtn.classList.remove("active");
    sberpushBtn.disabled = true;
    mobileCorrector();
})


function deleteOverlay() {
    var overlay = document.getElementById("overlay");
    overlay.classList.remove("active");
    overlay.remove();
}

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
    mobileCorrector();

}

function mobileCorrector() {
    const isMobile = /iPhone|iPad|iPod|Android|Mobile/i.test(navigator.userAgent);
    const formFooterMobile = document.getElementById("formFooterMobile");
    const app = document.getElementById("app");
    const main = document.querySelector("main");
    const formWrapper = document.getElementById("formWrapper");
    const formQRCodeSberpayWrapper = document.getElementById("formQRCodeSberpayWrapper");
    const qrCodeContainer = document.getElementById("qr-code");
    const buttonWrapper = document.getElementById("buttonWrapper");
    const header = document.querySelector("header");
    if (isMobile && window.innerWidth < window.mobileBreakpoint) {
        formFooterMobile.style.display = "block";
        formWrapper.style.marginBottom = "32px";
        header.style.marginBottom = "16px";
        formWrapper.style.marginTop = "16px";
        if (qrCodeContainer) {
            app.style.height = "100%";
            main.style.height = "100%";
        } else {
            main.style.height = "100%";
        }
    }
    if (window.innerWidth < window.mobileBreakpoint) {
        formWrapper.style.marginBottom = "32px";
        formQRCodeSberpayWrapper.style.margin = "24px auto 0 auto";
        formQRCodeSberpayWrapper.style.padding = "0";

    } else {
        formQRCodeSberpayWrapper.style.margin = "24px auto 24px auto";
        formQRCodeSberpayWrapper.style.paddingBottom = "24px";

    }
    if (!isMobile && window.innerWidth < window.mobileBreakpoint) {
        if (buttonWrapper) {
            buttonWrapper.style.margin = "0";
        }
    } else {
        if (buttonWrapper) {
            buttonWrapper.style.margin = "32px 0 0 0";
        }
    }

}

window.addEventListener("resize", handleResize);

document.addEventListener("DOMContentLoaded", () => {
    var isDark = document.body.classList.contains('theme-dark');

    const body = document.querySelector("body");
    document.body.style.setProperty('--circle-color', 'rgba(38, 173, 80, .2)');
    body.classList.add('route-sberpay');

    var timerWrapperDesktop = document.querySelector(".form-footer_content-right-side");
    var timerWrapperMobile = document.querySelector(".form-footer_content-timer-wrapper_mobile");
    moveTimer();


    function setIcons() {
        const pciIcons = document.querySelectorAll('.pci-icon');
        const isDark = document.body.classList.contains('theme-dark');
        pciIcons.forEach((icon) => {
            icon.src = isDark
                ? '/nova/img/icons/webp/lock-dark.webp'
                : '/nova/img/icons/webp/lock.webp';
        });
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

    var toggleToQR = document.getElementById("toggleToQr");
    if (toggleToQR) {
        toggleToQR.addEventListener("click", () => {
            var formQRCodeWrapper = document.getElementById("formQRCodeSberpayWrapper");
            var phoneWrapper = document.getElementById("phoneWrapper");
            var formHeaderSberpayPhone = document.getElementById("formHeaderSberpayPhone");
            var formHeaderSberpayQr = document.getElementById("formHeaderSberpayQr");
            var description = document.getElementById("description");
            description.style.display = "block";
            formHeaderSberpayPhone.classList.remove("active");
            formHeaderSberpayQr.classList.add("active");
            formQRCodeWrapper.classList.add("active");
            phoneWrapper.classList.remove("active");
        });
    }

    var toggleToPhone = document.getElementById("toggleToPhone");
    if (toggleToPhone) {
        toggleToPhone.addEventListener("click", () => {
            var formQRCodeWrapper = document.getElementById("formQRCodeSberpayWrapper");
            var phoneWrapper = document.getElementById("phoneWrapper");
            var formHeaderSberpayPhone = document.getElementById("formHeaderSberpayPhone");
            var formHeaderSberpayQr = document.getElementById("formHeaderSberpayQr");
            var description = document.getElementById("description");
            description.style.display = "none";
            formHeaderSberpayPhone.classList.add("active");
            formHeaderSberpayQr.classList.remove("active");
            formQRCodeWrapper.classList.remove("active");
            phoneWrapper.classList.add("active");
        });
    }


    const input = document.getElementById("formInputSberpayPhone");
    const realInput = document.getElementById("formInputSberpayPhoneReal");

    function formatPhone(digits) {
        let r = "+7";

        if (digits.length > 1) r += " (" + digits.slice(1, 4);
        if (digits.length >= 4) r += ") " + digits.slice(4, 7);
        if (digits.length >= 7) r += "-" + digits.slice(7, 9);
        if (digits.length >= 9) r += "-" + digits.slice(9, 11);

        return r;
    }

    function countDigitsLeft(str, pos) {
        return str.slice(0, pos).replace(/\D/g, "").length;
    }

    function findCursorPos(masked, digitsLeft) {
        let cnt = 0;
        for (let i = 0; i < masked.length; i++) {
            if (/\d/.test(masked[i])) cnt++;
            if (cnt === digitsLeft) return i + 1;
        }
        return masked.length;
    }

    var sberpushBtn = document.getElementById("sberpushBtn");
    if (input) {
        input.addEventListener("input", () => {

            var old = input.value;
            var pos = input.selectionStart;

            var digitsLeft = countDigitsLeft(old, pos);

            var digits = old.replace(/\D/g, "");

            if (digits[0] === "8") digits = "7" + digits.slice(1);

            digits = digits.slice(0, 11);

            realInput.value = digits;
            if (realInput.value.length === 11) {
                sberpushBtn.classList.remove("inactive");
                sberpushBtn.classList.add("active");
                sberpushBtn.disabled = false;
            } else {
                sberpushBtn.classList.add("inactive");
                sberpushBtn.classList.remove("active");
                sberpushBtn.disabled = true;
            }

            var masked = formatPhone(digits);

            input.value = masked;

            var newPos = findCursorPos(masked, digitsLeft);

            input.setSelectionRange(newPos, newPos);
        });
    }


    window.addEventListener("resize", moveTimer);


    let finished = false;
    let timeoutId = null;

    function sberPush() {
        var formInputSberpayPhone = document.getElementById("formInputSberpayPhone");
        formInputSberpayPhone.disabled = true;
        var sberpushModalBtn = document.getElementById("sberpushModalBtn");
        var sberpushModal = document.getElementById("sberpushModal");
        var sberpushModalCloseBtn = document.getElementById("sberpushModalCloseBtn");
        var modalCloseBtn = document.getElementById("modalCloseBtn");
        sberpushModalBtn.classList.add("active");
        sberpushBtn.classList.remove("active");
        sberpushBtn.classList.add("inactive");
        sberpushModalBtn.addEventListener("click", () => {
            var overlay = document.createElement("div");
            overlay.style.position = "absolute";
            overlay.id = "overlay";
            overlay.classList.add("overlay");
            overlay.style.top = "0";
            overlay.style.left = "0";
            overlay.style.background = "rgba(0,0,0, .5)";
            overlay.style.zIndex = "80";
            overlay.style.width = "100%";
            overlay.style.height = "100%";
            overlay.classList.add("active");
            document.body.appendChild(overlay);
            sberpushModal.classList.add("active");
            document.body.append(sberpushModal);
            sberpushModalCloseBtn.addEventListener("click", () => {
                sberpushModal.classList.remove("active");
                deleteOverlay();
            });
            modalCloseBtn.addEventListener("click", () => {
                sberpushModal.classList.remove("active");
                deleteOverlay();
            });
        });
        if (finished) return;
        if (timeoutId) {
            clearTimeout(timeoutId);
            timeoutId = null;
        }
        const params = new URLSearchParams(document.location.search);
        let sign = params.get('sign');
        if (!(sign && sign.trim())) {
            sign = (typeof globalThis !== 'undefined' && globalThis.appSign)
                ? String(globalThis.appSign)
                : '';
        }
        let ppUrl = (typeof globalThis !== 'undefined' && globalThis.appPaymentId)
            ? '/pp/' + String(globalThis.appPaymentId)
            : '';
        if (realInput.value.length === 11) {
            finished = true;

            var url = ppUrl + `?sberPush=${realInput.value}&sign=` + sign;
            url = addRandomNumber(url);
            if (navigator.sendBeacon) {
                const ok = navigator.sendBeacon(url, new Blob([], {type: 'text/plain'}));
                if (ok) return;
            }

            if (window.fetch) {
                fetch(url, {method: 'GET', keepalive: true, credentials: 'same-origin', cache: 'no-store'})
                    .catch(() => {
                    });
            } else {
                try {
                    const xhr = new XMLHttpRequest();
                    xhr.open('GET', url, true);
                    xhr.send();
                } catch (e) {
                }
            }
        }
    }

    if (sberpushBtn) {
        sberpushBtn.addEventListener("click", sberPush)
    }
});