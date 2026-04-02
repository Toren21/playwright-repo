var Observer = function () {
  this.handlers = []
}

Observer.prototype.subscribe = function (action, fn, scope) {

  this.handlers.forEach(function (item) {
    if (item.action == action && item.fn == fn) {
      return
    }
  })
  this.handlers.push({'action': action, 'fn': fn, 'scope': scope})
}

Observer.prototype.unsubscribe = function (action, fn) {

  this.handlers = this.handlers.filter(
    function (item) {
      if (item.action !== action || item.fn !== fn) {
        return item
      }
    },
  )
}

Observer.prototype.clearObservers = function () {
  this.handlers = []
}

Observer.prototype.trigger = function (action, o, thisObj) {

  this.handlers.forEach(function (item) {
    var i = item.fn

    if (item.action == action) {
      i.call(item.scope, o)
    }
  })
}

Observer.prototype.checkIfEmpty = function (value) {
  if (value === '' || value === 0 || value === null) {
    return true
  }
  return false
}

Observer.prototype.buildIMPCList = function (optionsList) {
  var options = ''
  var optionPriorityGroup = '<optgroup label="Приоритетные направления">'
  var optionNonPriorityGroup = '<optgroup label="Остальные направления">'
  $.each(optionsList, function (index, value) {
    if (value.bydefault == 1) {
      selected = 'selected=\'selected\''
    } else {
      selected = ''
    }

    if (value.priority > 0) {
      optionPriorityGroup += '<option ' + selected + ' value=\'' + value.code +
        '\' data-subtext=\'' + value.code + '\'>' + value.name_12 + '</option>'
    } else {
      optionNonPriorityGroup += '<option ' + selected + ' value=\'' +
        value.code + '\' data-subtext=\'' + value.code + '\'>' + value.name_12 +
        '</option>'
    }
  })
  optionPriorityGroup += '</optgroup>'
  optionNonPriorityGroup += '</optgroup>'
  options += optionPriorityGroup + optionNonPriorityGroup
  return options
}

Observer.prototype.buildLogisticsList = function (optionsList) {
  // var options = "<option value=''>-- Не выбрано --</option>";
  var options = ''
  var optionPriorityGroup = '<optgroup label="Приоритетные авиа-рейсы">'
  var optionNonPriorityGroup = '<optgroup label="Остальные авиа-рейсы">'
  $.each(optionsList, function (index, value) {
    if (value.bydefault == 1) {
      selected = 'selected=\'selected\''
    } else {
      selected = ''
    }

    if (value.priority > 0) {
      optionPriorityGroup += '<option ' + selected + ' value=\'' +
        value.logistic_code + '\'>' + value.logistic_code + ' ' + value.flights + ' (' +
        value.impc_to_code +
        ')' + '</option>'
    } else {
      optionNonPriorityGroup += '<option ' + selected + ' value=\'' +
        value.logistic_code + '\'>' + value.logistic_code + ': ' + value.flights + ' (' +
        value.impc_to_code +
        ')' + '</option>'
    }
  })
  optionPriorityGroup += '</optgroup>'
  optionNonPriorityGroup += '</optgroup>'
  options += optionPriorityGroup + optionNonPriorityGroup
  return options
}

var DispatchInfoObject = function () {
  this.init()
}

DispatchInfoObject.prototype = Object.create(Observer.prototype)
DispatchInfoObject.prototype.constructor = DispatchInfoObject

DispatchInfoObject.prototype.init = function () {
  this.dispatch_code = ''
  this.country_code = ''
  this.sent_date = ''
  this.impc_from_code = ''
  this.impc_to_code = ''
  this.category_code = ''
  this.priority = 1
  this.reservation = 0
  this.airpartner_code = ''
  this.logistic_code = ''
  this.weight = 0
  this.bags_count = 0
  this.bags_list = ''
  this.mailclass_code = ''
  this.bulk_mail = ''
  //this.agent_codes  = '';

  this.handlers = []

  var readonlyFields = [
    // 'sent_date',
    'category_code',
    'mailclass_code',
    'subclass_code',
    'country_code',
    'impc_to_code',
    'reserve',
  ]

  $.each(readonlyFields, function (index, value) {
    if ($('*[name=\'data[' + value + ']\'][type=hidden]').length) {
      $('*[name=\'data[' + value + ']\'][type=hidden]').remove()
    }
    $('*[name=\'data[' + value + ']\'][disabled]').removeAttr('disabled')

  })

  $('.selectpicker').selectpicker('refresh')

  $('#dispatchReserve').removeAttr('checked')

}

