$(document).ready(function () {
  if ($('#clear-filters').length) {
    $('#clear-filters').attr('type', 'button')
  }

  //
  $(document).on('click', '.modal .close, .modal #buttonCancel', function () {
    $(this).closest('.modal').modal('hide')
  })

  //табы как в корреспонденции
  $('.page-tabs-content').find('[id^=\'tab\']').hide() // Hide all content
  $('.page-tabs li:first').attr('id', 'current') // Activate the first tab
  $('.page-tabs-content #tab1').fadeIn() // Show first tab's content

  $('.page-tabs a:not(.ignore-prevent-default)').click(function (e) {
    e.preventDefault()
    if ($(this).closest('li').attr('id') == 'current') { //detection for current tab
      return
    }
    else {
      $('.page-tabs-content').find('[id^=\'tab\']').hide() // Hide all content
      $('.page-tabs li').attr('id', '') //Reset id's
      $(this).parent().attr('id', 'current') // Activate this
      $('#' + $(this).attr('name')).fadeIn() // Show content for the current
      // tab
      document.location.hash = '#' + 'lbl_' + $(this).attr('name')
    }
  })

  var anchor = window.location.hash.replace('#', '').replace('lbl_', '')
  if (anchor.length && $('#' + anchor).length) {
    $('.page-tabs-content').find('[id^=\'tab\']').hide() // Hide all content
    $('.page-tabs li').attr('id', '') //Reset id's
    $('.page-tabs li a[name=\'' + anchor + '\']').parent().attr('id', 'current')
    $('#' + anchor).fadeIn() // Show content for the current tab
    $(document).scrollTop(0)
  }

  $('.toggle_mnu').click(function () {
    $('.m_menu').toggleClass('act')
    $('.sandwich').toggleClass('active')

  })

  $('.toggle_mnu').click(function () {
    if ($('.m_menu nav').is(':visible')) {
      //$(".top_text").removeClass("h_opacify");
      $('.m_menu nav').fadeOut(600)
      //$(".top_mnu li a").removeClass("fadeInUp animated");
    }
    else {
      //$(".top_text").addClass("h_opacify");
      $('.m_menu nav').fadeIn(600)
      //$(".m_menu nav").addClass("fadeInUp animated");
    }
  })

  //Плавный скролл до блока .div по клику на .scroll
  //Документация: https://github.com/flesler/jquery.scrollTo
  $('a.scroll').click(function () {
    $.scrollTo($('.div'), 800, {
      offset: -90,
    })
  })
  //Скролл до id, указанного в hash URL
  var elem = window.location.hash
  /*if(elem) {
    $.scrollTo(elem, 800, {
      offset: -90
    });
  }*/
  //Кнопка "Наверх"
  $('#top').click(function () {
    $('body, html').animate({
      scrollTop: 0,
    }, 800)
    return false
  })

  // remove messages
  $('#flashMessage').delay(3500)
  $('#flashMessage').fadeOut(1000, function () {
    $(this).remove()
  })

  $(document).on('click', '.toast-item-close', function () {
    $(this).parent('div').hide()
  })

  // Если активен checkbox "Выбрать все" то отмечаем все чекбоксы в текущей
  // таблице активными, иначе неактивными.
  $(document).on('change', 'input.selectAll', function () {
    if ($(this).prop('checked')) {
      $(this).
        closest('table').
        find('input[type=\'checkbox\'].mark').
        prop('checked', true)
    }
    else {
      $(this).
        closest('table').
        find('input[type=\'checkbox\'].mark').
        prop('checked', false)
    }
  })

    const area = $('.dropdown-area');
    const input = $('.dropdown-area-input');

    area.on('dragenter', function (e) {
        e.target.parentNode.classList.add('active')
    })

    area.on('dragleave', function (e) {
        e.target.parentNode.classList.remove('active')
    })
    input.on('change', function (e) {
        changeInputFileName(e.target.value)
        console.log(e.target.value);
    })

    input.on('drop', function (e) {
        changeInputFileName(e.originalEvent.dataTransfer.files.item(0).name)
        e.target.parentNode.classList.remove('active')
    })

    function changeInputFileName(name)
    {
        let path = name.split("\\")
        name = path[path.length - 1]
        $('.dropdown-area p').text(name.length > 0 ? name : 'Drag your file here or click in this area.')
    }
})

