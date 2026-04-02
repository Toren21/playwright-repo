$(document).ready(function () {

  $.validator.addMethod('regx', function (value, element, regexpr) {
    return regexpr.test(value)
  }, 'Не подходящий формат')

  $('#registration').validate({
    highlight: function (element, errorClass) {
      $(element).parent().addClass('has-error')
    },
    unhighlight: function (element, errorClass, validClass) {
      $(element).closest('.has-error').find('label.error').remove()
      $(element).closest('.has-error').removeClass('has-error')
    },
  })

  $('input[name="data[barcode]"]').rules('add', {
    regx: /^[A-Z]{2}\d{9}[A-Z]{2}$/,
    messages: {
      regx: TRANSLATE.DoesNotMatchTheFormat + ' [A-Z]{2} [0-9]{9} [A-Z]{2}',
    },
  })

  $('input[name="data[email]"]').rules('add', {
    regx: /^(((([^<>()[\]\\.,;:\s@"]+(\.[^<>()[\]\\.,;:\s@"]+)*)|(".+"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,})))|)$/,
    required: false,
    messages: {
      regx: TRANSLATE.InvalidEmailFormat,
    },
  })

  $(document).on('change', '.barcode-enable', function () {
    // console.log(this.checked);
    if (this.checked) {
      $('.barcode').attr('disabled', false).attr('placeholder', 'Введите баркод').focus()
    } else {
      $('.barcode').val('').attr('disabled', true).attr('placeholder', 'Автоматически')
    }
  })

  // Событие изменения выбора клиента
  $(document).on('change', 'select[name="data[client_code]"]', function () {
    var client_code = $(this).val()

    if (client_code) {
      $.ajax({
        type: 'post',
        url: '/clients/getClient',
        data: {client_code: client_code},
        dataType: 'json',
        success: function (response) {

          if ($('input[name="data[discount_card_number]"]').val() !=
            response.discount_card_number) {
            $('input[name="data[discount_card_number]"]').val(response.discount_card_number)
          }
          if (typeof response.special_discount != undefined &&
            response.special_discount == 1) {
            $('#discount-size').text('Тип скидки: Специальная')
          } else {
            $('#discount-size').text('Размер скидки: ' + response.amount_of_discount + '%')
          }
          // Обновляем стоимость услуг
          updateServicePrice()
          $('#Weight').change()
        },
        error: function () {
          updateServicePrice()
          $('#Weight').change()
          // show error message
          $('.errorMessage p').text('Не удалось получить информацию о клиенте \n Ошибка сервера')
          $('.errorMessage').fadeIn(1000).delay(3000).fadeOut(1000)
        },
      })
    } else {
      $('#discount-size').text('')
      $('input[name="data[discount_card_number]"]').val('')
      // Обновляем стоимость услуг
      updateServicePrice()
      $('#Weight').change()
    }
  })

  // Изменение значения скидочной карты
  $(document).on('change', 'input[name="data[discount_card_number]"]', function () {
    var discount_card_number = $(this).val()
    if (discount_card_number) {
      $.ajax({
        type: 'post',
        url: '/clients/getClient',
        data: {discount_card_number: discount_card_number},
        dataType: 'json',
        success: function (response) {

          if (typeof response.client_code !== 'undefined') {
            if ($('select[name="data[client_code]"]').val() !=
              response.client_code) {
              $('select[name="data[client_code]"]').val(response.client_code).selectpicker('refresh').change()
            }
          } else {

            $('#discount-size').text('')
            $('select[name="data[client_code]"]').val('').selectpicker('refresh')

            // show error message
            $('.errorMessage p').text('Скидка для указанной скидочной карты не найдена')
            $('.errorMessage').fadeIn(1000).delay(3000).fadeOut(1000)
          }
          $('#Weight').change()
        },
        error: function () {
          // show error message
          $('.errorMessage p').text(
            'Не удалось получить информацию о клиенте \n Ошибка сервера')
          $('.errorMessage').fadeIn(1000).delay(3000).fadeOut(1000)
          $('#Weight').change()
        },
      })
    } else {
      $('#discount-size').text('')
      $('select[name="data[client_code]"]').val('').selectpicker('refresh')
      $('#Weight').change()
    }

    // $('select[name="data[client_code]"]').val();
  })

  //
  $(document).on('click', '#buttonEditCorrspondece', function () {
    $('#registration').submit()
  })

  $(document).on('change', '#registration input, #registration select', function () {
    $('#registration').valid()
  })

  $(document).on('change',
    '#RpmAmount, #OriginalPrice, input[name=\'data[extra_price]\']',
    function () {
      if ($('#RpmAmount').val().length && parseFloat($('#RpmAmount').val()) >
        0) {
        var RpmAmountPrice = parseFloat($('#RpmAmount').val())
      } else {
        var RpmAmountPrice = 0
        $('#RpmAmount').val(0)
      }

      var OriginalPrice = parseFloat($('#OriginalPrice').val())
      var ExtraPrice = parseFloat(
        $('input[name=\'data[extra_price]\']').val())

      var totalPrice = OriginalPrice + ExtraPrice - RpmAmountPrice
      if (totalPrice < 0) {
        totalPrice = 0
      }
      $('input#Price').val(totalPrice.toFixed(2))

    })

  $(document).on('input', 'input[name="data[barcode]"]', function () {
    selectServicesByBarcode()
  })

  /**
   * При изменении типа регистрации подгружать дополнительные услуги
   */
  $(document).on('change', 'select[name="data[registration_type_code]"]', function () {
    var sendType = $('select[name="data[registration_type_code]"]').val()
    var CountryCode = $('select[name="data[destination_country_code]"]').val()

    if (typeof (sendType) == undefined || !sendType.length) {
      $('#additionalServiceItems').addClass('hidden')
      $('#attachments').addClass('hidden')
      departureDate('hide')
      return false
    }

    getPriceByWeight(sendType)

    $.ajax({
      type: 'post',
      url: '/correspondence/get_services',
      data: {sendType: sendType},
      dataType: 'json',
      success: function (response) {
        if (response.status === 'success') {
          console.log(response.result)
          $('#additionalServiceItems').removeClass('hidden')
          departureDate('show')

          var tbody = $('#additionalServiceItems table tbody')
          tbody.html('')
          var weight = parseInt($('#Weight').val()) //parseFloat($("#Weight").val());
          $.each(response.result, function (index, service) {
            console.log(service)
            var className = service.service_type

            if (
              sendType == 'KEPBKREGT25527049405857794' &&
              (!ALLOWED_EXPRESS.includes(CountryCode)) &&
              service.service_name == 'UX'
            ) {
              var hiddenClass = 'hidden'
            } else {
              var hiddenClass = ''
            }

            // Если у услуги есть родительская услуга
            if (typeof service.parent_service_code !== 'undefined' &&
              service.parent_service_code) {

              // Добавляем дочернюю услугу после родительской
              tbody.find('tr[id="' + service.parent_service_code + '"]').after(
                '<tr id="' + service.service_code + '" class="service' +
                className + ' ' + hiddenClass +
                ' hidden" data-parent-service="' +
                service.parent_service_code + '">\n' +
                '   <td width="20" class="text-center va-middle"><input type="checkbox" data-sys-name="' +
                service.service_name + '" name="data[services][]" value="' +
                service.service_code + '"/></td>\n' +
                '   <td class="text-left va-middle">' +
                ((TRANSLATE[service.service_name] == undefined)
                  ? service.service_name
                  : TRANSLATE[service.service_name]) + '</td>\n' +
                '   <td class="text-left va-middle">' + (
                  (service.service_type == 'Weight') ? TRANSLATE.Weight +
                    ' (<span class="weightVal">' + weight + '</span> ' +
                    TRANSLATE.Gram + ')' :
                    (service.service_type == 'Fixed') ? TRANSLATE.Fixed :
                      '<select class="selectpicker" data-style="btn-sm" name="data[serviceitem][' +
                      service.service_code + ']">' +
                      '<option value="">' + TRANSLATE.NotSelected +
                      '</option>' +
                      '</select>'
                ) + '</td>\n' +
                '   <td class="servicePrice text-right va-middle"><div class="loader"></div></td>\n' +
                '</tr>')

            } else { // Если это корневая услуга

              tbody.append(
                '<tr id="' + service.service_code + '" class="service' +
                className + ' ' + hiddenClass + ' ">\n' +
                '   <td width="20" class="text-center va-middle"><input type="checkbox" data-sys-name="' +
                service.service_name + '" name="data[services][]" value="' +
                service.service_code + '"/></td>\n' +
                '   <td class="text-left va-middle">' +
                ((TRANSLATE[service.service_name] == undefined)
                  ? service.service_name
                  : TRANSLATE[service.service_name]) + '</td>\n' +
                '   <td class="text-left va-middle">' + (
                  (service.service_type == 'Weight') ? TRANSLATE.Weight +
                    ' (<span class="weightVal">' + weight + '</span> ' +
                    TRANSLATE.Gram + ')' :
                    (service.service_type == 'Fixed') ? TRANSLATE.Fixed :
                      '<select class="selectpicker" data-style="btn-sm" name="data[serviceitem][' +
                      service.service_code + ']">' +
                      '<option value="">' + TRANSLATE.NotSelected +
                      '</option>' +
                      '</select>'
                ) + '</td>\n' +
                '   <td class="servicePrice text-right va-middle"><div class="loader"></div></td>\n' +
                '</tr>')
            }

            $('#' + service.service_code + ' select').selectpicker('refresh')

            if (service.service_type == 'Size') {
              getServiceItems(service.service_code)
            } else if (service.service_type == 'Weight') {

              var params = {
                service_code: service.service_code,
                weight: weight,
              }

              getServicePrice(params, service.service_code)
            } else if (service.service_type == 'Fixed') {
              var params = {service_code: service.service_code}

              getServicePrice(params, service.service_code)
            }
          })

          selectServicesByBarcode()

          // Если нет дополнительных услуг, скрываем таблицу с доп-услугами
          if (!tbody.html().length) {
            $('#additionalServiceItems').addClass('hidden')
          } else {
            $('#additionalServiceItems').removeClass('hidden')
          }

        } else {
          // show error message
          $('.errorMessage p').text('Не удалось получить доп. услуги')
          $('.errorMessage').fadeIn(1000).delay(3000).fadeOut(1000)
        }
      },
      error: function () {
        // show error message
        $('.errorMessage p').text('Не удалось получить доп. услуги \n Ошибка сервера')
        $('.errorMessage').fadeIn(1000).delay(3000).fadeOut(1000)
      },
    })

  })

  // При изменении селектора (размера) serviceitem необходимого для подсчета
  // цены, отправляем запрос с запросом цены
  $(document).on('change', '#additionalServiceItems select[name^="data[serviceitem]"]',
    function () {
      var SISelect = $(this)
      if (typeof (SISelect.val()) == undefined || !SISelect.val().length) {
        SISelect.closest('tr').find('.servicePrice').html('0')
        return false
      }
      var service_code = SISelect.closest('tr').attr('id')
      var params = {
        service_item_code: SISelect.val(),
      }
      getServicePrice(params, service_code)

    })

  viewHideMAilFormats()

  // Изменение страны
  $(document).on('change', '#DestinationCountry', function () {

    $('#additionalServiceItems input[type=checkbox]').each(function () {
      $(this).prop('checked',false);
    })

    viewHideMAilFormats()

    var weight = parseInt($('#Weight').val())
    var country_code = $('#DestinationCountry').val()
    var sendType = $('select[name="data[registration_type_code]"]').val()

    if ((ALLOWED_EXPRESS.includes(country_code)) && sendType ==
      'KEPBKREGT25527049405857794'
    ) {
      $('input[data-sys-name="UX"]').closest('tr').removeClass('hidden')
    } else if (sendType == 'KEPBKREGT25527049405857794') {
      $('input[data-sys-name="UX"]').closest('tr').addClass('hidden')
    }

    var services = $('#additionalServiceItems tr')

    $.each(services, function (index, service) {
      var service_code = $(service).attr('id')
      var params = {
        service_code: service_code,
        country_code: country_code,
      }
      // Если цена услуги формируется исходя из веса
      if ($(service).hasClass('serviceWeight')) {
        params['weight'] = weight
      }

      $('.weightVal').text(weight)

      getServicePrice(params, service_code)

      getPriceByWeight(sendType)
    })
  })

  // Изменение веса
  $(document).on('change', '#Weight', function () {
    var weight = parseInt($(this).val())
    var sendType = $('select[name="data[registration_type_code]"]').val()
    var serviceWeightTr = $(
      '#additionalServiceItems tr[class~="serviceWeight"]')
    getPriceByWeight(sendType)

    $.each(serviceWeightTr, function (index, weightService) {
      var service_code = $(weightService).attr('id')

      var params = {
        service_code: service_code,
        weight: weight,
      }
      $('.weightVal').text(weight)

      getServicePrice(params, service_code)
    })

    caculateSumPrice()

  })

  // Отслежимаем выбор дополнительной услуги
  $(document).on('change', 'input[name="data[services][]"]', function () {

    if ($(this).data('sys-name') == 'UR') {
      if ($(this).prop('checked') == true) {
        $('input[name="data[services][]"][data-sys-name="UX"]').prop('checked', false).attr('onclick', 'return false').attr('readonly', '')
        // $('#attachments').removeClass('hidden')
        departureDate('show')
      } else {
        $('input[name="data[services][]"][data-sys-name="UX"]').prop('checked', false).attr('onclick', '').removeAttr('readonly')
        // $('#attachments').addClass('hidden')
        departureDate('hide')
      }
    } else if ($(this).data('sys-name') == 'UX') {
      if ($(this).prop('checked') == true) {
        $('input[name="data[services][]"][data-sys-name="UR"]').prop('checked', false).attr('onclick', 'return false').attr('readonly', '')
        // $('#attachments').removeClass('hidden')
        departureDate('show')
      } else {
        $('input[name="data[services][]"][data-sys-name="UR"]').prop('checked', false).attr('onclick', '').removeAttr('readonly')
        // $('#attachments').addClass('hidden')
        departureDate('hide')
      }
    }
	
    departureDate('show')

    // Навешиваем валидацию на selector
    $.each($('#registration select[name^=\'data[serviceitem]\']'),
      function (index, value) {
        if ($(this).closest('tr').find('input[name=\'data[services][]\']').prop('checked')) {
          $(this).rules('add', {
            required: true,
            messages: {
              required: 'Поле обязательно для заполнения',
            },
          })
        } else {
          $(this).rules('remove')
        }

      })

    if ($(this).closest('tr').find('select[name^="data[serviceitem]"]').val() ==
      '') {
      $('.infoMessage p').text('Необходимо выбрать доп. параметр. из столбца "Стоимость за"')
      $('.infoMessage').fadeIn(1000).delay(4000).fadeOut(1000)
      $(this).closest('tr').find('select[name^="data[serviceitem]"]').closest('bootstrap-select').addClass('haserror')

      return false
    }

    serviceDependencies($(this))   // Отмечаем зависимые услуги
    caculateSumPrice()             // Подсчет итоговой цены
  })

  //
  $('#buttonCancel').click(function () {
    parent.history.back()
    return false
  })

  $('form#registration [name]').on('change', function () {
    var element = $(this)
    element.parent().removeClass('has-error')
    element.next('label.error').remove()
    if ((element.attr('type') == 'radio')) {
      var name = element.attr('name')
      $('form#registration input[type=radio][name="' + name + '"]').parent('li').removeClass('error')
    }
  })

  $('input[name=\'data[attachments][0][weight]\']').rules('add', {
    required: false,
    regx: /^(\d{1,4}|)$/,
    messages: {
      regx: 'Недопустимый формат',
    },
  });

  addValidateRuleAtChangeAttachmentsType($('input[name=\'data[attachments][0][length]\']'), /^(\d{1,3}|)$/)
  addValidateRuleAtChangeAttachmentsType($('input[name=\'data[attachments][0][width]\']'), /^(\d{1,3}|)$/)
  addValidateRuleAtChangeAttachmentsType($('input[name=\'data[attachments][0][height]\']'), /^(\d{1,3}|)$/)
  addValidateRuleAtChangeAttachmentsType($('input[name=\'data[attachments][0][tn_ved_group_code]\']'), /^(\d+|)$/)

  $('input[name=\'data[attachments][0][price]\']').rules('add', {
    required: false,
    regx: /^((\d{1,8})(\.\d{1,2})?|)$/,
    messages: {
      regx: 'Недопустимый формат',
    },
  })

  /*$('input[name=\'data[attachments][0][description]\']').rules('add', {
    required: true,
    messages: {
      required: 'Поле обязательно для заполнения',
    },
  })*/


  $(document).on('change', '#attachments table input', function () {
    calculateTotalAttachmentsValues()
  })

  $(document).on('change', 'input[name="data[is_service]"]', function () {
    if ($('input[name="data[is_service]"]').prop('checked')) {
      priceZero()
    } else {
      $('#Weight').change()
    }
  })

  $(document).on('change', 'select[name="data[agent_code]"]', function () {
    let optionSelected = $('select[name="data[agent_code]"] option:selected')
    viewHideMAilFormats()
  })

  $(document).on('change', 'input[name="data[attachments_type]"]', function (event) {
    changeAttachmentType();
  });
})