DispatchInfoObject.prototype.edit = function (dispatchData) {
  var dispatchInfo = this

  dispatchInfo.init()

  $('select[name=\'data[priority]\']').val(dispatchData.priority).selectpicker('refresh')

  $('select[name=\'data[agent_code]\']').val(dispatchData.agent_code)
  $('select[name=\'data[agent_customer_code]\']').val(dispatchData.agent_customer_code)

  dispatchInfo.setDispatchId(dispatchData.dispatch_code)
  $('input[name=\'data[dispatch_code]\']').val(dispatchData.dispatch_code)

  dispatchInfo.setCountryCode(dispatchData.country_code)
  $('select[name=\'data[country_code]\']').val(dispatchData.country_code)
  $('select[name=\'data[country_code]\']').selectpicker('refresh')

  dispatchInfo.setSentDate(dispatchData.sent_date)
  $('input[name=\'data[sent_date]\']').val(dispatchData.sent_date)

  dispatchInfo.setIMPCFrom(dispatchData.impc_from_code)
  $('input[name=\'data[impc_from_code]\']').val(dispatchData.impc_from_code)

  $('input[name=\'data[bulk_mail]\'][value=\'' + dispatchData.bulk_mail +
    '\']').prop('checked', true)

  dispatchInfo.setIMPCTo(dispatchData.impc_to_code)
  $('select[name=\'data[impc_to_code]\']').val(dispatchData.impc_to_code)
  $('select[name=\'data[impc_to_code]\']').selectpicker('refresh')

  dispatchInfo.processMailSubCategories(dispatchData.subclassList)
  $('#subclass_code').val(dispatchData.subclass_code)
  $('#subclass_code').selectpicker('refresh')

  dispatchInfo.processIMPCList(dispatchData.impcList)
  $('#impc_to').val($('#impc_to option[value=' + dispatchData.impc_to_code + ']').val())
  $('#impc_to').selectpicker('refresh')
  dispatchInfo.processLogisticsList(dispatchData.logisticList)
  $('#logistic').val($('#logistic option[value=' + dispatchData.logistic_code + ']').val())
  this.setLogistic(dispatchData.logistic_code);
  $('#mailclass_code').val(dispatchData.mailclass_code)
  $('#mailclass_code').selectpicker('refresh')

  $('#logistic').selectpicker('refresh')
  dispatchInfo.setMailCategory(dispatchData.category_code)

  dispatchInfo.processMailCategoriesList(dispatchData.mailCategories)

  $('#mail_category').val($('#mail_category option[value=' + dispatchData.category_code + ']').val())
  $('#mail_category').selectpicker('refresh')

  dispatchInfo.setPriority(dispatchData.priority)
  $('input[value=' + dispatchData.priority + ']').attr('checked', 'checked')

  dispatchInfo.setAirpartnerId(dispatchData.airpartner_code)
  $('input[name="data[airpartner_code]"]').val(dispatchData.airpartner_code)
  $('#airpartner').html(dispatchData.airpartner_name)

  dispatchInfo.processBagsList(dispatchData.bags)

  $('#agent_code').val(dispatchData.agent_code)
  $('select[name=\'data[agent_code]\']').data('agent_code', dispatchData.agent_code)
  $('#agent_code').selectpicker('refresh')

  $('input[name="data[weight]"]').val(Math.round(dispatchData.weight))
  $('#weight').html(Math.round(dispatchData.weight))

  $('input[name="data[bags_count]"]').val(dispatchData.bags_count)
  $('#count').html(dispatchData.bags_count)

  if (dispatchData.bulk_mail.length && dispatchData.bulk_mail == 1) {
    $('#bulkMail').attr('checked', 'checked')
    $('#bulkMail').bootstrapToggle('on')
  }

  if (dispatchData.reserve.length && dispatchData.reserve == 1) {
    $('#dispatchReserve').attr('checked', 'checked')
    $('#dispatchReserve').bootstrapToggle('on')

    var readonlyFields = [
      // 'sent_date',
      'category_code',
      'mailclass_code',
      'subclass_code',
      'country_code',
      'impc_to_code',
      'reserve',
    ]

    $.each(readonlyFields, function (index, value) {
      var elementVal = $('*[name=\'data[' + value + ']\']').val()
      $('*[name=\'data[' + value + ']\']').attr('disabled', true)
      $('*[name=\'data[' + value + ']\']').after(
        '<input type="hidden" value="' + elementVal + '" name="data[' + value +
        ']" />',
      )
    })

    $('.selectpicker').selectpicker('refresh')

  } else {
    var readonlyFields = [
      // 'sent_date',
      'category_code',
      'mailclass_code',
      'subclass_code',
      'country_code',
      'impc_to_code',
      'reserve',
    ]

    $.each(readonlyFields, function (index, value) {
      if ($('*[name=\'data[' + value + ']\'][type=hidden]').length) {
        $('*[name=\'data[' + value + ']\'][type=hidden]').remove()
      }
      $('*[name=\'data[' + value + ']\'][disabled]').removeAttr('disabled')

    })

    $('.selectpicker').selectpicker('refresh')

    $('#dispatchReserve').removeAttr('checked')
    $('#dispatchReserve').bootstrapToggle('off')
  }

  $('.formTitle').text(TRANSLATE.EditTitle)

  return
}

