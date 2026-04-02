$(document).ready(function () {

  //
  $(document).
    on('click', '.viewCorrespondenceOutgoing, .viewCorrespondence',
      function () {
        $('.loader_background').show()

        var code = $(this).attr('data-correspondence-code')
        var model = ''
        if ($(this).hasClass('viewCorrespondenceOutgoing')) {
          model = 'CorrespondenceOutgoing'
        }
        else if ($(this).hasClass('viewCorrespondence')) {
          model = 'Correspondence'
        }

        $.ajax({
          type: 'post',
          url: '/correspondence/getCorrespondence',
          data: { correspondence_code: code, model: model },
          success: function (response) {
            if ($('#correspondenceView').length) {
              $('#correspondenceView').remove()
            }

            $('body').append(response)
            $('.loader_background').hide()
            $('#correspondenceView').modal('toggle')

          },
          error: function (e) {
            console.log(e)
          },
          complete: function () {
            $('.loader_background').hide()
            $('#correspondenceView').show()
          },
        })
      })

  // Редактирование корреспонденции
  $('.editCorrespondence').click(function (event) {
    var code = $(this).attr('data-code')

    if (code) {
      $('.loader_background').show()
      var form = $('#registration')
      $.ajax({
        type: 'post',
        url: '/registration/getCorrespondenceData/',
        data: { correspondence_code: code },
        dataType: 'html',
        success: function (response) {
          $('body').append(response)
          $('.loader_background').hide()
        },
        error: function (e) {
          console.log(e)
        },
        complete: function () {
          $('#editCorrespondenceView').modal('toggle')
        },
      })
    }
    else {
      // alert("pustoi ID");
      $('.errorMessage p').text('Неверный id корреспонденции')
      $('.errorMessage').fadeIn(1000).delay(2000).fadeOut(1000)
    }
  })

  //
  $(document).on('click', '#closeCorrespondenceView, div.close', function () {
    $('#correspondenceView').modal('toggle')
  })

  // Изменение баркода
  $(document).on('change', 'input[name="data[barcode]"]', function () {
    var barcode = $(this).val()
    var agentSelect = $('select[name="data[agent_code]"]')

    // Если существует селектор выбора агента
    if ($(agentSelect).length) {

      $(agentSelect).val('').removeAttr('disabled')
      $(agentSelect).selectpicker('refresh') // Обновим selectpicker

      // Если существует hidden input c кодом агента
      if ($(
        'select[name="data[agent_code]"] + input[name="data[agent_code]"]').length) {
        $('select[name="data[agent_code]"] + input[name="data[agent_code]"]').
          remove() // Удалим его
      }

      $.ajax({
        type: 'post',
        url: '/correspondence/getAgentByBarcode',
        data: { barcode: barcode },
        success: function (response) {
          var data = JSON.parse(response)

          // Если вернулся agent_code
          if (typeof data.result !== 'undefined' &&
            typeof data.result.agent_code !== 'undefined') {
            // Если в селекторе существует такой вариант
            if ($(agentSelect).
              find('option[value="' + data.result.agent_code + '"]').length) {
              // Выберем агента в селекторе, и отключим селектор
              $(agentSelect).val(data.result.agent_code).attr('disabled', '')
              // После селектора добавим hidden поле со значением кода агента
              $(agentSelect).after(
                '<input type="hidden" name="data[agent_code]" value="' +
                data.result.agent_code + '" />',
              )
              $(agentSelect).selectpicker('refresh') // Обновим selectpicker
            }

          }
          else if (data.status == 'success') {
            $('.errorMessage p').text('Для этого баркода агент не найден')
            $('.errorMessage').fadeIn(1000).delay(2000).fadeOut(1000)
          }
        },
        error: function (e) {
          console.log(e)
        },
        complete: function () {
          //$('.loader_background').hide();
        },
      })
    }
  })

})

/**
 *
 */
function getCN08 (code) {
  $.ajax({
    type: 'post',
    url: '/correspondence/cn08',
    data: { code: code, cause: message },
    success: function (response) {
      var data = JSON.parse(response)
      console.log(data)
      if (data.result == 'Success') {
        document.location.reload()
      }
      else {
        $('.errorMessage p').text('Произошла ошибка.' + data.result)
        $('.errorMessage').fadeIn(1000).delay(2000).fadeOut(1000)
      }
    },
    error: function (e) {
      console.log(e)
    },
    complete: function () {
      //$('.loader_background').hide();
      $('#confirm_message').val('')
    },
  })

}

/**
 * @param code
 */