function changeAttachmentType() {
  $('.tn-ved-code-input').each(function (index) {
    addValidateRuleAtChangeAttachmentsType(this, /^(\d+|)$/);
  });

  $('.attachment-width').each(function (index) {
    addValidateRuleAtChangeAttachmentsType(this, /^(\d{1,3}|)$/);
  });

  $('.attachment-height').each(function (index) {
    addValidateRuleAtChangeAttachmentsType(this, /^(\d{1,3}|)$/);
  });

  $('.attachment-length').each(function (index) {
    addValidateRuleAtChangeAttachmentsType(this, /^(\d{1,3}|)$/);
  });

}

function addValidateRuleAtChangeAttachmentsType(element, rule) {
  let attachmentsType = $('input[name="data[attachments_type]"]:checked').val();
  $(element).rules('remove');

  if (attachmentsType == 2) {
    console.log(attachmentsType)
    $(element).rules('add', {
      required: true,
      regx: rule,
      messages: {
        regx: 'Недопустимый формат',
      },
    })
  } else {
    $(element).rules('add', {
      required: false,
      regx: rule,
      messages: {
        regx: 'Недопустимый формат',
      },
    })
  }
}

function viewHideMAilFormats() {
  let mfr = $('#DestinationCountry option:selected').data('mail-format-required')

  let ignoreMailFormat = 0

  if ($('select[name="data[agent_code]"] option:selected').data('ignore-mail-format') === 1) {
    ignoreMailFormat = 1
  } else {
    ignoreMailFormat = 0
  }

  if (ignoreMailFormat) {
    $('#mail-formats input[name="data[mail_format]"]').prop('checked', false)
    $('#mail-formats').addClass('hidden')
  } else {
    if (mfr === 1) {
      $('#mail-formats').removeClass('hidden')
    } else {
      $('#mail-formats input[name="data[mail_format]"]').prop('checked', false)
      $('#mail-formats').addClass('hidden')
    }
  }

}