DispatchInfoObject.prototype.isObject = function (a) {
  return (!!a) && (a.constructor === Object)
}

DispatchInfoObject.prototype.setDispatchId = function (id) {
  this.dispatch_code = id
}

DispatchInfoObject.prototype.setCountryCode = function (country_code) {
  this.country_code = country_code
}

DispatchInfoObject.prototype.setSentDate = function (sent_date) {
  this.sent_date = sent_date
}

DispatchInfoObject.prototype.setIMPCFrom = function (impc_from_code) {
  this.impc_from_code = impc_from_code
}

DispatchInfoObject.prototype.setIMPCTo = function (impc_to_code) {
  this.impc_to_code = impc_to_code
}

DispatchInfoObject.prototype.resetIMPCTo = function () {
  this.impc_to_code = ''
}

DispatchInfoObject.prototype.setMailCategory = function (category_code) {
  this.category_code = category_code
}

DispatchInfoObject.prototype.resetMailCategory = function () {
  this.category_code = ''
  $('select[name="data[category_code]"]').html('<option value=\'\'>-- Не выбрано --</option>')
  $('select[name="data[category_code]"]').selectpicker('refresh')
}

DispatchInfoObject.prototype.setPriority = function (priority) {
  this.priority = priority
}

DispatchInfoObject.prototype.setReservation = function (flag) {
    this.reservation = flag

    if (flag) {
        $('#dispatchReserve').attr('checked', 'checked')
        $('#dispatchReserve').bootstrapToggle('on')
    } else {
        $('#dispatchReserve').bootstrapToggle('off')
        $('#dispatchReserve').removeAttr('checked')
    }
}

DispatchInfoObject.prototype.setAirpartnerId = function (airpartner_code) {
  this.airpartner_code = airpartner_code
}

DispatchInfoObject.prototype.resetAirpartnerId = function () {
  this.airpartner_code = ''
  $('input[name="data[airpartner_code]"]').val('')
  $('#airpartner').html('Авиа-рейс не выбран')
}

DispatchInfoObject.prototype.resetMailClassSubCategory = function () {
  this.subclass_code = ''
  $('select[name="data[subclass_code]"]').html('<option value=\'\'>-- Не выбрано --</option>')
  $('select[name="data[subclass_code]"]').selectpicker('refresh')
}

DispatchInfoObject.prototype.setLogistic = function (logistic_code) {
  this.logistic_code = logistic_code
}

DispatchInfoObject.prototype.setMailclass = function (mailclass_code) {
  this.mailclass_code = mailclass_code
}

DispatchInfoObject.prototype.resetLogistic = function () {
  this.logistic_code = ''
  $('select[name="data[logistic_code]"]').html('<option value=\'\'>-- Не выбрано --</option>')
  $('select[name="data[logistic_code]"]').selectpicker('refresh')
}

DispatchInfoObject.prototype.setWeight = function (weight) {
  this.weight = weight
}

DispatchInfoObject.prototype.resetWeight = function () {
  this.weight = 0
  $('input[name="data[weight]"]').val('0')
  $('#weight').html(0)
}

DispatchInfoObject.prototype.setBagsCount = function (bags_count) {
  this.bags_count = bags_count
}

DispatchInfoObject.prototype.resetBagsCount = function () {
  this.bags_count = 0
  $('input[name="data[bags_count]"]').val('0')
  $('#count').html(0)
}

DispatchInfoObject.prototype.setBagsList = function (bags_list) {
  this.bags_list = bags_list
}

DispatchInfoObject.prototype.resetBagsList = function () {
  this.bags_list = ''
  this.resetWeight()
  this.resetBagsCount()
  $('#all_bags').multiSelect('destroy')
  $('#all_bags').html('')
  $('#bags_select').hide()
  $('#all_bags').multiSelect('destroy')
}

DispatchInfoObject.prototype.watchedItemsList = function () {
  var selectors = [
    {item: 'dispatch_code', selector: 'input[name=\'data[dispatch_code]\']'},
    {item: 'country_code', selector: 'select[name=\'data[country_code]\']'},
    {item: 'sent_date', selector: 'input[name=\'data[sent_date]\']'},
    {
      item: 'impc_from_code',
      selector: 'input[name=\'data[impc_from_code]\']',
    },
    {item: 'impc_to_code', selector: 'select[name=\'data[impc_to_code]\']'},
    {item: 'category_code', selector: 'select[name=\'data[category_code]\']'},
    {item: 'priority', selector: 'input[name=\'data[priority]\']'},
    {
      item: 'airpartner_code',
      selector: 'input[name=\'data[airpartner_code]\']',
    },
    {item: 'logistic_code', selector: 'select[name=\'data[logistic_code]\']'},
    {
      item: 'mailclass_code',
      selector: 'select[name=\'data[mailclass_code]\']',
    },
    {item: 'weight', selector: 'input[name=\'data[weight]\']'},
    {item: 'bags_count', selector: 'input[name=\'data[bags_count]\']'},
    {
      item: 'dispatch_number',
      selector: 'input[name=\'data[dispatch_number]\']',
    },
    {item: 'bags_list', selector: 'input[name=\'data[bags]\']'},
    {item: 'subclass_code', selector: 'select[name=\'data[subclass_code]\']'},
    {
      item: 'bulk_mail',
      selector: 'input[name=\'data[bulk_mail]\']:checked',
    },
    //{item: "agent_codes",       selector
    // :"select[name='data[agent_codes][]']"},
  ]
  return selectors
}

