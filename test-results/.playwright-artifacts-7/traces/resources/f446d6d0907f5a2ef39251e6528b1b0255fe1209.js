$(document).ready(function () {

  $('.historyFilter .dividedRows h3').hover(function () {
    document.getElementById(
      'filter-image').style.backgroundImage = 'url(\'/img/filled-filter.png\')'
    document.getElementById('filter-image').style.cursor = 'hand'
  }, function () {
    document.getElementById('filter-image').style.cursor = 'hand'
    document.getElementById(
      'filter-image').style.backgroundImage = 'url(\'/img/empty-filter.png\')'
  })

  $('body').on('click', '.historyFilter .dividedRows h3', function () {
    if ($('.filters-content').hasClass('hide')) {
      $('.filters-content').removeClass('hide')
    }
    else {
      $('.filters-content').addClass('hide')
    }
  })

  $('#dateFrom').datepicker({
    format: 'dd.mm.yyyy',
    autoclose: true,
    daysOfWeekHighlighted: [0, 6],
    todayHighlight: true,
    weekStart: 1,
  }).attr('autocomplete', 'off')

  $('#dateTo').datepicker({
    format: 'dd.mm.yyyy',
    autoclose: true,
    daysOfWeekHighlighted: [0, 6],
    todayHighlight: true,
    weekStart: 1,
  }).attr('autocomplete', 'off')

  $('#clear-filters').click(function () {

    var frm = document.getElementById('filter-form')
    ClearForm(frm.id)
    frm.submit()
  })

  $('#countriesDestination').change(function () {
    var url = window.location.pathname.split('/')
    var controller = url[1]
    var country_code = $('#countriesDestination').val()
    $.ajax({
      type: 'post',
      url: '/bags/getAvailableIMPC',
      dataType: 'json',
      data: { country_code: country_code },
      success: function (response) {
        if (response.status == 'OK') {
          var jsonObj = $.parseJSON(response.result)
          UpdateIMPCList('select[name=\'impc_to_code\']', jsonObj)
        }
      },
      error: function (e) {
        console.log(e)
      },
    })
  })

  function UpdateIMPCList (itemSelector, optionsList) {

    var options = '<option value=\'\'>Офис назначения</option>'
    var optionPriorityGroup = '<optgroup label="Приоритетные направления">'
    var optionNonPriorityGroup = '<optgroup label="Остальные направления">'
    $.each(optionsList, function (index, value) {
      if (value.priority > 0) {
        optionPriorityGroup += '<option value=\'' + value.code +
          '\' data-subtext=\'' + value.code + '\'>' + value.name_12 +
          '</option>'
      }
      else {
        optionNonPriorityGroup += '<option value=\'' + value.code +
          '\' data-subtext=\'' + value.code + '\'>' + value.name_12 +
          '</option>'
      }
    })
    optionPriorityGroup += '</optgroup>'
    optionNonPriorityGroup += '</optgroup>'
    options += optionPriorityGroup + optionNonPriorityGroup

    $(itemSelector).html(options)
    $(itemSelector + ' option').eq(0).attr('selected', 'selected')
    $(itemSelector).selectpicker('refresh')
  }
})

function ClearForm (frmId) {
  // alert(frmId);
  var elm = $('#' + frmId + ' :input')
  console.log(elm.length)
  // return;
  for (var i = 0; i < elm.length; i++) {
    // console.log(elm[i]);
    switch (elm[i].type) {
      case 'text':
        elm[i].value = ''
        break
      case 'select-one':
        elm[i].selectedIndex = 0
        break
      case 'select-multiple':
        elm[i].selectedIndex = 0
        break
      case 'checkbox':
        elm[i].checked = false
        break
      case 'file':
        elm[i].value = ''
        break
      case 'hidden':
        elm[i].value = ''
        break
      case 'password':
        elm[i].value = ''
        break
      case 'radio':
        if (elm[i].defaultChecked == true) {
          elm[i].checked == true
        }
        break
      case 'textarea':
        elm[i].value = ''
        break
      case 'button':
        if ($(elm[i]).attr('data-id')) {
          // console.log($('select#'+$(elm[i]).attr("data-id"))[0]);
          var selectpicker = $('select#' + $(elm[i]).attr('data-id'))[0]
          // alert(selectpicker.id);
          $(selectpicker).val(0)
          $(selectpicker).selectpicker('refresh')
        }
    }
  }
  return false
}

/**
 *
 */
class Sorting {

  /**
   * @param obj
   */
  static change (obj) {
    var sortInput = obj.find('input[data-usage=sorting]')
    obj.removeClass('DESC')
    obj.removeClass('ASC')

    if (sortInput.val() == '') {
      sortInput.val('ASC')

      obj.addClass('ASC')
    }
    else if (sortInput.val() == 'ASC') {
      sortInput.val('DESC')
      obj.addClass('DESC')
    }
    else if (sortInput.val() == 'DESC') {
      sortInput.val('')
    }

    $('#sort-form').submit()
  }
}