function customDialog (title, message, details, okCallback, cancelCallback, hidePopup = true) {

  $('.blue_headl span').text(title)
  $('#confirmPopup .confirm-content').text(message)
  $('#confirmPopup .confirm-content.small').text(details)
  $('#confirmPopup').modal('show')
  $('#confirmPopup #btnConfirm').unbind()
  $('#confirmPopup #btnCancel').unbind()
  $('#confirmPopup div.btn-close').unbind()

  $('#confirmPopup #btnConfirm').on('click', function () {
      if (hidePopup) {
          $('#confirmPopup').fadeOut(200)
          $('#confirmPopup').modal('hide')
      }

    okCallback()
  })
  $('#confirmPopup #btnCancel').on('click', function () {
      if (hidePopup) {
          $('#confirmPopup').fadeOut(200)
          $('#confirmPopup').modal('hide')
      }
    cancelCallback()
  })

  $('#confirmPopup div.btn-close').on('click', function () {
    $('#confirmPopup').fadeOut(200)
    $('#confirmPopup').modal('hide')
  })
}

function promptDialog (title, message, details, okCallback, cancelCallback) {

  $('.blue_headl span').text(title)
  $('#promptPopup .confirm-content').text(message)
  $('#promptPopup .confirm-content.small').text(details)
  $('#promptPopup').modal('show')
  $('#promptPopup #confirm_message').next('.err-message').text(' ')
  $('#promptPopup #confirm_message').
    css('border', '1px solid rgb(189, 189, 189)')

  $('#btnPromptConfirm').unbind().bind('click', function () {
    if ($('#promptPopup #confirm_message').val().length < 5) {
      $('#promptPopup #confirm_message').css('border', '1px solid #ca211d')
      $('#promptPopup #confirm_message').
        next('.err-message').
        text('Filed is required').
        show()
    }
    else {
      $('#promptPopup').fadeOut(200)
      $('#promptPopup').modal('hide')
      okCallback($('#promptPopup #confirm_message').val())
    }

  })
  $('#btnCancel').unbind().bind('click', function () {
    $('#promptPopup').fadeOut(200)
    $('#promptPopup').modal('hide')
    cancelCallback()
  })

  $('.btn-close').unbind().bind('click', function () {
    $('#promptPopup').fadeOut(200)
    $('#promptPopup').modal('hide')
    cancelCallback()
  })
}

function jq (myid) {
  return myid.replace(/(:|\.|\[|\]|,|=)/g, '\\$1')
}

/**
 *
 * @param bagcode
 * @param TabsObject
 */
function getBag (bagcode, TabsObject) {
  TabsObject.newTab(bagcode)

  $.ajax({
    type: 'post',
    url: '/bags_history/getBag',
    data: { bag_code: bagcode, content_only: true },
    success: function (response) {
      TabsObject.addTabContent(bagcode, response)
    },
    error: function (e) {
      TabsObject.addTabContent(bagcode,
        'An error occurred while retrieving the data.')
    },
  })
}

function getCorrespondence (barcodeObj, TabsObject) {

  var title = $(barcodeObj).attr('data-title')
  var code = $(barcodeObj).attr('data-code')

  TabsObject.newTab(title)

  $.ajax({
    type: 'post',
    url: '/correspondences_history/getCorrespondence',
    data: { correspondence_code: code, content_only: true },
    success: function (response) {
      // console.log(response);
      TabsObject.addTabContent(title, response)
    },
    error: function (e) {
      TabsObject.addTabContent(title,
        'An error occurred while retrieving the data.')
    },
  })
}

/**
 *
 * @param bagcode
 * @param TabsObject
 */
