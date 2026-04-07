document.addEventListener("DOMContentLoaded", () => {
    window._PPG = new class {
        _elements = {};

        constructor() {
            let self = this;
            this._elements.parent = document.getElementById('PPG');
            if (!this._elements.parent) {
                return;
            }
            this._elements.button_step_1 = this._elements.parent.querySelector('button[type="submit"][data-step="1"]');
            this._elements.button_step_2 = this._elements.parent.querySelector('button[type="submit"][data-step="2"]');

            this._elements.parent.addEventListener('submit', (e) => {
                this.onSubmit(e)
            });
            this._elements.parent.querySelector('button[type="submit"]').addEventListener('click', (e) => {
                this.onSubmit(e)
            });
            if (this._elements.parent.email) {
                this._elements.parent.email.addEventListener('input', (e) => {
                    this._elements.parent.email.classList.remove('error');
                });
            }
            if (this._elements.parent.terms) {
                this._elements.parent.terms.addEventListener('change', (e) => {
                    this._elements.parent.terms.classList.remove('error');
                });
            }
            for (let dd of this._elements.parent.querySelectorAll('.ppg__label.select')) {
                (function (dd) {
                    let sleep = false,
                        bodyClick = function () {
                            dd.classList.remove('active');
                            document.body.removeEventListener('click', bodyClick);
                        };
                    dd.input = dd.querySelector('input[type="radio"]')
                    dd.b = dd.querySelector('b')

                    dd.set = function (value) {
                        self._elements.parent.dataset[dd.input.name] = value;
                        dd.classList.add('has-new-value');
                        switch (dd.dataset.name) {
                            case 'currency_code':
                                for (let span of self._elements.parent.querySelectorAll('.currency_code_variable')) {
                                    span.textContent = ppg.prices[span.dataset.offer_id][value];
                                }
                                break;
                        }
                        let li = this.querySelector('li[data-id="' + value + '"]');
                        if (li) {
                            dd.input.value = li.dataset.id;
                            dd.b.innerHTML = li.innerHTML;
                            return true;
                        }
                        return false;
                    };
                    dd.addEventListener('click', function () {
                        if (!sleep) {
                            this.classList.toggle('active');
                            sleep = true;
                            setTimeout(() => {
                                sleep = false;
                                if (this.classList.contains('active')) {
                                    document.body.addEventListener('click', bodyClick);
                                } else {
                                    document.body.removeEventListener('click', bodyClick);
                                }
                            }, 100);
                        }
                    });
                    for (let li of dd.querySelectorAll('li')) {
                        li.addEventListener('click', function (e) {
                            dd.set(this.dataset.id);
                        });
                    }
                    for (let inp of self._elements.parent.querySelectorAll('input[type="radio"][name="' + dd.dataset.name + '"]:not(.select-radio)')) {
                        inp.addEventListener('click', function () {
                            dd.classList.remove('has-new-value');
                        });
                    }
                })(dd);
            }

            this.onLoad();
        }

        onSubmit(e) {
            let model = this.getModel(),
                step = parseInt(this._elements.parent.dataset.step),
                invalid = this.isInvalid(model, (step === 1 ? ['gateway', 'terms'] : ['location', 'offer_id', 'email', 'currency_code']));
            if (invalid.length) {
                if (e.preventDefault) e.preventDefault();
                if (e.stopPropagation) e.stopPropagation();
                for (let inv of invalid) {
                    (function (el) {
                        el.classList.add('error');
                        el.classList.add('error-animate');
                        setTimeout(() => {
                            el.classList.remove('error-animate');
                        }, 250);
                    })(this._elements.parent[inv]);
                }
                return false;
            }
            return true;
        }

        onLoad() {
            let has_any_changes = false,
                plu = null,
                current_model = (function () {
                    let args = window.location.href.split('?'),
                        model = {
                            location: '',
                            currency_code: '',
                            offer_id: '',
                            email: '',
                            gateway: ''
                        };
                    if (args.length > 1) {
                        args = args[1].split('&');
                        for (let arg of args) {
                            arg = arg.split('=');
                            if (arg.length < 1) continue;
                            if (typeof model[arg[0]] !== 'undefined') {
                                model[arg[0]] = decodeURIComponent(arg[1]);
                            }
                        }
                    }
                    model.location = model.location.toUpperCase();
                    model.currency_code = model.currency_code.toUpperCase();
                    return model;
                })();
            if (current_model.location.length) {
                plu = this._elements.parent.querySelector('.ppg__label.select[data-name="location"]');
                if (plu) {
                    has_any_changes = true;
                    plu.set(current_model.location);
                }
            }
            if (current_model.currency_code.length) {
                plu = this._elements.parent.querySelector('.ppg__label.select[data-name="currency_code"]');
                if (plu) {
                    has_any_changes = true;
                    plu.set(current_model.currency_code);
                }
            }
            if (current_model.offer_id.length) {
                if (this._elements.parent.offer_id) {
                    if (this._elements.parent.offer_id instanceof RadioNodeList) {
                        for (let input of this._elements.parent.offer_id) {
                            if (typeof input === 'object' && input.value === current_model.offer_id) {
                                has_any_changes = true;
                                input.checked = true;
                            }
                        }
                    }
                }
            }
            if (current_model.email.length) {
                if (this._elements.parent.email) {
                    has_any_changes = true;
                    this._elements.parent.email.value = current_model.email;
                }
            }
            if (current_model.gateway.length) {
                plu = this._elements.parent.querySelector('.ppg__label.select[data-name="gateway"]');
                if (plu) {
                    if (!plu.set(current_model.gateway)) {
                        for (let input of this._elements.parent.gateway) {
                            if (typeof input === 'object' && input.value === current_model.gateway) {
                                has_any_changes = true;
                                input.checked = true;
                            }
                        }
                    }
                }
            }
            if (has_any_changes) {
                this._elements.parent.dispatchEvent(new Event('change'));
            }
        }

        getModel() {
            let self = this;
            return {
                location: this._elements.parent.querySelector('input[name="location"]').value,
                currency_code: this._elements.parent.querySelector('input[name="currency_code"]').value,
                offer_id: (function () {
                    for (let inp of self._elements.parent.querySelectorAll('input[name="offer_id"]')) {
                        if (inp.checked) {
                            return inp.value;
                        }
                    }
                    return '';
                })(),
                terms: (function (inp) {
                    return !!(inp && inp.checked);
                })(this._elements.parent.querySelector('input[name="terms"]')),
                email: (function (value) {
                    return String(value)
                        .toLowerCase()
                        .match(
                            /^(([^<>()[\]\.,;:\s@\"]+(\.[^<>()[\]\.,;:\s@\"]+)*)|(\".+\"))@(([^<>()[\]\.,;:\s@\"]+\.)+[^<>()[\]\.,;:\s@\"]{2,})$/i
                        );
                })(this._elements.parent.querySelector('input[name="email"]').value),
                gateway: (function () {
                    for (let inp of self._elements.parent.querySelectorAll('input[name="gateway"]')) {
                        if (inp.checked) {
                            return inp.value;
                        }
                    }
                    return '';
                })(),
            };
        }

        isInvalid(model, ignore) {
            let invalid = [];
            if (typeof ignore === 'undefined') ignore = [];
            if (ignore.indexOf('location') === -1 && (!model.location || !model.location.length)) invalid.push('location');
            if (ignore.indexOf('currency_code') === -1 && (!model.currency_code || !model.currency_code.length)) invalid.push('currency_code');
            if (ignore.indexOf('offer_id') === -1 && (!model.offer_id || !model.offer_id.length)) invalid.push('offer_id');
            if (ignore.indexOf('email') === -1 && (!model.email || !model.email.length)) invalid.push('email');
            if (ignore.indexOf('gateway') === -1 && (!model.gateway || !model.gateway.length)) invalid.push('gateway');
            if (ignore.indexOf('terms') === -1 && (!model.terms || !model.terms)) invalid.push('terms');
            return invalid;
        }

        error(error_message) {
            if (!this._elements.error) {
                this._elements.error = document.createElement('div');
                this._elements.error.className = 'ppg__error';
                this._elements.parent.appendChild(this._elements.error);
            }
            this._elements.error.textContent = error_message;
        }


        success() {
            if (this._elements.error) {
                this._elements.parent.removeChild(this._elements.error);
                delete this._elements.error;
            }
        }

        copy(string) {
        }
    }

    const currencyDropDown = () => {
        const wrapper = '.js-select-payment-wrapper';
        const dropdown = '.js-select-payment-dropdown';
        const btn = '.js-select-payment-btn'

        const currencyDropDownBtn = document.querySelectorAll(btn);

        currencyDropDownBtn.forEach((item) => {
            item.addEventListener('click', (ev) => {
                const parentEl = ev.currentTarget.closest(wrapper);
                const dropdownEl = parentEl.querySelector(dropdown);
                const input = parentEl.querySelector('.js-input-payment');
                dropdownEl.classList.toggle("active");
                input.checked = true
            })
        })

        document.addEventListener('click', (ev) => {
            const dropdownArray = document.querySelectorAll(`${dropdown}.active`);
            if (dropdownArray.length > 0) {
                if (ev.target.classList.contains('js-payment-item') || ev.target.closest('.js-payment-item')) {
                    const selectedItem = ev.target.classList.contains('js-payment-item')? ev.target : ev.target.closest('.js-payment-item');
                    const parent = selectedItem.closest(wrapper);
                    const input = parent.querySelector('.js-input-payment');
                    const dropdownBtn = parent.querySelector(btn)

                    const slug = selectedItem.getAttribute('data-id');
                    const text = selectedItem.querySelector('.order-payment__item-title').innerText;
                    const image = selectedItem.querySelector('.order-payment__item-img').getAttribute('src');

                    input.setAttribute('value', slug);
                    dropdownBtn.querySelector('.payment-button__icon').setAttribute('src', image)
                    dropdownBtn.querySelector('.payment-button__text span').innerText = text
                    dropdownArray.forEach((el) => el.classList.remove("active"))

                }

                if (!ev.target.classList.contains('js-select-payment-dropdown') && !ev.target.closest(wrapper)) {
                    dropdownArray.forEach((el) => el.classList.remove("active"))
                }

            }
        })
    }
    currencyDropDown();

});