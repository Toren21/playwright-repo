function DDLoad (rowsPerStep, elements) {
  this.rowsPerStep = rowsPerStep      // Сколько записей за раз загружать
  this.elements = elements         // id наших блоков для данных и ссылка для
  // получения данных аяксом
  this.loading = false            // Началась ли загрузка
  this.indentation = 500              // За сколько пикселей до конца страницы
  // начинать загружать новый блок данных

  this.Init = function () {
    $.each(this.elements, function (index, value) {
      // Если не указан начальный отсуп с которого нужно начинать загрузку
      // новых записей
      if (typeof value.rowsOnPageNow == 'undefined') {
        // Устанавливаем значение колличества записей на стр в качестве
        // начального отступа загрузки новых записей
        value.rowsOnPageNow = rowsPerStep
      }
      value.finished = false
    })
    console.log(this.elements)
    var DDLoadObject = this
    $(window).scroll(function () {
      if ((($(window).scrollTop() + $(window).height()) +
        DDLoadObject.indentation) >= $(document).height()) {
        $.each(this.elements, function (index, value) {
          if ($('#' + index).is(':visible') && value.finished == false) {
            DDLoadObject.LoadData(index, this)
          }
        })
      }
    })
  }

  /**
   * Загружам аяксом данные на страницу в блок с id = elementName
   * @param elementName
   * @constructor
   */
  this.LoadData = function (elementName, element) {
    if (this.loading == false && element.finished == false) {
      this.loading = true
      this.loadAnimation('show', elementName)
      var DDLoadObject = this
      $.ajax({
        type: 'POST',
        url: element.loadLink,
        data: { rows: rowsPerStep, offset: element.rowsOnPageNow },
        success: function (data) {
          if (data != false) {
            console.log(element)
            element.rowsOnPageNow += rowsPerStep
            DDLoadObject.loading = false
            DDLoadObject.loadAnimation('hide', elementName)
            $('#' + elementName).append(data)
          }
          else {
            element.finished = true
            DDLoadObject.loading = false
            DDLoadObject.loadAnimation('hide', elementName)
          }

        },
        error: function (xhr, str) {
          //console.log('Возникла ошибка: ' + xhr.responseCode);
        },
      })
    }

  }

  /**
   * Template loading animation
   * @returns {string}
   */
  this.loadAnimation = function (state, elementName) {
    //$("#ddlAnimationLoad").remove();
    var template =
      '<tr id="ddlAnimationLoad">' +
      '<td colspan="12" class="text-center">' +
      '<div id="loader-wrapper">\n' +
      '  <div class="loader"></div>' +
      '</div>' +
      '</td>' +
      '</tr>' +
      ''
    if (state == 'show') {
      $('#' + elementName).append(template)
    }
    else {
      $('#ddlAnimationLoad').remove()
    }

  }

  this.Init()
}