function loadTabData (code, TabsObject, url) {
  TabsObject.newTab(code)

  if (typeof (url) == 'undefined' || !url.length) {
    if (code.match(/KEP[A-Z]{2}DIS\d{1,20}/)) {
      url = '/dispatches_history/getDispatch'
    }
    else if (code.match(/KEP[A-Z]{2}BAG\d{1,20}/)) {
      url = '/bags_history/getBag'
    }
    else if (code.match(/KEP[A-Z]{2}INV\d{1,20}/)) {
      url = '/invoice_history/getInvoice'
    }
    else if (code.match(/KEP[A-Z]{2}CON\d{1,20}/)) {
        url = '/consignment/getConsignment'
    }
  }

  $.ajax({
    type: 'post',
    url: url,
    data: { code: code, content_only: true },
    success: function (response) {
      TabsObject.addTabContent(code, response)
    },
    error: function (e) {
      TabsObject.addTabContent(code,
        'An error occurred while retrieving the data.')
    },
  })
}

/**
 *
 * @param correspondenceCode
 */
function loadCn08PDFOrOpenTab (correspondenceCode, Tabs) {

  // Проверяем существует ли CN08 с таким кодом корреспонденции
  $.ajax({
    type: 'post',
    url: '/cn08/checkExists',
    data: { correspondence_code: correspondenceCode },
    dataType: 'json',
    success: function (response) {

      console.log(response)

      // Если CN08 с таким кодом корреспонденции уже существует
      if (response.result === true) {
        var dispatchId = $(this).attr('id')
        var message = 'CN08 для данной корреспонденции уже существует.'
        var details = 'Вывести старый CN08 или сформировать повторный запрос?'
        $('#confirmPopup').fadeIn(200)
        customDialog('CN08', message, details,
          () => {
            // Открыть PDF
            console.log('Open pdf')
            window.open('/download/pdf/CN08/' + correspondenceCode, '_blank')
          },
          () => {
            console.log('Open tab')
            loadTabData(correspondenceCode, Tabs, '/cn08/form')
          },
        )
        $('#confirmPopup input[aria-label="Close"]').
          val('Сформировать повторно')
        $('#confirmPopup #btnConfirm').val('Вывести старый CN08')
      }
      else {
        loadTabData(correspondenceCode, Tabs, '/cn08/form')
      }
    },
    error: function (e) {
      // show error message
      $('.message-container').css('z-index', '2000')
      $('.errorMessage p').text('Не удалось получить онформацию о CN08')
      $('.errorMessage').
        css('z-index', '5000').
        fadeIn(1000).
        delay(1000).
        fadeOut(1000)
    },
  })
}

function copyToClipboard(str)
{
    let parent = event.target.parentNode
    let selBox = document.createElement('textarea');
    selBox.style.position = 'fixed';
    selBox.style.left = '0';
    selBox.style.top = '0';
    selBox.style.right = '0';
    selBox.style.opacity = '0';
    selBox.style.zIndex = 9999;
    selBox.value = str;
    parent.appendChild(selBox);
    selBox.focus();
    selBox.select();
    document.execCommand('copy');
    selBox.remove();
}

$(document).on('click', '.document-hook', async function (e) {
    let href = $(this).data('href');
    let doc = $(this).data('document')

    switch (doc) {
        case 'CN41':
        case 'CN37':
        case 'CN38':
            let id = $(this).data('consignment-id').toString();
            e.preventDefault();
            if (
                id.length > 0 ||
                !$(this).data('require-consignment-id')) {
                break
            }
            let dispatchCode = $(this).data('dispatch-code');
            id = prompt('Введите confirm_id:', '');
            if (id === null || id === '') {
                break;
            }
            const data = new URLSearchParams();
            data.append('consignment_id', id);
            data.append('dispatch_code', dispatchCode);
            const response = await fetch('/dispatches_history/setConsignmentId', {
                method: "POST",
                body: data,
                headers: {
                    "X-Requested-With": "XMLHttpRequest"
                },
            })
            await response.text()
            $(this).data('require-consignment-id', false);
    }

    window.open(href, '_blank');
})
