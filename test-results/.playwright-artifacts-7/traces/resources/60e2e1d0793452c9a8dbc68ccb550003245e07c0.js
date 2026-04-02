/**
 *
 */
class Dashboard {
  /**
   *
   */
  constructor () {
    $('#load-bags-stat').ready(() => {
      this.loadBagsStat()
    })

    $('#load-dispatches-stat').ready(() => {
      this.loadDispatchesStat()
    })

    $('#load-barcodes-stat').ready(() => {
      this.loadBarcodesStat()
    })
  }

  loadBagsStat () {
    $.ajax({
      type: 'post',
      url: '/dashboard/bags',
      dataType: 'html',
      success: function (response) {
        $('#load-bags-stat').replaceWith(response)
      },
      error: function (e) {
        console.log(e)
      },
      complete: function () {

      },
    })
  }

  loadDispatchesStat () {
    $.ajax({
      type: 'post',
      url: '/dashboard/dispatches',
      dataType: 'html',
      success: function (response) {
        $('#load-dispatches-stat').replaceWith(response)
      },
      error: function (e) {
        console.log(e)
      },
      complete: function () {

      },
    })
  }

  loadBarcodesStat () {
    $.ajax({
      type: 'post',
      url: '/dashboard/barcodes',
      dataType: 'html',
      success: function (response) {
        $('#load-barcodes-stat').replaceWith(response)
      },
      error: function (e) {
        console.log(e)
      },
      complete: function () {

      },
    })
  }

  /**
   * Конфигурации для линейного графика
   *
   * @param data
   * @param labels
   * @param datasetLabel
   * @returns array
   */
  static lineChartConfig (data, datasetLabel, labels) {

    return {
      type: 'line',
      data: {
        labels: labels,
        datasets: [
          {
            label: datasetLabel,
            backgroundColor: 'rgba(255,255,255,.2)',
            borderColor: 'rgba(255,255,255,.55)',
            data: data,
          }],
      },
      options: {
        maintainAspectRatio: false,
        legend: {
          display: false,
        },
        scales: {
          xAxes: [
            {
              display: false,
            }],
          yAxes: [
            {
              display: false,
            }],
        },
        elements: {
          line: {
            borderWidth: 2,
          },
          point: {
            radius: 0,
            hitRadius: 10,
            hoverRadius: 4,
            borderWidth: 2,
            backgroundColor: 'rgba(255,255,255,1)',
          },
        },
        tooltips: {
          custom: Dashboard.CustomTooltips,
          pointHitDetectionRadius: 1,
          enabled: false,
          mode: 'index',
          position: 'nearest',
        },
      },
    }
  }

  /**
   *
   * @param data
   * @param title
   * @param labels
   * @param backgroundColor
   * @returns array
   */
  static doughnutChartConfig (data, labels, backgroundColor) {

    if (!backgroundColor.length) {
      backgroundColor = [
        'rgb(75, 192, 192)',
        'rgb(255, 99, 132)',
      ]
    }

    return {
      type: 'doughnut',
      data: {
        datasets: [
          {
            data: data,
            backgroundColor: backgroundColor,
            label: '',
          }],
        labels: labels,
      },
      options: {
        responsive: true,
        legend: {
          position: 'right',
        },
        title: {
          display: false,
          text: '',
        },
        animation: {
          animateScale: true,
          animateRotate: true,
        },
        tooltips: {
          callbacks: {
            label: function (tooltipItem, data) {
              var dataset = data.datasets[tooltipItem.datasetIndex]
              var total = dataset.data.reduce(
                function (previousValue, currentValue, currentIndex, array) {
                  return previousValue + currentValue
                })
              var currentValue = dataset.data[tooltipItem.index]
              var percentage = Math.floor(((currentValue / total) * 100) + 0.5)
              return data.labels[tooltipItem.index] + ': ' + percentage + '%'
            },
          },
        },
      },
    }
  }

  /**
   * Кастомная подсказка на линейных графиках
   * @param s
   * @constructor
   */
  static CustomTooltips (s) {
    var e, t, a = this,
      o = 'above',
      n = 'below',
      l = 'chartjs-tooltip',
      i = 'no-transform',
      c = 'tooltip-body',
      r = 'tooltip-body-item',
      d = 'tooltip-body-item-color',
      p = 'tooltip-body-item-label',
      m = 'tooltip-body-item-value',
      h = 'tooltip-header',
      u = 'tooltip-header-item',
      v = {
        DIV: 'div',
        SPAN: 'span',
        TOOLTIP: (this._chart.canvas.id || (e = function () {
          return (65536 * (1 + Math.random()) | 0).toString(16)
        }, t = '_canvas-' + (e() + e()), a._chart.canvas.id = t)) + '-tooltip',
      },
      y = document.getElementById(v.TOOLTIP)
    if (y || ((y = document.createElement(
      'div')).id = v.TOOLTIP, y.className = l, this._chart.canvas.parentNode.appendChild(
      y)), 0 !== s.opacity) {
      if (y.classList.remove(o, n, i), s.yAlign
        ? y.classList.add(s.yAlign)
        : y.classList.add(i), s.body) {
        var f = s.title || [],
          N = document.createElement(v.DIV)
        N.className = h, f.forEach(function (e) {
          var t = document.createElement(v.DIV)
          t.className = u, t.innerHTML = e, N.appendChild(t)
        })
        var b = document.createElement(v.DIV)
        b.className = c, s.body.map(function (e) {
          return e.lines
        }).forEach(function (e, t) {
          var a = document.createElement(v.DIV)
          a.className = r
          var o = s.labelColors[t],
            n = document.createElement(v.SPAN)
          if (n.className = d, n.style.backgroundColor = o.backgroundColor, a.appendChild(
            n), 1 < e[0].split(':').length) {
            var l = document.createElement(v.SPAN)
            l.className = p, l.innerHTML = e[0].split(': ')[0], a.appendChild(
              l)
            var i = document.createElement(v.SPAN)
            i.className = m, i.innerHTML = e[0].split(': ').
              pop(), a.appendChild(i)
          }
          else {
            var c = document.createElement(v.SPAN)
            c.className = m, c.innerHTML = e[0], a.appendChild(c)
          }
          b.appendChild(a)
        }), y.innerHTML = '', y.appendChild(N), y.appendChild(b)
      }
      var C = this._chart.canvas.offsetTop,
        T = this._chart.canvas.offsetLeft
      y.style.opacity = 1, y.style.left = T + s.caretX + 'px', y.style.top = C +
        s.caretY + 7 + 'px'
    }
    else {
      y.style.opacity = 0
    }
  }
}

var dashboard = new Dashboard()