DispatchInfoObject.prototype.renewFormData = function (form, caller) {
  var dispatchObject = this
  $(dispatchObject.watchedItemsList()).each(function (index, item) {
    dispatchObject[item.item] = $(item.selector, form).val()
  })

  if (caller.name == 'data[subclass_code]') {
    this.resetBagsList()
    this.loadDispatchFormOptions(caller.name)
  }

  if (caller.name == 'data[category_code]') {

    if ($('select[name=\'data[country_code]\']').val().length) {
      //this.resetMailCategory();
      this.resetLogistic()
      this.resetAirpartnerId()
      this.resetBagsList()
      this.loadDispatchFormOptions('data[country_code]')
    }
  }

  if (caller.name == 'data[country_code]') {
    //this.resetMailCategory();
    this.resetLogistic()
    this.resetAirpartnerId()
    this.resetBagsList()
    this.loadDispatchFormOptions(caller.name)
  }

  if (caller.name == 'data[impc_to_code]') {
    //this.resetMailCategory();
    this.resetLogistic()
    this.resetAirpartnerId()
    this.resetBagsList()
    this.loadDispatchFormOptions(caller.name)
  }

  if (caller.name == 'data[logistic_code]') {
    this.resetAirpartnerId()
    this.loadDispatchFormOptions(caller.name)
  }

  if (caller.name == 'data[mailclass_code]') {
    this.resetMailClassSubCategory()
    this.resetIMPCTo()
    this.resetLogistic()
    this.resetBagsList()
    this.loadDispatchFormOptions(caller.name)

    if ($('select[name=\'data[country_code]\']').val().length) {
      this.resetLogistic()
      this.resetAirpartnerId()
      this.resetBagsList()
      this.loadDispatchFormOptions('data[country_code]')
    }
  }

  if (caller.id == 'getAvailableBags') {
    this.resetBagsList()
    this.loadDispatchFormOptions(caller.id)
  }
  
}

DispatchInfoObject.prototype.loadDispatchFormOptions = function (callerName) {
  var dispatchObject = this
  dispatchObject.subclass_code = $('#subclass_code').val()

  if ($('select[name=\'data[agent_code]\']').length) {
    dispatchObject.agent_code = $('select[name=\'data[agent_code]\']').val()
  }
  var data = JSON.stringify(JSON.decycle(dispatchObject))

  $.ajax({
    type: 'post',
    url: '/dispatches/getDispatchFormOptions',
    data: {dispatchData: data, caller: callerName},
    dataType: 'json',
    success: function (response) {
      return dispatchObject.loadDispatchFormOptionsSuccess(response,
        dispatchObject)
    },
    error: function (e) {
      dispatchObject.loadDispatchFormOptionsError
    },
  })
}

DispatchInfoObject.prototype.loadDispatchFormOptionsSuccess = function (
  response, dispatchObject) {
  if (response.status === 'Success') {
    try {
      var data = $.parseJSON(response.result)
      if (data.impc_offices) {
        // $("#impc_to").change();
        dispatchObject.resetBagsList()
        dispatchObject.processIMPCList(data.impc_offices)
      }

      if (data.mail_categories) {
        $('#logistic').change()
        dispatchObject.processMailCategoriesList(data.mail_categories)
      }
      if (data.logistics) {
        dispatchObject.resetBagsList()
        dispatchObject.processLogisticsList(data.logistics)
        $('#getAvailableBags').click()

      }
      if (data.airpartner) {
        $('#category_code').change()
        dispatchObject.processAirpartner(data.airpartner)
      }
      if (data.bags) {
        dispatchObject.processBagsList(data.bags)
      }
      if (data.mailclass_code) {
        $('#subclass_code').change()
        dispatchObject.resetBagsList()
        dispatchObject.processMailSubCategories(data.mailclass_code)
      }
    } catch (ex) {
      $('.errorMessage p').text('Мешки не найдены. Сформируйте мешки.')
      $('.errorMessage').fadeIn(1000).delay(2000).fadeOut(1000)
    }
  } else {
    $('.errorMessage p').text('Ошибка при получении данных с сервера.')
    $('.errorMessage').fadeIn(1000).delay(2000).fadeOut(1000)
  }
}