/**
 *  Обновление цен за доп услуги
 */
function updateServicePrice() {
  var sendType = $('select[name="data[registration_type_code]"]').val()
  var serviceTr = $('#additionalServiceItems tr')
  var weight = $('#Weight').val()
  getPriceByWeight(sendType)

  $.each(serviceTr, function (index, weightService) {
    var service_code = $(weightService).attr('id')

    var params = {
      service_code: service_code,
      // weight          : weight
    }
    $('.weightVal').text(weight)

    getServicePrice(params, service_code)
  })

  caculateSumPrice()
}

/**
 * В зависимости от баркода выбираем доп услуги
 */
function selectServicesByBarcode() {
  var barcode = $('input[name=\'data[barcode]\']').val()

  if (barcode.charAt(0) == 'R') {
    $('#additionalServiceItems input[data-sys-name=UR]').prop('checked', true).attr('onclick', 'return false').attr('readonly', '')
    serviceDependencies($('#additionalServiceItems input[data-sys-name=UR]'))
    $('#additionalServiceItems input[data-sys-name=UX]').prop('checked', false).attr('onclick', 'return false').attr('readonly', '')
    departureDate('show')
  }
  if (barcode.charAt(0) == 'L') {
    $('#additionalServiceItems input[data-sys-name=UX]').prop('checked', true).attr('onclick', 'return false').attr('readonly', '')
    serviceDependencies($('#additionalServiceItems input[data-sys-name=UX]'))
    $('#additionalServiceItems input[data-sys-name=UR]').prop('checked', false).attr('onclick', 'return false').attr('readonly', '')
    departureDate('show')
  }
  /*else if(barcode.length){
      $('#additionalServiceItems input[data-sys-name=UR]').prop('checked', true).attr('onclick', 'return false').attr('readonly', '');
      $('#additionalServiceItems input[data-sys-name=UX]').prop('checked', false).attr('onclick', 'return false').attr('readonly', '');
  }*/
  else {
    $('#additionalServiceItems input[data-sys-name=UR]').removeAttr('onclick').removeAttr('readonly')
    $('#additionalServiceItems input[data-sys-name=UX]').removeAttr('onclick').removeAttr('readonly')
  }
}

