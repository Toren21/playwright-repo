document.addEventListener("DOMContentLoaded", () => {

    const cardIcons = {
        visa: {
            png: ["/nova/img/icons/cards/png/visa-4x.png"],
            webp: ["/nova/img/icons/cards/webp/visa-4x.webp"]
        },
        mir: {
            png: ["/nova/img/icons/cards/png/mir-4x.png"],
            webp: ["/nova/img/icons/cards/webp/mir-4x.webp"]
        },
        mastercard: {
            png: ["/nova/img/icons/cards/png/mastercard-hq.png"],
            webp: ["/nova/img/icons/cards/webp/mastercard-hq.webp"]
        },
    }

    const cardInput = document.getElementById('formInputCard');
    const cardLabel = document.querySelector('.form-input-card_label');
    const cardIcon = document.getElementById('card-icon');
    const cardSource = cardIcon.previousElementSibling;
    const tooltip = document.querySelector(".tooltip-card-wrapper");
    const tooltipContentCard = tooltip.querySelector(".tooltip-content");
    const cardCodeIcon = document.querySelector('.card-code-tooltip-icon');
    var isDark = document.body.classList.contains('theme-dark');
    const tooltipDate = document.querySelector(".tooltip-date-wrapper");
    const tooltipCardCode = document.querySelector(".tooltip-card-code-wrapper");
    const tooltipContentDate = tooltipDate.querySelector(".tooltip-content");
    const tooltipContentCardCode = tooltipCardCode.querySelector(".tooltip-content");
    const monthInput = document.getElementById('formInputMonth');
    const yearInput = document.getElementById('formInputYear');
    const cardCodeInput = document.getElementById('formInputCardCode');
    const dateLabel = document.getElementById('formDateLabel');
    const cardCodeLabel = document.getElementById('formCardCodeLabel');
    const tooltipWrapper = document.querySelector(".tooltip-card-code-info-wrapper");
    const isTouchDevice = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    const cardCodeButton = document.querySelector(".card-code-button");
    const tooltipContent = cardCodeButton.querySelector(".tooltip-content");
    const formButton = document.getElementById("formButton");
    var canClickEnter = false;
    var cardCodeWrapper = document.getElementById("cardCodeWrapper");
    var dateWrapper = document.getElementById("dateWrapper");
    var cardWrapper = document.getElementById("cardWrapper");
    var additionalFieldAlert = [];
    var isFirstCardInput = true;

    cardCodeIcon.src = isDark
        ? '/nova/img/icons/webp/cvv-dark.webp'
        : '/nova/img/icons/webp/cvv-dark.webp';

    if (isTouchDevice) {
        cardCodeButton.addEventListener('click', () => {
            cardCodeButton.style.outline = "none";
            cardCodeButton.style.border = "none";

            const isVisible = tooltipWrapper.style.display === 'block';
            tooltipWrapper.style.display = isVisible ? 'none' : 'block';
        });
        document.addEventListener('click', (e) => {
            if (!cardCodeButton.contains(e.target)) {
                tooltipWrapper.style.display = 'none';
            }
        });
    }

    var isCardValid = false;
    var isMonthValid = false;
    var isYearValid = false;
    var isCardCodeValid = false;
    var isDateValid = false;
    var additionalFieldsValid = [];
    var additionalFields = null;
    var formConfigFields = null;
    formButton.disabled = true;

    let formConfig = getFormJsonConfig();
    additionalFields = formConfig.fields.additionalFields;
    formConfigFields = formConfig.fields;
    updateFormButtonState();
    if (Array.isArray(additionalFields)) {
        additionalFieldsValid = additionalFields.map((field) => {
            return !field.required;
        });
    }

    document.addEventListener("keypress", (e) => {
        if (!formButton.disabled && canClickEnter) {
            if (e.key === "Enter" || e.code === "Enter") {
                if (!formButton.disabled) {
                    formButton.click();
                    e.preventDefault();
                }
            }
        }
    })

    additionalFields.forEach((field, index) => {
        const input = document.getElementById(field.id);
        if (!input) return;
        input.addEventListener("input", (e) => {
            if (input.value.length === 0) {
                additionalFieldAlert[field.id].style.display = 'none';
                document.getElementById(field.id).classList.remove("wrong");
                document.querySelector(`label[for="${field.id}"]`).classList.remove('wrong');
            }
            if (input.name === 'card_holder') {
                input.value = input.value.toUpperCase();
                input.value = input.value.replace(/[А-Яа-яЁё]/g, '');
            }
            if (field.required) {
                additionalFieldsValid[index] = input.value.trim().length > 0;
            }
            if (field.regexp && (input.value.trim().length > 0)) {
                let re;
                try {
                    re = new RegExp(field.regexp, 'i');
                    additionalFieldsValid[index] = re.test(input.value);
                    toggleAlert(additionalFieldsValid[index], field);
                } catch (e) {
                }
            }
            updateFormButtonState();
        });
    });


    function toggleAlert(state, field) {
        if (!additionalFieldAlert[field.id]) {
            additionalFieldAlert[field.id] = document.getElementById('alert-for-' + field.id)
                ?? createAdditionalFieldsAlert(field.id);
            additionalFieldAlert.push(field.id);
        }
        if (!state) {
            if(window.innerWidth > window.tooltipBreakpoint){
                additionalFieldAlert[field.id].style.display = 'block';
            }
            document.getElementById(field.id).classList.add("wrong");
            document.querySelector(`label[for="${field.id}"]`).classList.add('wrong');
            additionalFieldResize();
            setTimeout(additionalFieldResize, 300);
        } else {
            additionalFieldAlert[field.id].style.display = 'none';
            document.getElementById(field.id).classList.remove("wrong");
            document.querySelector(`label[for="${field.id}"]`).classList.remove('wrong');
        }
    }

    function additionalFieldResize() {
        additionalFieldAlert.forEach((id) => {
            const rect = document.getElementById(id).getBoundingClientRect();
            let scrollTop = document.documentElement.scrollTop;
            const width = window.innerWidth;
            let elem = document.getElementById('alert-for-' + id).firstChild.firstChild;
            if (width < window.tabletBreakpoint) {
                additionalFieldAlert[id].style.top = rect.top + scrollTop - 90 + 'px';
                additionalFieldAlert[id].style.left = rect.left - 250 + 'px';
                elem.classList.remove("arrow-center");
                elem.classList.add("arrow-left");
            } else {
                additionalFieldAlert[id].style.top = rect.top - scrollTop - 5 + 'px';
                additionalFieldAlert[id].style.left = rect.left + rect.width / 2 + 'px';
                elem.classList.remove("arrow-left");
                elem.classList.remove("arrow-right");
                elem.classList.add("arrow-center");
            }
        })
    }

    function createAdditionalFieldsAlert(id) {
        const divRow = document.createElement('div');
        divRow.id = 'alert-for-' + id;
        divRow.style.position = 'absolute';
        divRow.style.zIndex = '9999';
        let formConfigJson = getFormJsonConfig();
        divRow.innerHTML = '<div class="tooltip-wrapper tooltip-card-code-wrapper">' +
            '<div class="tooltip-content arrow-center">\n' +
            '<h3 class="tooltip-title">' + formConfigJson.tooltip_title + '</h3>\n' +
            '<p class="tooltip-text">' + formConfigJson.tooltip_text + '</p>\n' +
            '</div></div>';
        if(window.innerWidth > window.tooltipBreakpoint){
            divRow.firstElementChild.classList.add("active");
        }
        document.body.appendChild(divRow);
        return divRow;
    }

    function updateFormButtonState() {

        if (!formButton) return;
        var canActivate = true;

        if (!isCardValid) canActivate = false;

        if ('cardCode' in formConfigFields) {
            cardCodeInput.placeholder = formConfigFields.cardCode?.name;
            if (formConfigFields.cardCode?.required && !isCardCodeValid) {
                canActivate = false;
            }
        } else {
            cardCodeWrapper.style.display = "none";
            cardCodeWrapper.remove();
            document.querySelectorAll(".form-input-date").forEach((input) => {
                input.style.maxWidth = "100%";
            });
        }

        if ('expiryDate' in formConfigFields) {
            if (formConfigFields.expiryDate?.required && !formConfigFields.expiryDate?.allowExpiredCards) {
                if (!isYearValid) canActivate = false;
                if (!isMonthValid) canActivate = false;
                if (!isDateValid) canActivate = false;
            }
            if (formConfigFields.expiryDate?.required && formConfigFields.expiryDate?.allowExpiredCards) {
                if (!isYearValid) canActivate = false;
                if (!isMonthValid) canActivate = false;
            }
            if (formConfigFields.expiryDate?.required && !formConfigFields.expiryDate?.allowExpiredCards && !isMonthValid && !isYearValid) {
                canActivate = false;
            }
        } else {
            dateWrapper.style.display = "none";
        }

        additionalFieldsValid.forEach((isValid) => {
            if (!isValid) canActivate = false;
        });


        if (!('cardCode' in formConfigFields) && !('expiryDate' in formConfigFields)) {
            cardWrapper.style.margin = '32px 0 0 0'
        }

        if (canActivate) {
            formButton.classList.remove("inactive");
            formButton.classList.add("active");
            formButton.disabled = false;
            canClickEnter = true;
        } else {
            formButton.classList.remove("active");
            formButton.classList.add("inactive");
            formButton.disabled = true;
            canClickEnter = false;
        }
    }


    function updateTooltipPosition() {
        if (tooltip) {
            const width = window.innerWidth;
            if (width < window.mobileBreakpoint) {
                tooltip.style.top = "-120%";
                tooltip.style.left = "0";
                tooltipContentCard.classList.remove("arrow-center");
                tooltipContentCard.classList.add("arrow-left");
            } else if (width < window.tabletBreakpoint) {
                tooltip.style.top = "-120%";
                tooltip.style.left = "0";
                tooltipContentCard.classList.remove("arrow-center");
                tooltipContentCard.classList.add("arrow-left");
            } else {
                tooltip.style.top = "50%";
                tooltip.style.left = "460px";
                tooltipContentCard.classList.remove("arrow-left");
                tooltipContentCard.classList.add("arrow-center");
            }
        }
    }


    function updateTooltipDatePosition() {
        if (tooltipDate) {
            const width = window.innerWidth;
            if (width < 515) {
                if (cardCodeWrapper) {
                    tooltipDate.style.top = "-43%";
                } else {
                    tooltipDate.style.top = "-43%";
                }
                tooltipDate.style.left = "0";
                tooltipContentDate.classList.remove("arrow-center");
                tooltipContentDate.classList.add("arrow-left");
            } else if (width < window.tabletBreakpoint) {
                tooltipDate.style.top = "-92%";
                tooltipDate.style.left = "0";
                tooltipContentDate.classList.remove("arrow-center");
                tooltipContentDate.classList.add("arrow-left");
            } else {
                tooltipDate.style.top = "25%";
                tooltipDate.style.left = "458px";
                tooltipContentDate.classList.remove("arrow-left");
                tooltipContentDate.classList.remove("arrow-right");
                tooltipContentDate.classList.add("arrow-center");
            }
        }
    }

    function updateTooltipCardCodePosition() {
        if (tooltipCardCode) {
            const width = window.innerWidth;
            if (width < window.mobileBreakpoint) {
                tooltipCardCode.style.top = "-90px";
                tooltipCardCode.style.left = "0";
                tooltipContentCardCode.classList.remove("arrow-center");
                tooltipContentCardCode.classList.add("arrow-left");
            } else if (width < window.tabletBreakpoint) {
                tooltipCardCode.style.top = "-90px";
                tooltipCardCode.style.left = "0";
                tooltipContentCardCode.classList.remove("arrow-center");
                tooltipContentCardCode.classList.add("arrow-left");
            } else {
                tooltipCardCode.style.top = "-5px";
                tooltipCardCode.style.left = "235px";
                tooltipContentCardCode.classList.remove("arrow-left");
                tooltipContentCardCode.classList.remove("arrow-right");
                tooltipContentCardCode.classList.add("arrow-center");
            }
        }
    }

    function handleResize() {
        if (tooltipContent) {
            if (window.innerWidth < window.tabletBreakpoint) {
                tooltipContent.classList.remove("arrow-left");
                tooltipContent.classList.add("arrow-right");
            } else {
                tooltipContent.classList.add("arrow-left");
                tooltipContent.classList.remove("arrow-right");
            }
        }
    }

    function limitInput(value, maxLength) {
        return (value || '').replace(/\D/g, '').slice(0, maxLength);
    }

    function validateCardCode() {
        if (cardCodeInput) {
            const container = cardCodeInput.parentElement;
            const tooltip = container.querySelector('.tooltip-wrapper');
            const digits = (cardCodeInput.value || '').replace(/\D/g, '');
            const length = digits.length;

            if (length === 0) {
                cardCodeInput.classList.remove('wrong');
                if (cardCodeLabel) cardCodeLabel.classList.remove('wrong');
                if (tooltip) tooltip.classList.remove('active');
                isCardCodeValid = false;
            } else if (length === formConfigFields.cardCode?.format) {
                cardCodeInput.classList.remove('wrong');
                if (cardCodeLabel) cardCodeLabel.classList.remove('wrong');
                if (tooltip) tooltip.classList.remove('active');
                isCardCodeValid = true;
                if (additionalFields) document.getElementById(additionalFields[0]?.id)?.focus();
            } else {
                cardCodeInput.classList.add('wrong');
                if (cardCodeLabel) cardCodeLabel.classList.add('wrong');
                var tooltipDate = document.querySelector(".tooltip-date-wrapper");
                if (tooltip && !tooltipDate.classList.contains("active")) {
                    if(window.innerWidth > window.tooltipBreakpoint){
                        tooltip.classList.add('active');
                    }
                }
                isCardCodeValid = false;
            }

            updateFormButtonState();
        }
    }


    function validateMonth() {
        if (monthInput) {
            const monthStr = monthInput.value.trim();
            const month = parseInt(monthStr, 10);
            if (monthStr.length === 1 || monthStr.length === 2) {
                if (isNaN(month) || month < 1 || month > 12) {
                    monthInput.classList.add('wrong');
                    if (dateLabel) dateLabel.classList.add('wrong');
                    if (tooltipDate) {
                        if(window.innerWidth > window.tooltipBreakpoint){
                            tooltipDate.classList.add('active');
                        }
                        if (tooltipCardCode && tooltipCardCode.classList.contains("active")) {
                            tooltipDate.classList.remove('active');
                        }
                    }
                    isMonthValid = false;
                    updateFormButtonState();
                } else {
                    monthInput.classList.remove('wrong');
                    if (dateLabel) dateLabel.classList.remove('wrong');
                    if (tooltipDate) tooltipDate.classList.remove('active');
                    isMonthValid = true;
                    updateFormButtonState();
                }
            } else {
                monthInput.classList.remove('wrong');
                if (dateLabel) dateLabel.classList.remove('wrong');
                if (tooltipDate) tooltipDate.classList.remove('active');
                isMonthValid = false;
                updateFormButtonState();
            }
        }
    }


    function validateDate() {
        if (monthInput) {
            const monthStr = monthInput.value;
            const yearStr = yearInput.value;

            const month = parseInt(monthStr, 10);
            const year = parseInt(yearStr, 10);

            let valid = true;

            const now = new Date();
            const currentMonth = now.getMonth() + 1;
            const currentYear = now.getFullYear() % 100;
            var tooltipCardCode = document.querySelector(".tooltip-card-code-wrapper");
            if (year < currentYear) {
                yearInput.classList.add('wrong');
                if (dateLabel) dateLabel.classList.add('wrong');
                if (tooltipDate) {
                    if(window.innerWidth > window.tooltipBreakpoint){
                        tooltipDate.classList.add('active');
                    }
                    if (tooltipCardCode && tooltipCardCode.classList.contains("active")) {
                        tooltipDate.classList.remove('active');
                    }
                }
                valid = false;
            } else {
                yearInput.classList.remove('wrong');
            }
            if (year === currentYear && month < currentMonth) {
                monthInput.classList.add('wrong');
                if (dateLabel) dateLabel.classList.add('wrong');
                if (tooltipCardCode && tooltipCardCode.classList.contains("active")) {
                    if(window.innerWidth > window.tooltipBreakpoint){
                        tooltipDate.classList.add('active');
                    }
                }
                valid = false;
            }

            if (valid) {
                tooltipDate.classList.remove('active');
                if (dateLabel) dateLabel.classList.remove('wrong');
            }

            return valid;
        }
    }


    function formatCardNumber(value) {
        const digits = value.replace(/\D/g, '');
        if (digits.length > 16) {
            return digits.slice(0, 19).replace(/^(\d{7})(\d{0,4})(\d{0,4})(\d{0,4})$/, (m, g1, g2, g3, g4) =>
                [g1, g2, g3, g4].filter(Boolean).join(' ')
            );
        }
        return digits.slice(0, 16).replace(/(.{4})/g, '$1 ').trim();
    }

    function luhnCheck(cardNumber) {
        const digits = cardNumber.replace(/\D/g, '');
        let sum = 0;
        let shouldDouble = false;
        for (let i = digits.length - 1; i >= 0; i--) {
            let digit = parseInt(digits[i], 10);
            if (shouldDouble) {
                digit *= 2;
                if (digit > 9) digit -= 9;
            }
            sum += digit;
            shouldDouble = !shouldDouble;
        }
        return sum % 10 === 0;
    }

    function validateCardNumber(value) {
        const digits = value.replace(/\D/g, '');
        const inputs = Array.from(document.querySelectorAll("input"));
        var index = inputs.indexOf(cardInput);
        if (digits.length === 16) {
            if (luhnCheck(digits)) {
                isCardValid = true;
                updateFormButtonState();
                if (index !== -1 && inputs[index + 1]) {
                    inputs[index + 1].focus();
                }
                tooltip.style.display = "none";
                cardInput.classList.remove('wrong');
                cardLabel.classList.remove('wrong');
                return true;
            }
        }
        if (digits.length === 19) {
            isCardValid = true;
            if (index !== -1 && inputs[index + 1]) {
                inputs[index + 1].focus();
            }
            updateFormButtonState();
            tooltip.style.display = "none";
            cardInput.classList.remove('wrong');
            cardLabel.classList.remove('wrong');
            return true;
        }
        if(!isFirstCardInput){
            if (digits.length > 0 && (digits.length < 16 || (digits.length > 16 && digits.length < 19))) {
                isCardValid = false;
                updateFormButtonState();
                if(window.innerWidth > window.tooltipBreakpoint){
                    tooltip.style.display = "block";
                }
                cardInput.classList.add('wrong');
                cardLabel.classList.add('wrong');
                return false;
            }
            if (digits.length === 0) {
                isCardValid = false;
                updateFormButtonState();
                tooltip.style.display = "none";
                cardInput.classList.remove('wrong');
                cardLabel.classList.remove('wrong');
                return true;
            }
            if (digits.length === 16) {
                if (!luhnCheck(digits)) {
                    isCardValid = false;
                    updateFormButtonState();
                    return false;
                } else {
                    isCardValid = true;
                    updateFormButtonState();
                    if (index !== -1 && inputs[index + 1]) {
                        inputs[index + 1].focus();
                    }
                    tooltip.style.display = "none";
                    cardInput.classList.remove('wrong');
                    cardLabel.classList.remove('wrong');
                    return true;
                }
            } else {
                if (digits.length === 19) {
                    isCardValid = true;
                    if (index !== -1 && inputs[index + 1]) {
                        inputs[index + 1].focus();
                    }
                    updateFormButtonState();
                    tooltip.style.display = "none";
                    cardInput.classList.remove('wrong');
                    cardLabel.classList.remove('wrong');
                    return true;
                }
                isCardValid = false;
                updateFormButtonState();
                return false;
            }
        }
    }

    function validateCardNumberOnBlur(value) {
        const digits = value.replace(/\D/g, '');
        if(digits.length === 0){
            isCardValid = false;
            updateFormButtonState();
            return;
        }
        if (digits.length < 16 || (digits.length > 16 && digits.length < 19)) {
            isCardValid = false;
            updateFormButtonState();
            cardInput.classList.add('wrong');
            cardLabel.classList.add('wrong');
            if(window.innerWidth > window.tooltipBreakpoint){
                tooltip.style.display = "block";
            }
            return false;
        }
        if (digits.length === 16) {
            if (!luhnCheck(digits)) {
                isCardValid = false;
                updateFormButtonState();
                cardInput.classList.add('wrong');
                cardLabel.classList.add('wrong');
                if(window.innerWidth > window.tooltipBreakpoint){
                    tooltip.style.display = "block";
                }
                return false;
            } else {
                isCardValid = true;
                updateFormButtonState();
                const inputs = Array.from(document.querySelectorAll("input"));
                var index = inputs.indexOf(cardInput);
                if (index !== -1 && inputs[index + 1]) {
                    inputs[index + 1].focus();
                }
            }
        } else {
            if (digits.length === 19) {
                isCardValid = true;
                updateFormButtonState();
                tooltip.style.display = "none";
                cardInput.classList.remove('wrong');
                cardLabel.classList.remove('wrong');
                return true;
            }
        }
    }


    function getCardBrand(number) {
        const trimmed = number.replace(/\s/g, '');
        if (/^4[0-9]{0,}$/.test(trimmed)) return 'visa';
        if (/^220[0-4]/.test(trimmed)) return 'mir';
        if (/^5[1-5]/.test(trimmed)) return 'mastercard';
        if (/^2(2[2-9]|[3-7][0-9])[0-9]*$/.test(trimmed)) return 'mastercard';
        if (/^3[47]/.test(trimmed)) return 'americanexpress';
        if (/^6(?:011|5[0-9]{2})/.test(trimmed)) return 'discover';
        return 'unknown';
    }

    function updateCardIcon(brand, rawNumber) {
        const digits = rawNumber.replace(/\D/g, '');

        if (!cardIcons[brand] || digits.length === 0) {
            cardIcon.src = '';
            cardSource.srcset = '';
            cardIcon.parentElement.classList.remove('active');
            return;
        }
        cardSource.srcset = cardIcons[brand].webp[0];
        cardIcon.src = cardIcons[brand].png[0];
        cardIcon.alt = `${brand} icon`;
        cardIcon.parentElement.classList.add('active');
    }

    if (cardInput) {
        cardInput.addEventListener('input', (e) => {
            const formatted = formatCardNumber(e.target.value);
            e.target.value = formatted;
            validateCardNumber(formatted);
            if (isCardValid) {
                const inputs = Array.from(document.querySelectorAll("input"));
                var index = inputs.indexOf(cardInput);
                if (index !== -1 && inputs[index + 1]) {
                    inputs[index + 1].focus();
                }
            }
            const brand = getCardBrand(formatted);
            updateCardIcon(brand, formatted);
        });
        cardInput.addEventListener('blur', (e) => {
            const formatted = formatCardNumber(e.target.value);
            e.target.value = formatted;
            isFirstCardInput = false;
            validateCardNumberOnBlur(formatted);
        });
    }


    if (monthInput) {
        monthInput.addEventListener('input', (e) => {
            e.target.value = limitInput(e.target.value, 2);
            if (formConfigFields.expiryDate?.required) {
                validateMonth();
            }
            if (
                monthInput.value.length === 2
                ||
                (monthInput.value.length === 1 && monthInput.value[0] !== '0' && monthInput.value[0] !== '1')
            ) {
                if (isMonthValid) {
                    const inputs = Array.from(document.querySelectorAll("input"));
                    var index = inputs.indexOf(monthInput);
                    if (index !== -1 && inputs[index + 1]) {
                        inputs[index + 1].focus();
                    }
                }
            }
            if (isMonthValid && isYearValid) {
                if (formConfigFields.expiryDate?.required && !formConfigFields.expiryDate?.allowExpiredCards) {
                    isDateValid = validateDate();
                    updateFormButtonState();
                }
            }
        });
    }

    if (yearInput) {
        yearInput.addEventListener('input', (e) => {
            const inputs = Array.from(document.querySelectorAll("input"));
            var index = inputs.indexOf(yearInput);
            e.target.value = limitInput(e.target.value, 2);
            if (yearInput.value.length >= 2) {
                isYearValid = true;
                updateFormButtonState();
                // if (cardCodeInput) {
                //     cardCodeInput.focus();
                // }
                if (isYearValid) {
                    const inputs = Array.from(document.querySelectorAll("input"));
                    if (index !== -1 && inputs[index + 1]) {
                        inputs[index + 1].focus();
                    }
                }
            } else if (yearInput.value.length === 0) {
                isYearValid = false;
                updateFormButtonState();
                if (index !== -1 && inputs[index - 1]) {
                    inputs[index - 1].focus();
                }
            }
            if (isMonthValid && isYearValid) {
                if (formConfigFields.expiryDate?.required && !formConfigFields.expiryDate?.allowExpiredCards) {
                    isDateValid = validateDate();
                    updateFormButtonState();
                }
            }
        });

        yearInput.addEventListener('keydown', (e) => {
            if ((e.key === 'Backspace' && !yearInput.value) || (e.key === 'Backspace' && yearInput.value.length === 0)) {
                const inputs = Array.from(document.querySelectorAll("input"));
                var index = inputs.indexOf(yearInput);
                if (index !== -1 && inputs[index - 1]) {
                    inputs[index - 1].focus();
                }
                // if (monthInput) {
                //     monthInput.focus();
                // }
            }
        });
    }

    if (cardCodeInput) {
        cardCodeInput.addEventListener('input', (e) => {
            e.target.value = limitInput(e.target.value, formConfigFields.cardCode?.format);
            if (cardCodeInput.value.length <= formConfigFields.cardCode?.format) {
                const container = cardCodeInput.parentElement;
                const tooltip = container.querySelector('.tooltip-wrapper');
                cardCodeInput.classList.remove('wrong');
                if (cardCodeLabel) cardCodeLabel.classList.remove('wrong');
                if (tooltip) tooltip.classList.remove('active');
                isCardCodeValid = false;
                updateFormButtonState();
            }
            if (cardCodeInput.value.length >= formConfigFields.cardCode?.format) {
                const inputs = Array.from(document.querySelectorAll("input"));
                var index = inputs.indexOf(cardCodeInput);
                if (index !== -1 && inputs[index + 1]) {
                    inputs[index + 1].focus();
                }
            }
        });
        cardCodeInput.addEventListener("blur", (e) => {
            validateCardCode();
        });
        cardCodeInput.addEventListener('keydown', (e) => {
            if ((e.key === 'Backspace' && !cardCodeInput.value) || (e.key === 'Backspace' && cardCodeInput.value.length === 0)) {
                const inputs = Array.from(document.querySelectorAll("input"));
                var index = inputs.indexOf(cardCodeInput);
                if (index !== -1 && inputs[index - 1]) {
                    inputs[index - 1].focus();
                }
                // if (yearInput) {
                //     yearInput.focus();
                // }
            }
        });
    }
    monthInput.addEventListener("blur", () => {
        updateDatesOnBLur(monthInput, 'month');
    })
    yearInput.addEventListener("blur", () => {
        updateDatesOnBLur(yearInput, 'year');
    })
    function updateDatesOnBLur(input, part){
        var str = input.value.trim();
        if(str === '0'){
            input.classList.add('wrong');
            if (dateLabel) dateLabel.classList.add('wrong');
            if (tooltipDate) {
                if(window.innerWidth > window.tooltipBreakpoint){
                    tooltipDate.classList.add('active');
                }
                if (tooltipCardCode && tooltipCardCode.classList.contains("active")) {
                    tooltipDate.classList.remove('active');
                }
            }
            if(part === 'month'){
                isMonthValid = false;
            }
            if(part === 'year'){
                isYearValid = false;
            }
            updateFormButtonState();
        }
    }
    updateTooltipDatePosition();
    updateTooltipCardCodePosition();
    updateTooltipPosition();
    handleResize();
    additionalFieldResize();
    window.addEventListener("resize", () => {
        updateTooltipPosition();
        updateTooltipDatePosition();
        updateTooltipCardCodePosition();
        handleResize();
        additionalFieldResize();
    }, {passive: true});
    //window.addEventListener("resize", additionalFieldResize);
    if ('visualViewport' in window) {
        visualViewport.addEventListener('resize', additionalFieldResize, {passive: true});
        visualViewport.addEventListener('scroll', additionalFieldResize, {passive: true});
    } else {
        window.addEventListener('orientationchange', additionalFieldResize, {passive: true});
    }
});