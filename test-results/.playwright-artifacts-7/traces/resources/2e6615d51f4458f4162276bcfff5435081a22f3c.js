$(document).ready(function () {
  // ==========================================
  //              Forms Validation
  // ==========================================
  $('#lgn').validate({
    rules: {
      login: {
        required: true,
        minlength: 2,
        maxlength: 20,
      },
      password: {
        required: true,
        minlength: 2,
        maxlength: 20,
      },
    },
    messages: {
      login: 'Неверный логин. Пожалуйста, попробуйте еще раз',
      password: 'Неверный пароль.  Пожалуйста, попробуйте еще раз',
    },
  })

  // remove messages
  $('#flashMessage').delay(3500)
  $('#flashMessage').fadeOut(1000, function () {
    $(this).remove()
  })

  $('.toast-item-close').click(function () {
    $(this).parent('div').hide()
  })

})