/**
 * Получение основной цены за доставку (за вес)
 * @param sendType
 */
function getPriceByWeight(sendType) {
  var weight = parseInt($('#Weight').val())
  var country_code = $('#DestinationCountry').val()
  var discount_card_number = $('input[name="data[discount_card_number]"]').val()

  $.ajax({
    type: 'post',
    url: '/correspondence/get_the_price',
    data: {
      weight: weight,
      registration_type_code: sendType,
      country_code: country_code,
      discount_card_number: discount_card_number,
    },
    dataType: 'json',
    success: function (response) {
      if (response.status === 'success') {
        console.log(response)
        $('input#OriginalPrice').val(response.result.price)
        caculateSumPrice()
      }
    },
  })

  caculateSumPrice()
}

/**
 * Получаем цены за услуги
 * @param params
 * @param service_code
 */
function getServicePrice(params, service_code) {
  params['country_code'] = $('select[name="data[destination_country_code]"]').val()
  params['discount_card_number'] = $(
    'input[name="data[discount_card_number]"]').val()

  var servicePrice = $(
    '#additionalServiceItems table tbody tr#' + service_code +
    ' td.servicePrice')
  servicePrice.html('<div class="loader"></div>')

  $.ajax({
    type: 'post',
    url: '/correspondence/get_service_price',
    data: params,
    dataType: 'json',
    success: function (response) {
      if (response.status === 'success') {
        if (typeof (response.result.price) != undefined) {
          servicePrice.html(
            response.result.price +
            '<input type="hidden" name="data[serviceitem][' +
            response.result.service_code + ']" value="' +
            response.result.service_item_code + '" />',
          )
          caculateSumPrice()
        }
      }
    },
  })
}