DispatchInfoObject.prototype.processMailSubCategories = function (optionsList) {
  var options = '<option value=\'\'>-- Не выбрано --</option>'
  var optionPriorityGroup = '<optgroup label="Приоритетные">'
  var optionNonPriorityGroup = '<optgroup label="Остальные">'
  $.each(optionsList, function (index, value) {
    if (value.priority > 0) {
      optionPriorityGroup += '<option value=\'' + value.code +
        '\' data-subtext=\'' + value.code + '\'>' + value.description +
        '</option>'
    } else {
      optionNonPriorityGroup += '<option value=\'' + value.code +
        '\' data-subtext=\'' + value.code + '\'>' + value.description +
        '</option>'
    }
  })
  optionPriorityGroup += '</optgroup>'
  optionNonPriorityGroup += '</optgroup>'
  options += optionPriorityGroup + optionNonPriorityGroup

  $('select[name=\'data[subclass_code]\']').html(options)

  // if (this.subclass_code != '') {
  $('select[name=\'data[subclass_code]\']').val(this.subclass_code)
  // }

  // if ( this.subclass_code === null || this.subclass_code == '' ||
  // this.subclass_code == 0 ||
  // $("select[name='data[subclass_code]']").val()==''){
  if (this.checkIfEmpty(this.subclass_code) ||
    this.checkIfEmpty($('select[name=\'data[subclass_code]\']').val())) {
    const defaultCode = $('select[name="data[subclass_code]"]').data('default-code');
    if ($('select[name="data[subclass_code]"] option[value=\''+ defaultCode + '\']').length) {
      $('select[name="data[subclass_code]"]').val(defaultCode).selectpicker('refresh')
    } else {
      $('select[name=\'data[subclass_code]\'] option').eq(1).attr('selected', 'selected')
    }
  }

  $('select[name=\'data[subclass_code]\']').selectpicker('refresh')
  //$("select[name='data[impc_to_code]']").change();

}

DispatchInfoObject.prototype.processIMPCList = function (optionsList) {

  var selectObject = $('select[name=\'data[impc_to_code]\']')
  selectObject.html(this.buildIMPCList(optionsList))
  selectObject.selectpicker('refresh')

  if (!this.checkIfEmpty(this.impc_to_code)) {
    selectObject.val(this.impc_to_code)
  } else if (this.checkIfEmpty(selectObject.val())) {
    $('select[name=\'data[impc_to_code]\'] option').eq(1).attr('selected', 'selected')
  }

  $('select[name=\'data[impc_to_code]\']').selectpicker('refresh').change()

}

DispatchInfoObject.prototype.loadDispatchFormOptionsError = function (response) {
  $('.errorMessage p').text('Произошла ошибка сервера при попытки найти мешки')
  $('.errorMessage').fadeIn(1000).delay(2000).fadeOut(1000)
}

DispatchInfoObject.prototype.processMailCategoriesList = function (optionsList) {

  var options = '<option value=\'\'>-- Не выбрано --</option>'
  // var options = "";
  $.each(optionsList, function (index, value) {
    options += '<option value=\'' + value.name + '\'>' + value.description +
      '</option>'
  })
  $('select[name=\'data[category_code]\']').html(options)
  $('select[name=\'data[category_code]\']').val($('select[name=\'data[category_code]\'] option').eq(1).val())
  $('#mail_category').selectpicker('refresh')
}

DispatchInfoObject.prototype.processLogisticsList = function (optionsList) {
  var selectObject = $('select[name=\'data[logistic_code]\']')
  selectObject.html(this.buildLogisticsList(optionsList))

  if (!this.checkIfEmpty(this.logistic_code)) {
    selectObject.val(this.logistic_code)
  } else if (this.checkIfEmpty(selectObject.val())) {
    $('select[name=\'data[logistic_code]\'] option').eq(1).attr('selected', 'selected')
  }

  // selectObject.val($("select[name='data[logistic_code]']
  // option").eq(1).val());
  $('select[name="data[logistic_code]"]').selectpicker('refresh')
  $('#logistic').change()
}

DispatchInfoObject.prototype.processAirpartner = function (airpartner) {
  if (airpartner[0] != undefined) {
    $('input[name="data[airpartner_code]"]').val(airpartner[0]['airpartner_code'])
    $('#airpartner').html(airpartner[0]['name'])
  }
}

DispatchInfoObject.prototype.processBagsList = function (bags) {
  var options = ''
  var counter = 0

  if (bags.available) {
    $.each(bags.available, function (index, value) {
      options += '<option name=\'' + value.weight + '\' value=\'' +
        value.bag_code + '\'>#' + (value.bag_code) + '</option>'
      counter++
    })
  }

  if (bags.inside) {
    $.each(bags.inside, function (index, value) {
      options += '<option selected=\'selected\' name=\'' + value.weight +
        '\' value=\'' + value.bag_code + '\'>#' + (value.bag_code) + '</option>'
      counter++
    })
  }

  if (counter > 0) {
    $('#all_bags').multiSelect('destroy')
    $('#all_bags').html(options)
    $('#bags_select').show()
    $('#bags_select_buttons').show()

    $('#all_bags').multiSelect({
      selectableHeader: '<h3 class=\'ms-header\'>' + TRANSLATE.InQueue +
        '</h3>',
      selectionHeader: '<h3 class=\'ms-header\'>' + TRANSLATE.AddedInDispatch +
        '</h3>',
    })

  } else {
    $('#all_bags').multiSelect('destroy')
    $('#all_bags').html('')
  }
}

