/**
 *
 */

(function ($) {

  $.fn.jqFormValidator = function (options) {
    // we append hidden field
    var elm = $(this).children('[name=valid]')
    if (elm.length == 0) {
      $(this).append('<input type=\'hidden\' name=\'valid\' value=\'0\' >')
    }

    var elm = $(this).children('[name=progress]')
    if (elm.length == 0) {
      $(this).append('<input type=\'hidden\' name=\'progress\' value=\'0\' >')
    }

    if ($('input[name=progress]', this).val() == 1) {
      return false
    }

    if ($('input[name=valid]', this).val() == 1) {
      return true
    }

    if (options.onValidationBefore) {
      var tmpOptions = $.extend({ form: this }, $.jqFormValidator.defaults,
        options)
      options.onValidationBefore.apply(this, [tmpOptions])
    }

    var result = $.jqFormValidator(tmpOptions, this)
    return false
  }

  $.jqFormValidator = function (options, form) {
    var callbacks = []
    //var options = $.extend({form: form}, $.jqFormValidator.defaults,
    // pOptions);
    var $form = form
    var $options = options
    options.data = $(form).serialize()
    options.success = $.jqFormValidator.processForm
    callbacks.push(options.success)
    options.success = function (data, status, xhr) {
      for (var i = 0, max = callbacks.length; i < max; i++) {
        callbacks[i].apply(options,
          [data, status, xhr || $form, $form, $options])
      }
    }
    $.jqFormValidator.clearErrors(form, options)
    $('input[name=progress]', form).val(1)
    $.ajax(options)
  }

  $.jqFormValidator.processForm = function (
    response, status, xhr, form, options) {
    $('input[name=progress]', form).val(0)
    // alert(response);
    // var errors = eval( '(' + response + ')' );
    var errors = jQuery.parseJSON(response)
    try {
      if (errors.error == false) {
        $('input[name=valid]', form).val(1)
        if (options.onValidationSuccess) {
          options.onValidationSuccess.apply(form, [response])
        }
        else {
          form.submit()
        }
      }
      else {
        $.jqFormValidator.processErrors(form, errors, options)
        if (options.onValidationError) {
          options.onValidationError.apply(form, [response])
        }
        return false
      }
    }
    catch (err) {
      alert('Internal error' + err)
    }

  }

  $.jqFormValidator.processErrors = function (form, errors, options) {

    for (error in errors.error) {
      //var obj = $("[name="+error+"]", form);
      //$(form).children("[name="+error+"]").addClass(options.errorClass);
      $('[name=' + error + ']', form).addClass(options.errorClass)
    }

  }

  $.jqFormValidator.clearErrors = function (form, options) {
    $(':input', form).removeClass(options.errorClass)
  }

  $.jqFormValidator.defaults = {
    form: null,			// form object
    url: '',				// validation URL
    type: 'POST',			// submit method
    clearForm: true,        // clear all form before validation send

    onValidationBefore: null,		// callback function before validation
    onValidationSuccess: null,		// callback function if validation was
    // successfull
    onValidationError: null,		// callback function if validation
    // was unsuccessfull

    errorClass: 'error-input',

  }
})(jQuery)