/**
 * Подгружаем возможные варианты размеров, для дальнейшего формирования цены
 * @param params
 * @param func
 */
function getServiceItems(service_code) {
  var servicePrice = $(
    '#additionalServiceItems table tbody tr#' + service_code +
    ' td.servicePrice')
  servicePrice.html('0')

  $.ajax({
    type: 'post',
    url: '/correspondence/get_service_items',
    data: {service_code: service_code},
    dataType: 'json',
    success: function (response) {
      if (response.status === 'success') {
        // console.log("getServiceItems: ");
        // console.log(response.result);
        var selectSize = $(
          '#additionalServiceItems table tbody tr#' + service_code +
          ' select[name^=\'data[serviceitem]\']')
        selectSize.html('')
        selectSize.append('<option value="">' + TRANSLATE.Size + '</option>')
        $.each(response.result, function (index, item) {
          selectSize.append(
            '<option value="' + item.service_item_code + '">' + item.name +
            '</option>')
        })

        selectSize.selectpicker('refresh')
      } else {
        // show error message
        $('.errorMessage p').text('Не удалось автоматически сформировать цену')
        $('.errorMessage').fadeIn(1000).delay(3000).fadeOut(1000)
      }
    },
    error: function () {
      // show error message
      $('.errorMessage p').text('Не удалось автоматически сформировать цену. \n Ошибка сервера')
      $('.errorMessage').fadeIn(1000).delay(3000).fadeOut(1000)
    },
  })
}