var dispatchInfo = new DispatchInfoObject()

$(document).ready(function () {

  var dispatchForm = $('#dispatch')

  $(document).on('click', '.close[data-dismiss="modal"]', function () {
    $('#dispatch select').val('default')
    $('#dispatch select.multiple').val([])
    $('#dispatch .selectpicker').selectpicker('refresh')
  })

  $('select[name=\'data[country_code]\']', dispatchForm).change(function () {
    dispatchInfo.renewFormData(dispatchForm, this)
  })
  $('select[name=\'data[impc_to_code]\']', dispatchForm).change(function () {
    dispatchInfo.renewFormData(dispatchForm, this)
  })
  $('select[name=\'data[logistic_code]\']', dispatchForm).change(function () {
    dispatchInfo.renewFormData(dispatchForm, this)
  })

  $('select[name=\'data[agent_code]\']', dispatchForm).change(function () {
    dispatchInfo.renewFormData(dispatchForm, this)
  })

  $('select[name=\'data[mailclass_code]\']', dispatchForm).change(function () {
    dispatchInfo.renewFormData(dispatchForm, this)
  })

  $('select[name=\'data[category_code]\']', dispatchForm).change(function () {
    dispatchInfo.renewFormData(dispatchForm, this)
  })

  $('select[name=\'data[subclass_code]\']', dispatchForm).change(function () {
    dispatchInfo.renewFormData(dispatchForm, this)
  })
  $('#getAvailableBags', dispatchForm).click(function () {
    dispatchForm.append(
      '<input type=\'hidden\' name=\'data[validateType]\' value=\'getBags\'/>')
    dispatchInfo.renewFormData(dispatchForm, this)
    dispatchForm.find('input[name=\'data[validateType]\']').remove()

    return false
  })

  $(document).on('click', '.editDispatch', function () {
    $('.loader_background').show()
    var dispatchId = $(this).attr('id')
    initForm()

    $.ajax({
      type: 'post',
      url: '/dispatches/edit/' + dispatchId,
      dataType: 'json',
      success: function (response) {
        if (response.status == 'OK') {
          var jsonObj = response.result
          dispatchInfo.edit(jsonObj)

        } else {
          $('.errorMessage p').text('Вы пытаетесь изменить не существующую запись')
          $('.errorMessage').fadeIn(1000).delay(2000).fadeOut(1000)
        }
      },
      error: function (e) {
        // show error message
        $('.errorMessage p').text('Произошла ошибка при попытки получить данные с сервера')
        $('.errorMessage').fadeIn(1000).delay(2000).fadeOut(1000)
      },
      complete: function () {

        $('#dispatchPopup').modal('show')
        $('.loader_background').hide()
      },
    })

  })

  // delete bag
  $(document).on('click', '.deleteDispatch', function () {
    var dispatchId = $(this).attr('id')
    var message = 'Вы действительно хотите удалить депешу?'
    var details = 'После выполнения данного действия депеша больше не будет доступна к изменению.'
    $('#confirmPopup').fadeIn(200)
    customDialog('Удалить депешу', message, details,
      function () {
        $('.loader_background').show()
        window.location = '/dispatches/delete/' + dispatchId
      },
      function () {
        return false
      },
    )
  })

  // dispatch unpack
  $(document).on('click', '.dispatchUnpack', function () {
    var dispatchCode = $(this).attr('data-code')
    var message = 'Вы действительно хотите вернуть в работу эту депешу?'
    var details = 'После выполнения данного действия депеша и ее содержимое будет доступно к изменению.'
    $('#confirmPopup').modal('show')
    customDialog('Вернуть в работу депешу', message, details,
      function () {
        $('.loader_background').show()
        window.location = '/dispatches/unpackDispatch/' + dispatchCode
      },
      function () {
        return false
      },
    )
  })
    

  //dispatch pack
  $(document).on('click', '.dispatchPack', function () {
    let dispatchCode = $(this).attr('data-code')
    let message = 'Вы действительно хотите закрыть эту депешу?'
    let details = 'После выполнения данного действия депеша и ее содержимое не будет доступно к изменению.'
    $('#confirmPopup').modal('show')
    customDialog('Закрыть депешу', message, details,
      function () {
          popupInPopup(
              "Создать консигнацию для депеши",
              "Хотите ли вы создать консигнацию для депеши?",
                "",
              function () {
                  validatePack(dispatchCode).then(isValid => {
                      if (isValid) {
                          $('.loader_background').show()
                          window.location = '/dispatches/packDispatch/' + dispatchCode + "?shouldCreateConsignment=1"
                      } else {
                          showFlightBookingPopup(dispatchCode);
                      }
                  })
              },
              function () {
                  validatePack(dispatchCode).then(isValid => {
                      if (isValid) {
                          $('.loader_background').show()
                          window.location = '/dispatches/packDispatch/' + dispatchCode
                      } else {
                          showFlightBookingPopup(dispatchCode);
                      }
                  })
              }

          )
      },
      function () {
        return false
      }, false
    )
  })

 function popupInPopup(title, message, details, okCallback, cancelCallback) {
     $('.blue_headl span').text(title)
     $('#confirmPopup .confirm-content').text(message)
     $('#confirmPopup .confirm-content.small').text(details)
     $('#confirmPopup #btnConfirm').unbind()
     $('#confirmPopup #btnCancel').unbind()

     $('#confirmPopup #btnConfirm').on('click', function () {
         okCallback()
     })
     $('#confirmPopup #btnCancel').on('click', function () {
         cancelCallback()
     })
 }

  function showFlightBookingPopup(dispatchCode) {
    let formData = new FormData();
    formData.append('data[dispatch_code]', dispatchCode);

    fetch('/dispatches/flightBookingForm', {
      method: 'POST',
      body: formData
    }).then(response => response.text()).then((response) => {
      $('body').append(response);
      $('#flight-booking-modal').modal('show')
      $('.selectpicker', $('#flight-booking-modal')).selectpicker('render')
    });
  }

  async function validatePack(dispatchCode) {
    let formData = new FormData();
    formData.append('data[dispatch_code]', dispatchCode);
    formData.append('data[validateType]', 'pack');

    return await fetch('/dispatches/validateForm', {
      method: 'POST',
      body: formData
    }).then(response => response.json()).then((response) => {
      return !Object.keys(response.error).length;
    }).catch(
      () => {
        alert('Validation Error');
      }
    );
  }

  $(document).on('click', '#closeDispatchView, div.close#closeModal', function () {
    $('#dispatchView').modal('toggle')
  })

  $(document).on('click', '.viewDispatch', function () {
    $('.loader_background').show()

    $('#formContainer').html()

    var code = $(this).attr('data-dispatch-code')
    $.ajax({
      type: 'post',
      url: '/dispatches_history/getDispatch',
      data: {code: code},
      success: function (response) {
        if (response != '') {
          $('#formContainer').html(response)
          $('.loader_background').hide()

          $('#dispatchView').modal('show')
        }
      },
      error: function (e) {
        console.log(e)
      },
    })
  })

  // ==========================================
  //  Popup
  // ==========================================
  // open popup

  $('#addDispatch').click(function () {
    initForm()
    dispatchInfo.init()
    $('#dispatchPopup').modal('show')
    $('select[name="data[country_code]"]', $('#dispatchPopup')).focus()
    $('.formTitle').text(TRANSLATE.AddTitle)
    const defaultCategoryCode = $('#dispatchPopup select[name="data[category_code]"]').data('default-code')
    $('#dispatchPopup select[name="data[category_code]"]').val(defaultCategoryCode).selectpicker('refresh')
    $('#dispatchPopup select[name="data[mailclass_code]"]').val('U').selectpicker('refresh').change()
    dispatchInfo.setReservation($('#dispatchReserve').data('default-reservation'))
  })

  // close add popup

  $(document).on('click', '.close[data-dismiss=modal]', function () {
    $('#dispatch')[0].reset()
    $('#dispatchPopup').modal('hide')
    $('.loader_background').hide()
  })

  $(document).on('click', '#deselect-all', function () {
    $('#all_bags').multiSelect('deselect_all')
    return false
  })

  $(document).on('click', '#select-all', function () {
    $('#all_bags').multiSelect('select_all')
    return false
  })

  $('input[name=\'data[sent_date]\']', dispatchForm).datepicker({
    format: 'yyyy-mm-dd',
    vertical: 'bottom',
    autoclose: true,
    daysOfWeekHighlighted: [0, 6],
    todayHighlight: true,
    weekStart: 1,
    defaultDate: new Date(),
  })

  function initForm() {

    $('#dispatchReserve').removeAttr('checked')
    $('#dispatchReserve').bootstrapToggle('off')
    $('input[name="data[dispatch_code]"]').val('')
    // alert($('input[name="data[dispatch_code]"]').val());
    $('#country', dispatchForm).removeAttr('disabled')
    $('#country', dispatchForm).val($('#country option:first').val())
    $('#country', dispatchForm).selectpicker('refresh')

    $('#impc_to', dispatchForm).html('<option value=\'\' class=\'\'>-- Не выбрано --</option>')

    $('#impc_to').selectpicker('refresh')

    $('#mail_category').selectpicker('refresh')

    $('#logistic', dispatchForm).html('<option value=\'\' class=\'\'>-- Не выбрано --</option>')
    $('#logistic').selectpicker('refresh')

    $('input[name="data[airpartner_code]"]', dispatchForm).val('KEPBK2')
    $('#airpartner', dispatchForm).html('Aeroflot - Russian Airlines')
    var m = new Date()
    var dateString = m.getFullYear() + '-' +
      ('0' + (m.getMonth() + 1)).slice(-2) + '-' +
      ('0' + m.getDate()).slice(-2)
    $('input[name="data[sent_date]"]', dispatchForm).val(dateString)

    $('#weight', dispatchForm).html('0')
    $('input[name="data[weight]"]', dispatchForm).val('0')
    $('#weight_dispatch', dispatchForm).html('0')

    $('#count', dispatchForm).html('0')
    $('input[name="data[bags_count]"]', dispatchForm).val('0')
    $('#bags_count', dispatchForm).html('0')

    $('#all_bags').multiSelect('destroy')
    $('#bags_select').hide()

    $('select[name="data[country_code]"]', dispatchForm).focus()
  }

})

