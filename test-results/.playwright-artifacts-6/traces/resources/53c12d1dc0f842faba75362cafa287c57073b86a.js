document.addEventListener("DOMContentLoaded", () => {
    const buttonWrapper = document.getElementById("buttonWrapper");
    let fieldsFromServer = getFormJsonConfig();
    let additionalFields = fieldsFromServer.fields.additionalFields;

    if (!fieldsFromServer || !fieldsFromServer.fields) {
        showPaymentError("Ошибка оплаты. Не удалось загрузить данные. Пожалуйста, попробуйте позже.");
    }

    function showPaymentError(message) {
        document.body.innerHTML = "";
        const errorBanner = document.createElement("div");
        errorBanner.id = "paymentErrorBanner";
        errorBanner.className = "payment-error-banner";
        errorBanner.textContent = message || "Ошибка оплаты";
        document.body.prepend(errorBanner);
    }

    if (additionalFields && additionalFields.length > 0) {
        additionalFields.forEach(fieldData => createNewField(fieldData));
    }

    function createNewField(data) {
        const section = document.createElement("section");
        section.className = "form-field-input_wrapper";

        const label = document.createElement("label");
        label.className = "form-input-field_label";
        label.setAttribute("for", data.id);
        label.textContent = data.labelText;

        const container = document.createElement("div");
        container.className = "form-input_container";

        const input = document.createElement("input");
        input.type = "text";
        input.name = data.name;
        input.id = data.id;
        input.className = "form-input-field";
        input.placeholder = data.placeholder;

        container.appendChild(input);
        section.appendChild(label);
        section.appendChild(container);

        buttonWrapper.parentNode.insertBefore(section, buttonWrapper);
    }

})