/**
 * Считаем сумму всех доп услуг
 */
function caculateSumPrice() {
  var checkedServices = $(
    '#additionalServiceItems table input[name="data[services][]"]:checked')
  var currentPrice = 0
  $.each(checkedServices, function (index, item) {
    currentPrice += parseInt(
      $(item).closest('tr').find('.servicePrice').text())
  })

  $('#additionalServiceItems table #sumServicesPrice').text(currentPrice)
  $('input[name=\'data[extra_price]\']').val(currentPrice.toFixed(2))

  setTimeout(function () {
    if ($('input[name="data[is_service]"]').prop('checked')) {
      priceZero()
    } else {
      var RpmAmountPrice = parseFloat($('#RpmAmount').val())
      var totalPrice = currentPrice + parseFloat($('#OriginalPrice').val()) -
        RpmAmountPrice
      if (totalPrice < 0) {
        totalPrice = 0
      }
      $('input#Price').val(totalPrice.toFixed(2))
    }

  }, 500)

}

/**
 * Зависимости выбранных услуг
 * При выборе одной услуги выбирать какие-то другие услуги
 *
 * @param obj
 */
function serviceDependencies(obj) {
  var currentRegType = $('select[name="data[registration_type_code]"]').val()
  console.log('Reg Type ' + currentRegType)
  var currentServiceCode = obj.val()

  // Если у выбранной услуги есть дочерние услуги
  if (obj.prop('checked') == true) {
    // Показываем дочерние услуги
    $('#additionalServiceItems table tr[data-parent-service=\'' +
      currentServiceCode + '\']').removeClass('hidden')

  } else {
    // Скрываем дочерние услуги
    $('#additionalServiceItems table tr[data-parent-service=\'' +
      currentServiceCode + '\']').addClass('hidden')
    $('#additionalServiceItems table tr[data-parent-service=\'' +
      currentServiceCode + '\'] input[type=\'checkbox\']').prop('checked', false)
  }

}

function priceZero() {
  $('input[name="data[rpm_amount]"]').val(0)
  $('#OriginalPrice').val(0)
  $('input[name="data[extra_price]"]').val(0)
  $('input[name="data[price]"]').val(0)
}

/**
 *
 */
function calculateTotalAttachmentsValues() {
  var quentity = 0
  var weight = 0
  var price = 0
  var height = 0
  var width = 0
  var length = 0

  $.each($('#attachments table > tbody > tr > td:nth-child(2) input'),
    function (index, value) {
      if ($(this).val().length) {
        quentity += parseInt($(this).val())
      }
    })

  $.each($('#attachments table > tbody > tr > td:nth-child(3) input'),
    function (index, value) {
      if ($(this).val().length) {
        weight += parseInt($(this).val())
      }
    })

  $.each($('#attachments table > tbody > tr > td:nth-child(4) input'),
    function (index, value) {
      if ($(this).val().length) {
        price += parseFloat($(this).val())
      }
    })

  var CorrespondenceWeight = parseInt($('input[name="data[weight]"]').val())
  if (weight > CorrespondenceWeight) {
    $('.errorMessage p').text('Общий вес вложений не должен превышать вес отправления')
    $('.errorMessage').fadeIn(1000).delay(4000).fadeOut(1000)
  }

  $('#sumAttachmentsQuantity').text(quentity)
  $('#sumAttachmentsWeight').text(weight)
  $('#sumAttachmentsPrice').text(price.toFixed(2))
}

/**
 * Добавление строки в таблицу
 */