function deleteCorrespondence (code) {
  $('#promptPopup').modal('show')
  promptDialog('Уверены?', 'Укажите причину удаления корреспонденции', '',
    function (message) {

      $('.loader_background').show()
      $.ajax({
        type: 'post',
        url: '/correspondence/delete',
        data: { code: code, cause: message },
        success: function (response) {
          var data = JSON.parse(response)
          console.log(data)
          if (data.result == 'Success') {
            document.location.reload()
          }
          else {
            $('.errorMessage p').text('Произошла ошибка.' + data.result)
            $('.errorMessage').fadeIn(1000).delay(2000).fadeOut(1000)
          }
        },
        error: function (e) {
          console.log(e)
        },
        complete: function () {
          //$('.loader_background').hide();
          $('#confirm_message').val('')
        },
      })
    },
    function () {
      return false
    },
  )
}

/**
 * @param form
 */
function doAction (form) {
  var action = form.find('select[name=action]').val()
  if (typeof (action) == 'undefined' || !action.length) { return false }
  if (!form.find('input[type=checkbox].mark:checked').length) { return false }
  var url
  var message = ''
  var tab = 'tab2'
  switch (action) {
    case 'pack' :
      url = '/correspondence/packall'
      tab = 'tab2'
      message = TRANSLATE.PackAllConfirm
      break
    case 'unpack' :
      url = '/correspondence/unpackall'
      tab = 'tab1'
      message = TRANSLATE.UnpackAllConfirm
      break
    case 'delete' :
      url = '/correspondence/deleteall'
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
          console.log(data)
          if (data.result == 'Success') {
            document.location.href = '/correspondence' + tab
            document.location.reload()
          }
          else {
            $('.errorMessage p').
              text('Произошла ошибка.' + data.result.resultCode)
            $('.errorMessage').fadeIn(1000).delay(2000).fadeOut(1000)
          }
        },
        error: function (e) {
          console.log(e)
        },
        complete: function () {
          //$('.loader_background').hide();
        },
      })
    },
    function () {
      return false
    },
  )
}

// ==========================================
//              Form Validation
// ==========================================

function doValidate (form) {
  console.log(form)

  var options = {
    url: '/registration/edit',
    type: 'POST',
    errorClass: 'has-error',
    onValidationError: function (data) {

      var data = jQuery.parseJSON(data)

      $('.dropdown-toggle').removeClass('bs-placeholder btn-danger')
      $('.dropdown-toggle').addClass('btn-default')
      $('.form-group').removeClass('has-error')

      for (err in data.error) {

        if (!$('*[name="data[' + error + ']"]').length) {
          $('.errorMessage p').text(data.error[error])
          $('.errorMessage').fadeIn(1000).delay(3000).fadeOut(1000)
        }

        $('[name=\'data[' + err + ']\']').parent('div').addClass('has-error')
        $('[name=\'data[' + err + ']\']').
          parent('div').
          append(
            '<label for=\'data[' + err + ']\' class=\'error\'>' +
            data.error[err] +
            '</label>')
        $('[name=\'data[' + err + ']\']').
          closest('.form-group').
          addClass('has-error')
        $('[name=\'data[' + err + ']\']').
          closest('.form-group').
          append(
            '<label for=\'data[' + err + ']\' class=\'error\'>' +
            data.error[err] +
            '</label>')

        console.log(err + ':' + data.error[err])

      }
      for (errD in data.errorDetails) {
        console.log(data.errorDetails[errD])
        $('.errorMessage p').text(data.errorDetails[errD])
        $('.errorMessage').fadeIn(1000).delay(3000).fadeOut(1000)
      }

    },
    onValidationBefore: function (form) {
      // alert('before');
      $('.has-error').removeClass('has-error')
      $('label.error').remove()
    },
    onValidationSuccess: function (data) {
      //this -- current form
      // alert("SUCCESS");
      $('.loader_background').show()
      var data = jQuery.parseJSON(data)
      console.log(data)
      if (data.error == false) {
        $.ajax({
          type: 'post',
          url: '/registration',
          data: this.serialize(),
          success: function (response) {

          },
          error: function (e) {
            // show error message
            $('.errorMessage p').text('Не удалось сохранить мешок.')
            $('.errorMessage').fadeIn(1000).delay(1000).fadeOut(1000)
          },
          complete: function () {
            $('.loader_background').hide()

            $('#buttonCancel').trigger('click')
            location.reload()
          },
        })

      }
    },
  }

  return $(form).jqFormValidator(options)
}