$(document).on('change', 'input, select', function () {

  $(this).closest('.has-error').find('label.error').remove()
  $(this).closest('.has-error').removeClass('has-error')
  if ($(this).hasClass('selectpicker')) {
    $(this).closest('.has-error').find('label.error').remove()
    $(this).closest('.has-error').removeClass('has-error')
    const value = $(this).val();
    if (value !== '') {
      $(`.selectpicker option[value=${value}]`).prop('selected', true)
    } else {
      $(`.selectpicker option[class=bs-title-option]`).prop('selected', true)
    }

    $('.selectpicker').selectpicker('refresh');
  }

})


function doValidate(form, loadbags) {
  $('[class~=\'has-error\']', form).removeClass('has-error')
  var options = {
    url: '/dispatches/validateForm',
    type: 'POST',
    errorClass: 'has-error',
    onValidationError: function (data) {
      $('.loader_background').hide()
      var data = jQuery.parseJSON(data)
      $('.dropdown-toggle').removeClass('bs-placeholder btn-danger')
      $('.dropdown-toggle').addClass('btn-default')
      $('.form-group').removeClass('has-error')
      for (err in data.error) {

        let element = $('[name=\'data[' + err + ']\']')

        if (element.attr('type') === 'radio') {
          element.closest('ul').addClass('has-error')
          element.closest('ul').after(
            '<label for="' + err + '" class="error">' + data.error[err] +
            '</label>',
          )
        } else {
          element.parent('div').addClass('has-error')
          element.parent('div').append('<label for=\'data[' + err + ']\' class=\'error\'>' +
            data.error[err] + '</label>')
          element.closest('.form-group').addClass('has-error')
          element.closest('.form-group').append('<label for=\'data[' + err + ']\' class=\'error\'>' +
            data.error[err] + '</label>')
        }
      }
      for (errD in data.errorDetails) {
        $('.errorMessage p').text(data.errorDetails[errD])
        $('.errorMessage').fadeIn(1000).delay(3000).fadeOut(1000)
      }

    },
    onValidationBefore: function (form) {
      $('.loader_background').show()
      $('.has-error').removeClass('has-error')
      $('label.error').remove()

    },
    onValidationSuccess: function (data) {
      //this -- current form
      $('.loader_background').show()
      if (typeof (loadbags) == 'undefined') {
        $('.loader_background').show()
        form.submit()
      }
      $('input.mainButton[type=submit]').removeAttr('disable')
    },
  }

  return $(form).jqFormValidator(options)
}