function addAttachmentRow() {
  var row = $('#attachments table tbody > tr').length
  var countryOfOrigin = $('#example-country-of-origin').html();

  countryOfOrigin = countryOfOrigin.replace('{name}', `data[attachments][${row}][country_of_origin]`);


  $('#attachments table tbody').append(
    '<tr>\n' +
    '    <td>\n' +
    '        <input class="form-control" type="text" name="data[attachments][' +
    row + '][description]" value="" placeholder="' + TRANSLATE.AttachmentName +
    '" />\n' +
    '    </td>\n' +
    '    <td>\n' +
    '        <input class="form-control" min="0" type="number" name="data[attachments][' +
    row + '][quantity]" value="" placeholder="0" />\n' +
    '    </td>\n' +
    '    <td>\n' +
    '        <input class="form-control" type="text" name="data[attachments][' +
    row + '][weight]" value="" placeholder="0.000" />\n' +
    '    </td>\n' +
    '    <td>\n' +
    '        <input class="form-control" type="text" name="data[attachments][' +
    row + '][price]" value="" placeholder="0.00" />\n' +
    '    </td>\n' +
    '    <td width="160" class="tn-ved-input-container">\n' +
    '        <input class="form-control tn-ved-code-input" type="text" name="data[attachments][' +
    row + '][tn_ved_group_code]" value="" placeholder="00000001" />\n' +
    '        <button onclick="TnVed.modalTnVedTree(this)" type="button" class="btn btn-sm btn-primary">+</button>\n' +
    '    </td>\n' +
      '<td>' + countryOfOrigin + '</td>' +
    '    <td>' +
    '       <div onclick="removeAttachmentRow($(this));" class="delete pull-right">&nbsp;</div>\n' +
    '   </td>\n' +
    '</tr>',
  )

    $('select[name="data[attachments][' + row + '][country_of_origin]"]').selectpicker();

  $('input[name=\'data[attachments][' + row + '][weight]\']').rules('add', {
    required: false,
    regx: /^(\d{1,4}|)$/,
    messages: {
      regx: 'Недопустимый формат',
    },
  })
  $('input[name=\'data[attachments][' + row + '][price]\']').rules('add', {
    required: false,
    regx: /^((\d{1,8})(\.\d{1,2})?|)$/,
    messages: {
      regx: 'Недопустимый формат',
    },
  })

  addValidateRuleAtChangeAttachmentsType($('input[name=\'data[attachments][' + row + '][length]\']'), /^(\d{1,3}|)$/)
  addValidateRuleAtChangeAttachmentsType($('input[name=\'data[attachments][' + row + '][width]\']'), /^(\d{1,3}|)$/)
  addValidateRuleAtChangeAttachmentsType($('input[name=\'data[attachments][' + row + '][height]\']'), /^(\d{1,3}|)$/)
  addValidateRuleAtChangeAttachmentsType($('input[name=\'data[attachments][' + row + '][tn_ved_group_code]\']'), /^(\d+|)$/)

  // $('input[name=\'data[attachments][' + row + '][description]\']').rules('add', {
  //   required: true,
  //   messages: {
  //     required: 'Поле обязательно для заполнения',
  //   },
  // })
}

/**
 * Удаление строки из таблицы
 * @param thiss
 */
function removeAttachmentRow(thiss) {
  $(thiss).closest('tr').remove()
  calculateTotalAttachmentsValues()
}

// Функция получения значения с весов
function getCorrWeight() {
  var oldWeight = $('#Weight').val()
  allowToSend = 0
  $.ajax({
    type: 'GET',
    url: WEIGHER_HOST,
    // url: '/bags/getCorrespondenceWeight',
    data: '',
    dateType: 'json',
    success: function (response) {
      var obj = jQuery.parseJSON(response)
      if (obj.success) {
        $('#WeightH3 small').attr('class', '').addClass('label label-success').text('Весы подключены')

        var weight = Math.round((parseFloat(obj.weight).toFixed(3)) * 1000)
        $('#Weight').val(weight)

        console.log('Oldw:' + oldWeight + ' Weight: ' + weight)
        // Если значение веса изменилось
        if (oldWeight != $('#Weight').val()) {
          // Пересчитаем цены которые зависят от веса
          $('#Weight').change()

          setTimeout(function () {
            $('#Weight').change()
          }, 1500)
        }
      } else if (obj == 'error') {
        $('#WeightH3 small').attr('class', '').addClass('label label-danger').text('Весы не подключены')
      }
      allowToSend = 1
    },
  })
}

var allowToSend = 1

$('#Weight').ready(function () {
  // Запускаем прослушивание весов
  scalesTimer = setInterval(function () {
    if (allowToSend == 1) {
      // console.log("start wegiht query");
      getCorrWeight()
    }
  }, 1500)
})

/**
 * Скрыть или показать данные отправления
 * обязательные для регистрируемой или експресс корреспонденции
 *
 * @param action string
 */
function departureDate(action) {
  if (!action.length) {
    action = 'show'
  }

  if (action == 'show') {
    $('.departure-data').removeClass('hidden')
    $('.departure-data .input').removeClass('hidden')
    // $('input[name=\'data[attachments][0][description]\']').rules('add', {
    //   required: true,
    //   messages: {
    //     required: 'Поле обязательно для заполнения',
    //   },
    // })
  }

  if (action == 'hide') {
    var hideDD = true
    // Скрываем все поля данных отправителя/получается
    $('.departure-data .input').each(function () {
      // Если поле не заполнено
      if (!$('input, textarea', $(this)).val()) {
        // Скрываем поле
        $(this).addClass('hidden')
      } else { // Если есть заполненные поля
        // Показываем поле если оно скрыто
        $(this).removeClass('hidden')
        // Отмечаем что блок с данными отправителя/получателя скрывать не нужно
        hideDD = false
      }
    })

    // Если отмеченно что блок с данными отправителя/получателя нужно скрыть
    if (hideDD) {
      // Скрываем блок с данными отправителя/получателя
      $('.departure-data').addClass('hidden')
    } else { // Если отмеченно что блок с данными отправителя/получателя скрывать не нужно
      // Показываем блок
      $('.departure-data').removeClass('hidden')
    }

    try {
      $('input[name=\'data[attachments][0][description]\']').rules('remove')
    } catch (e) {
      console.log(e)
    }
  }
}

