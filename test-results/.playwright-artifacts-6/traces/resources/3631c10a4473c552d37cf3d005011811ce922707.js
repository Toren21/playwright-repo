document.addEventListener("DOMContentLoaded", () => {
    let formConfigJson = getFormJsonConfig();
    const timer = document.getElementById("timer");
    if (!timer || !formConfigJson) return;
    var timeLeft = Math.floor(formConfigJson.created_at + formConfigJson.valid_for_seconds - Date.now() / 1000);


    function updateTimer() {
        const t = Math.max(0, Math.floor(timeLeft));
        let display;

        if (t > 3600) { // строго больше часа
            const hours = Math.floor(t / 3600);
            const minutes = Math.floor((t % 3600) / 60);
            const seconds = t % 60;
            display =
                `${hours.toString().padStart(2, '0')}:` +
                `${minutes.toString().padStart(2, '0')}:` +
                `${seconds.toString().padStart(2, '0')}`;
        } else {
            const minutes = Math.floor(t / 60);
            const seconds = t % 60;
            display =
                `${minutes.toString().padStart(2, '0')}:` +
                `${seconds.toString().padStart(2, '0')}`;
        }

        timer.textContent = display;

        if (timeLeft > 0) {
            timeLeft--;
        } else {
            clearInterval(timerInterval);
            timer.textContent = "00:00";
            //disableForm();
        }
    }

    updateTimer();
    var timerInterval = setInterval(updateTimer, 1000);

    function disableForm() {
        const form = document.getElementById("formWrapper");
        const tooltip = document.querySelector(".tooltip-card-wrapper");
        const tooltipDate = document.querySelector(".tooltip-date-wrapper");
        const tooltipCardCode = document.querySelector(".tooltip-card-code-wrapper");
        if (tooltip) {
            tooltip.style.display = "none";
        }
        if (tooltipDate) {
            tooltipDate.classList.remove("active")
        }
        if (tooltipCardCode) {
            tooltipCardCode.classList.remove("active")
        }
        if (form) {
            const elements = form.querySelectorAll("input, select, textarea, button");
            const links = form.querySelectorAll("a");
            links.forEach(link => link.style.pointerEvents = "none");
            elements.forEach(el => el.disabled = true);
        }
        var currentNotification = document.querySelector(".timer-expires");
        if (!currentNotification) {
            var backLink = document.getElementById("backLinkHeader");
            const wrapper = document.createElement("div");
            wrapper.className = "timer-expires";
            const title = document.createElement("h2");
            title.className = "timer-expires-title";
            title.textContent = "Время на оплату истекло";
            wrapper.appendChild(title);
            wrapper.appendChild(backLink);

            // document.body.appendChild(wrapper);
            var overlay = document.createElement("div");
            overlay.id = "overlay";
            overlay.style.position = "fixed";
            overlay.classList.add("overlay");
            overlay.style.top = "0";
            overlay.style.left = "0";
            overlay.style.bottom = "0";
            overlay.style.background = "rgba(0,0,0, .5)";
            overlay.style.width = "100%";
            overlay.style.height = "100%";
            overlay.classList.add("active");
            overlay.appendChild(wrapper);
            document.body.appendChild(overlay);
        }
    }
});