function addOption(id, value) {
  var option = document.createElement('option')
  option.text = value
  document.getElementById(id).add(option)
}

/**
 * @param form
 */
function doAction(form) {
  var action = form.find('select[name=action]').val()
  if (typeof (action) == 'undefined' || !action.length) {
    return false
  }
  if (!form.find('input[type=checkbox].mark:checked').length) {
    return false
  }
  var url
  var message = ''
  var tab = 'tab1'
  switch (action) {
    case 'pack' :
      url = '/dispatches/packall'
      tab = 'tab2'
      message = TRANSLATE.PackAllConfirm
      break
    case 'unpack' :
      url = '/dispatches/unpackall'
      tab = 'tab1'
      message = TRANSLATE.UnpackAllConfirm
      break
    case 'delete' :
      url = '/dispatches/deleteall'
      tab = form.parent().attr('id')
      message = TRANSLATE.DeleteAllConfirm
      break
    default:
      ''
  }

  $('#confirmPopup').modal('show')
  customDialog('Уверены?', message, '',
    function () {
      $('.loader_background').show()
      $.ajax({
        type: 'post',
        url: url,
        data: form.serialize(),
        success: function (response) {
          var data = JSON.parse(response)
          if (data.result == 'Success') {
            document.location.href = '/dispatches' + tab
            document.location.reload()
          } else {
            $('.errorMessage p').text('Произошла ошибка.' + data.result.resultCode)
            $('.errorMessage').fadeIn(1000).delay(2000).fadeOut(1000)
          }
        },
        error: function (e) {
          console.log(e)
        },
        complete: function () {

        },
      })
    },
    function () {
      return false
    },
  )
}