function addPhoneNumber(element) {
  let phoneInput = document.querySelector('#phone-number-list > div.input:last-child').cloneNode(true);
  phoneInput.querySelector('input').value = null;
  $('#phone-number-list').append(phoneInput);
}

function changeCurrency() {
    let currency = $('#DestinationCountry option:selected').data('currency');

    $('#chosen-currency').text(currency);
    $('input[name="data[attachments_currency_code]"]').val(currency);
}

function toggleTax() {
    let country = $('#DestinationCountry option:selected').val()

    if (country === 'US') {
        $('#tax-block').removeClass('hide');
    } else {
        $('#tax-block').addClass('hide');
    }
}

async function calculateTax() {
    let btn = document.querySelector('#calculate-tax-button');
    btn.setAttribute('disabled', true);

    let countryCode = document.querySelector('#DestinationCountry option:checked').value;

    const fields = document.querySelectorAll('input[name^="data[attachments]"], select[name^="data[attachments]"]');
    const attachments = {};

    fields.forEach(field => {
        const name = field.getAttribute('name'); // например data[attachments][0][price]
        const value = field.value;

        const matches = name.match(/data\[attachments]\[(\d+)]\[(\w+)]/);
        if (matches) {
            const index = matches[1];
            const key = matches[2];

            if (!attachments[index]) attachments[index] = {};
            attachments[index][key] = value;
        }
    });

    const result = Object.values(attachments);

    let errors = result.some(item =>
        !item.description || !item.price || !item.country_of_origin
    );

    if (errors) {
        $('.errorMessage p').text('Please fill all attachment fields: Description, Price, Country of Origin.');
        $('.errorMessage').fadeIn(1000).delay(3000).fadeOut(1000)

        btn.removeAttribute('disabled');
        return;
    }

    const formData = new URLSearchParams();
    formData.append('country_code', countryCode);

    result.forEach((item, i) => {
        for (const key in item) {
            formData.append(`data[attachments][${i}][${key}]`, item[key]);
        }
    });

    try {
        const response = await fetch('/correspondence/calculateTax', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
                'X-Requested-With': 'XMLHttpRequest'
            },
            body: formData.toString()
        });

        btn.removeAttribute('disabled')

        const data = await response.json();

        document.querySelector('#customs-tax-input').value = data.tax_amount;
    } catch (err) {
        btn.removeAttribute('disabled')
        console.error('Ошибка при отправке:', err);
    }
}

/**
 * Валидация
 *
 * @param form
 * @returns {boolean|void|jQuery}
 */
function doValidate(form) {
  console.log('doValidate')
  form.find('.has-error').removeClass('has-error')
  form.find('label.error').remove()
  var RpmAmountPrice = parseFloat($('#RpmAmount').val())
  var totalPrice = parseFloat($('input[name="data[extra_price]"]').val()) +
    parseFloat($('#OriginalPrice').val()) - RpmAmountPrice
  if (totalPrice < 0) {
    totalPrice = 0
  }
  $('input#Price').val(totalPrice.toFixed(2))

  var options = {
    url: '/correspondence/validateform',
    type: 'POST',
    onValidationError: function (data) {
      var data = jQuery.parseJSON(data)
      for (error in data.error) {
        console.log(error)

        if (!$('*[name="data[' + error + ']"]').length) {
          $('.errorMessage p').text(data.error[error])
          $('.errorMessage').fadeIn(1000).delay(3000).fadeOut(1000)
        }

        var element = $('[name=\'data[' + error + ']\']', form)

        if ((element.attr('type') === 'radio')) {
          element.closest('ul').addClass('has-error')
          element.closest('ul').after(
            '<label for="' + error + '" class="error">' + data.error[error] +
            '</label>',
          )
        } else {
          element.parent().addClass('has-error')
          if (!element.next('label.error').length) {
            element.after(
              '<label for="' + error + '" class="error">' + data.error[error] +
              '</label>',
            )
          }

        }
      }
    },
    onValidationBefore: function (form) {

    },
    onValidationSuccess: function (data) {
      console.log(data)
      //this -- current form
      var data = jQuery.parseJSON(data)
      if (data.error == false) {
        if (form.valid()) {
          this.get(0).submit()
        }

      }
    },
  }

  return $(form).jqFormValidator(options)
}
