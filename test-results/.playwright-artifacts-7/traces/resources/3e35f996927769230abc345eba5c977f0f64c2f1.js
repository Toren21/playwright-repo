/**
 *
 * @constructor
 */
function Auth () {
  this.Form = $('form#lgnModal')     // Форма с логином и паролем
  this.Interval = 60000 // мс        // С какой переодичностью проверять
  // актуальность токена
  this.timeBeforeExpiryToken = 5 * 60  // За какое время до окончания времени
  // действия сессии выводить форму для
  // авторизации
  var current = this
  var checkAuthCycle = null

  /**
   * Инициализация
   */
  this.Init = function () {
    console.log()
    $(document).ready(function () {
      // Через сколько секунд показать форму авторизации
      //var timeOut = parseInt(current.getCookie('expireTokenTime')) -
      // parseInt(current.getGmtTimeStamp()) - current.timeBeforeExpiryToken;
      // console.log("Auth Form will be viewed before " + timeOut + "
      // seconds"); setTimeout(function(){ $('#authView').modal('show'); //
      // Показываем форму авторизации

      // Проверка аякс запросом актуальности токена
      checkAuthCycle = setInterval(function () {
        current.checkAuthorization()
      }, current.Interval)
      // }, timeOut*1000);

    })
  }

  /**
   * Отправляем форму авторизации
   */
  this.Submit = function () {
    $.ajax({
      type: 'post',
      url: '/login',
      data: this.Form.serialize(),
      dataType: 'json',
      success: function (response) {
        if (response.result === 'Success') {
          $('#authView').modal('hide')
          $('.successMessage p').text(response.message)
          $('.successMessage').fadeIn(1000).delay(2000).fadeOut(1000)

          current.Init()
        }
        else {
          $('.errorMessage p').text(response.message)
          $('.errorMessage').fadeIn(1000).delay(2000).fadeOut(1000)
        }
      },
      error: function (e) {
        console.log(e)
      },
      complete: function () {

      },
    })

    return false
  }

  /**
   * Проверяем не просрочен ли наш токен
   */
  this.checkAuthorization = function () {
    $.ajax({
      type: 'post',
      url: '/login/checkingTokenRelevance',
      data: this.Form.serialize(),
      dataType: 'json',
      success: function (response) {
        //console.log(response);
        if (response.result !== 'Success') {
          location.href = '/login'
          // $('#authView').modal('show');
          clearInterval(checkAuthCycle)
        }
      },
      error: function (e) {
        console.log(e)
      },
      complete: function () {

      },
    })
  }
  /**
   *  Получем TimeStamp для GMT часового пояса
   */
  this.getGmtTimeStamp = function () {
    var now = new Date
    var utc_timestamp = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(),
      now.getUTCDate(),
      now.getUTCHours(), now.getUTCMinutes(), now.getUTCSeconds(),
      now.getUTCMilliseconds())

    return Math.ceil(utc_timestamp / 1000)
  }

  /**
   * Возвращает куку по имени
   * @param name
   * @returns {any}
   */
  this.getCookie = function (name) {
    var matches = document.cookie.match(new RegExp(
      '(?:^|; )' + name.replace(/([\.$?*|{}\(\)\[\]\\\/\+^])/g, '\\$1') +
      '=([^;]*)',
    ))
    return matches ? decodeURIComponent(matches[1]) : undefined
  }

  //Инициализируем
  this.Init()
}